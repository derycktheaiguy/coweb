# CoWeb Architecture and Security

This document describes the implemented v0.2 architecture, its trust boundaries, and the reasoning behind the Docker design.

## Design goals

CoWeb is designed to keep the complete AI-assisted development loop in one local workspace:

- Talk to a model or coding agent
- Edit durable project files
- Run the real application
- See and inspect the result immediately
- Preserve user choice of models, providers, skills, and style profiles

The runtime must support more than static HTML while treating generated code as untrusted.

## High-level architecture

```mermaid
flowchart LR
    U[User] --> UI[CoWeb browser UI]
    UI --> CP[Local Node control plane]
    UI --> MP[Chosen model provider]
    CP --> PS[Project store]
    CP --> DR[Docker runtime manager]
    DR --> APP[Restricted project container]
    DR --> GW[Restricted Nginx gateway]
    APP --> INET[Internal Docker network]
    GW --> INET
    GW --> LOOP[Ephemeral 127.0.0.1 port]
    CP --> LOOP
    CP --> UI
    UI --> PREVIEW[Per-project localhost preview]
    PREVIEW --> CP
```

The control plane is a small Node process. Project applications do not execute inside that process.

## Components

### Browser UI

The zero-build browser interface provides:

- Chat
- Project and runtime controls
- Multi-file editor
- Live preview
- Runtime logs
- Design token editing
- In-session history
- Accessibility and SEO audit
- Skills
- Signature Style
- Model configuration

Configuration that contains API keys is stored in browser local storage. It is sent only to the provider selected by the user.

### Node control plane

`server.mjs` provides:

- Static delivery of the CoWeb interface
- Project CRUD APIs
- Safe text-file read and write APIs
- Docker runtime lifecycle APIs
- Runtime log APIs
- Per-project preview proxying
- HTML bridge injection
- WebSocket tunneling
- Optional local agent CLI discovery and execution

The default bind address is `127.0.0.1`.

### Project store

Projects default to:

```text
~/.coweb/projects/<project-id>/
```

Control metadata is stored separately:

```text
~/.coweb/projects/.coweb/projects/<project-id>.json
~/.coweb/projects/.coweb/runtime/<project-id>-gateway.conf
```

This separation prevents the application web server from serving CoWeb metadata as project content.

Project file operations:

- Resolve paths beneath the selected project
- Reject traversal outside the project
- Reserve `.coweb`
- Limit individual editable files to 2 MiB
- Limit project file enumeration
- Restrict browser editing to known text formats

### Docker runtime manager

The runtime manager currently supports:

| Runtime | Application image | Default internal port |
|---|---|---:|
| Static | `busybox:1.36` | 8080 |
| PHP | `php:8.3-cli-alpine` | 8080 |
| Node | `node:22-alpine` | 3000 |

Vite-style Node projects are detected on port 5173.

The runtime manager:

1. Detects or accepts the requested runtime.
2. Removes only existing containers whose CoWeb ownership labels match the project.
3. Creates the internal runtime network when required.
4. Installs Node dependencies in a separate temporary container when needed.
5. Starts the restricted application container.
6. Writes a fixed Nginx gateway configuration.
7. Starts the restricted gateway sidecar.
8. Waits for a published localhost port.
9. Polls until the application returns a non-5xx HTTP response.
10. Returns the per-project preview URL.

## Runtime isolation

### Application container restrictions

Project containers receive:

- `--cap-drop ALL`
- `no-new-privileges:true`
- Read-only container root filesystem
- Read-only project bind mount
- 1 GiB memory limit
- 1.5 CPU limit
- 256 PID limit
- Restricted temporary filesystem
- No Docker socket
- No privileged mode
- No host filesystem mounts outside the selected project

The default project network is Docker's internal `coweb-runtime-internal` network. An internal network has no normal external gateway.

### Gateway sidecar

A project on the internal network cannot publish a host port directly on Docker Desktop. CoWeb therefore creates a small, fixed-function Nginx sidecar.

The gateway:

- Joins the internal runtime network and Docker's bridge network
- Proxies only to the named application container and configured port
- Publishes only an ephemeral `127.0.0.1` port
- Runs as an unprivileged user
- Uses a read-only root filesystem
- Drops all capabilities
- Uses `no-new-privileges`
- Has a 64 MiB memory limit, 0.25 CPU limit, and 64 PID limit
- Denies `/.coweb/`
- Supports WebSocket upgrades

