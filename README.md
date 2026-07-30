# CoWeb

**Build the web with AI, without leaving the workspace.**

CoWeb is a local-first AI application workspace. Chat with a model or coding
agent, edit durable multi-file projects, run the real application in a
restricted Docker container, and inspect the result — all in one interface.

---

## Why CoWeb

Every AI web builder today sandboxes the output, constrains the model, and
locks you to one infrastructure. CoWeb is different: you choose the model, you
own the projects, and the render pane shows the honest result — no design
system rewriting your styles, no static-only preview pretending server code ran.

The same model that produces incomplete output in a bare CLI becomes a capable
builder inside CoWeb because the harness gives it a system prompt, a validation
loop, and a live render. The harness is the product.

---

## What ships in v0.2

| Area | Feature |
|---|---|
| **Workspace** | Three-panel UI: chat, live application, and file/log/audit tools |
| **Projects** | Durable multi-file projects stored under `~/.coweb/projects` |
| **Runtimes** | Static HTML/CSS/JS, PHP, Node.js, and Node framework support via Docker |
| **Preview** | Real running application beside the conversation, with responsive viewports, reload, and logs |
| **Models** | Ollama (local, no key), OpenRouter (key or OAuth PKCE), any OpenAI-compatible API |
| **Agents** | Opt-in local Codex and Claude Code CLI bridge for subscription holders |
| **Skills** | Stackable SEO, accessibility, design systems, copywriting, 3D, and data visualization expertise |
| **Style** | Extract your signature design DNA from screenshots with a vision model |
| **MCP** | Local Creative Library server: reference sites, brand kits, animation recipes, components, copy voices |
| **Editor** | Multi-file text editor with path safety, click-to-edit targeting, design token inspection |
| **Audit** | Live accessibility and SEO checks against the running page |
| **Self-healing** | Optional automatic error detection and repair loop with the model |
| **Themes** | Light and dark themes |
| **Tour** | Guided first-run walkthrough of every feature |

---

## Quick start

```bash
git clone https://github.com/derycktheaiguy/coweb.git
cd coweb
npm start
```

CoWeb binds to `127.0.0.1` and opens `http://localhost:4321/`. If the port is
occupied, it automatically selects the next available port.

Do not open `index.html` directly — the workspace requires the local server for
project APIs, Docker runtime management, and preview instrumentation.

### Requirements

- [Node.js](https://nodejs.org/) 18 or later
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/macOS) or Docker Engine (Linux)
- A model connection for AI generation (optional; the editor and audit tools work without one)

### Global install

```bash
npm install -g .
coweb
```

---

## Connect a model

Open **Settings** and choose one path:

**Ollama** — Zero API key. Pull a model and CoWeb connects to
`http://localhost:11434/v1`. Run the setup script if the browser reports a CORS
error.

**OpenRouter** — One API key or one-click OAuth PKCE sign-in. Access the full
OpenRouter catalog with your account credits.

**Custom** — Any OpenAI-compatible endpoint. Base URL, key, model. Works with
local servers, cloud providers, and proxies.

**Local CLI** — Use your existing Codex or Claude Code login. Enable with
`COWEB_CLI=1` before starting CoWeb. The bridge is disabled by default because
it grants the agent direct project access.

---

## Run a project

1. Choose or create a project.
2. Select **Auto**, **Static**, **PHP**, or **Node**.
3. Press **Run**.
4. The project starts in a restricted Docker container. The live preview
   appears in the center pane.
5. Edit files or describe a change in chat. The runtime reloads.

Auto-detection checks for `package.json` (Node), any `.php` file (PHP), and
falls back to the static runtime.

---

## Architecture at a glance

```
CoWeb browser UI  ──→  Local Node control plane  ──→  Restricted Docker runtime
      │                         │                              │
      │                         ├─ Project store               ├─ Static (busybox)
      ├─ Chat                    ├─ File APIs                   ├─ PHP (php:8.3-cli-alpine)
      ├─ Live preview            ├─ Docker lifecycle            ├─ Node (node:22-alpine)
      ├─ Editor & tools          └─ Preview proxy               └─ Nginx gateway (127.0.0.1)
      │
      └─ Model/agent connection
```

Runtime isolation: read-only root filesystem, dropped capabilities,
`no-new-privileges`, internal networking by default, no Docker socket, CPU/
memory/PID limits. Read the [Architecture & Security](docs/ARCHITECTURE.md)
document for full details.

---

## Security model

Generated applications are untrusted code. CoWeb uses a split design:

- Control plane binds to `127.0.0.1` by default
- Every project runs in its own restricted Docker container
- A fixed-function Nginx sidecar exposes only an ephemeral localhost port
- Docker socket is never mounted into project containers
- Metadata is stored outside the served project tree
- API endpoints validate origin and apply rate limiting
- CLI bridge filters sensitive environment variables

Do not expose CoWeb directly to the public internet.

---

## Something not working?

Start with the [60-second diagnostic](docs/TROUBLESHOOTING.md#0-start-here-60-second-diagnostic).
It rules out the five setup mistakes behind most reported problems: opening
`index.html` directly, Docker not started, a changed fallback port, missing
Ollama CORS setup, and the opt-in CLI bridge. The full
[Troubleshooting Guide](docs/TROUBLESHOOTING.md) covers setup, model
connections, Docker runtimes, project files, the CLI bridge, MCP, and the UI.

---

## Documentation

| Document | Covers |
|---|---|
| [Usage Guide](docs/USAGE.md) | Step-by-step instructions for every feature |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Common errors, diagnostics, and fixes |
| [Architecture & Security](docs/ARCHITECTURE.md) | Runtime isolation, trust boundaries, design decisions |
| [MCP & Creative Library](docs/MCP.md) | Local MCP server, tools, resources, and trust model |
| [Creative Library Server](style-server/README.md) | Standalone MCP server deployment and REST API |
| [Publishing](docs/PUBLISHING.md) | GitHub push checklist, release notes, and account setup |
| [Product Specification](docs/SPEC.md) | Vision, markets, roadmap, and full feature plan |
| [Contributing](CONTRIBUTING.md) | Development setup, PR guidelines, and MCP server conventions |
| [Security Policy](SECURITY.md) | Vulnerability reporting, supported versions, hardening measures |
| [License](LICENSE) | MIT — fork it, extend it, build on it |

---

## Development

```bash
npm test              # Unit + integration suite (10 tests)
npm run test:syntax   # Syntax-check all JavaScript sources
npm run test:docker   # Full Docker E2E: static, PHP, Node through the proxy
npm run mcp:docker    # Start the Creative Library MCP in Docker
npm run mcp:start     # Start the Creative Library MCP with Node directly
```

---

## Roadmap

- Python and additional runtime profiles
- Reviewed custom Dockerfile support
- Git-backed project history
- Full binary asset management and project import
- Native desktop packaging (Tauri or similar)
- One-click deployment adapters
- Community libraries for skills, style profiles, and runtime templates

---

## License

MIT. Fork it, extend it, and build on it. The harness is open. The engine is yours.