The generated project container never receives bridge-network access merely because the gateway has it.

### Node dependencies

Node frameworks need writable dependency and cache directories while project source remains read-only.

CoWeb creates empty mount points in the project, then overlays Docker volumes at:

- `/workspace/node_modules`
- `/workspace/.next`
- `/workspace/.svelte-kit`
- `/workspace/.nuxt`

When dependencies are declared, a temporary install container receives outbound network access and writes only to the dependency volumes. The application container then runs under the project's configured network policy.

This is a practical compromise. Package installation is a supply-chain trust boundary and should be treated separately from application runtime isolation.

## Preview instrumentation

The browser loads a project from a dedicated hostname:

```text
http://<project-id>.localhost:<coweb-port>/
```

The CoWeb control plane proxies that hostname to the gateway port. For HTML responses, it injects:

```html
<script src="/__coweb/bridge.js"></script>
```

The runtime bridge supports:

- `error` and unhandled rejection reporting
- Console forwarding
- Element picking
- CSS token extraction
- Live DOM accessibility and SEO checks

The bridge communicates with the parent through `postMessage`. CoWeb treats messages as untrusted input and handles only known message shapes.

HTML instrumentation has an 8 MiB response limit. Other response types stream without rewriting.

## Model trust boundaries

### Ollama and compatible APIs

The browser sends prompts directly to the configured endpoint. The model returns text. CoWeb parses allowed file blocks and writes them through server-side safe-path checks.

The model itself does not receive filesystem access through this path.

### OpenRouter OAuth

CoWeb implements OpenRouter's public PKCE flow. The resulting OpenRouter key is stored in browser local storage.

This is not a general OAuth route into ChatGPT Plus or Claude web subscriptions.

### Local agent CLI bridge

When `COWEB_CLI=1`, the control plane exposes an allowlisted bridge for:

- `codex`
- `claude`

The bridge:

- Detects executables with `--version`
- Accepts only known agent identifiers
- Sends prompts through standard input
- Runs the process in the active project directory
- Rejects arbitrary requested working directories
- Applies a 180-second timeout

This is an explicit higher-trust mode. The local CLI is a host process and may have permissions beyond Docker project containers. CoWeb cannot turn a vendor CLI into a complete operating-system sandbox. The user should enable it only for trusted projects and understand the selected CLI's own permission model.

## Why CoWeb itself is not Docker-first

A Dockerized control plane that creates sibling project containers usually needs the Docker socket:

```text
/var/run/docker.sock
```

Access to that socket is effectively root-equivalent host control. Mounting it into CoWeb by default would undermine the isolation the runtime design is intended to provide.

The recommended architecture is therefore:

- Run the dependency-light CoWeb control plane on localhost.
- Run generated applications in restricted Docker containers.

A future containerized control plane should use a purpose-built, authenticated Docker API proxy that exposes only the minimal operations CoWeb needs.

## Cross-platform model

One repository supports Windows, macOS, and Linux.

- Node handles the local control plane.
- Docker normalizes static, PHP, Node, and framework runtimes.
- The project store normalizes and validates paths.
- Local CLI spawning accounts for Windows command shims.

A future Tauri or similar desktop wrapper can package the control plane and UI without changing the runtime protocol.

## Known limitations

- Python and other runtime profiles are not implemented yet.
- Custom Dockerfiles are intentionally not accepted yet because they require a stronger review and permission model.
- Runtime network policy is represented in project metadata but does not yet have a complete UI.
- Binary project asset management is limited.
- In-session checkpoints are not Git-backed.
- Local MCP server management is designed but not implemented.
- The browser-side preview may still initiate normal browser network requests subject to browser security rules.
- Docker does not remove supply-chain risk from downloaded images or npm packages.

## Security invariants to preserve

Future changes should keep these invariants unless a user explicitly opts into a clearly explained alternative:

1. CoWeb binds to localhost by default.
2. Generated project containers never receive the Docker socket.
3. Generated project containers are never privileged by default.
4. Project paths are validated server-side.
5. CoWeb metadata is not inside the served project tree.
6. Isolated application containers have no normal outbound gateway.
7. Published runtime ports bind only to `127.0.0.1`.
8. Local agent CLI access remains disabled by default.
9. Custom runtime definitions require an explicit permission and review model.
10. Errors must not silently weaken isolation to make a project run.
