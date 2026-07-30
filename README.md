# CoWeb

**Build the web with AI, without leaving the workspace.**

CoWeb combines four things in one local interface:

1. A conversation with the model or coding agent you choose
2. Durable, multi-file project editing
3. A real running application beside the conversation
4. Visual feedback tools such as click-to-edit, responsive viewports, logs, history, and audits

The goal is simple: stop switching between an AI terminal, an editor, and a separate browser tab just to see whether a change worked.

> CoWeb is currently an open source v0.2 preview. Static HTML/CSS/JS, PHP, and Node.js runtimes are implemented. Broader runtime and MCP support remain roadmap work.

## What works now

- Real projects stored under `~/.coweb/projects`
- Static, PHP, and Node.js applications running in Docker
- React, Vue, Svelte, Vite, Next.js, and similar projects through the Node runtime when their `package.json` provides a development or start script
- Automatic runtime detection with a manual override
- Multi-file AI updates and a built-in file editor
- Live preview, runtime logs, reload, open, and responsive viewport controls
- Click-to-edit element targeting
- Accessibility and SEO audit checks against the live page
- Light and dark themes
- A first-run guided tour plus a detailed usage guide
- Local Ollama models with no API key
- OpenRouter by API key or OAuth PKCE
- Any OpenAI-compatible API endpoint
- Opt-in local Codex and Claude Code CLI support for users already signed in through those tools
- Stackable SEO, AEO, GEO, design, accessibility, copywriting, CRO, performance, 3D, and data visualization skills
- Custom skill import and export
- Signature Style profiles extracted from screenshots using a vision model
- Optional self-hosted Style Server

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) on Windows or macOS, or Docker Engine on Linux
- At least one model connection if you want AI generation

Docker is not required to open the interface, but it is required to run real static, PHP, and Node project runtimes.

## Quick start

```bash
git clone <your-future-repository-url>
cd CoWeb
npm start
```

CoWeb binds to `127.0.0.1` and opens the printed localhost URL. The default is `http://localhost:4321/`. If that port is already occupied, CoWeb automatically selects the next available port.

Do not open `index.html` directly when using the full workspace. The local server provides project storage, runtime control, preview instrumentation, and optional agent CLI access.

### Install the current checkout globally

```bash
npm install -g .
coweb
```

Once the package is published, the intended install command is:

```bash
npm install -g coweb
coweb
```

## Connect a model

Open **Settings** and choose one of these paths.

### Ollama

```bash
ollama pull qwen3.5:2b
```

CoWeb connects to `http://localhost:11434/v1`. If browser CORS blocks the connection, run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

On macOS or Linux:

```bash
bash scripts/setup.sh
```

Models downloaded from Hugging Face can also be used when they are served through an OpenAI-compatible local runtime such as Ollama, LM Studio, or llama.cpp.

### OpenRouter

Use either:

- An OpenRouter API key
- **Connect with OpenRouter**, which uses OpenRouter's public OAuth PKCE flow and the user's OpenRouter account credits

### Custom API

Enter a base URL, API key if required, and model. CoWeb works with OpenAI-compatible services and local servers.

### Codex or Claude Code subscription login

CoWeb can call already installed and logged-in agent CLIs. This is how a desktop tool can use a supported vendor CLI login without pretending that a general ChatGPT or Claude web OAuth API exists.

The bridge is intentionally disabled by default because the agent can edit the active project directly.

PowerShell:

```powershell
$env:COWEB_CLI = "1"
npm start
```

Windows Command Prompt:

```bat
set COWEB_CLI=1
npm start
```

macOS or Linux:

```bash
COWEB_CLI=1 npm start
```

Then choose **Settings > Local CLI** and select Codex or Claude Code. CoWeb only exposes its strict allowlist and runs the agent in the active project directory.

## Run a project

1. Choose or create a project.
2. Select **Auto**, **Static**, **PHP**, or **Node**.
3. Press **Run**.
4. Edit a file or describe a change in chat.
5. Watch the same running project update in the center pane.

Node projects use `npm run dev`, `npm start`, `server.js`, or `index.js`, in that order. Declared dependencies are installed into Docker volumes instead of the project directory.

## Security model

Generated applications are untrusted code. CoWeb therefore uses a split control-plane and runtime design.

- The CoWeb server binds to localhost by default.
- Each project application runs in a separate Docker container.
- Isolated projects have no normal outbound Docker gateway.
- A fixed-function Nginx sidecar exposes the project only on an ephemeral `127.0.0.1` port.
- Project containers use a read-only root filesystem and read-only project mount.
- Linux capabilities are dropped and `no-new-privileges` is enabled.
- CPU, memory, PID, and temporary filesystem limits are applied.
- The Docker socket is never mounted into generated project containers.
- CoWeb metadata is stored outside the mounted project directory.
- Node dependency installation uses a separate temporary container with network access, then the application returns to its configured runtime network.

The optional Local CLI mode is a different trust boundary. Codex or Claude Code runs as a host process with the permissions provided by that tool. Only enable it when you trust the selected agent and active project.

Do not expose CoWeb directly to the public internet. It is a local development application, not a multi-tenant hosted service.

## Why the CoWeb control plane runs on the host

Running CoWeb itself inside Docker while asking it to create sibling containers normally requires mounting the Docker socket. That socket is effectively root-equivalent control of the host, so CoWeb does not require or recommend it.

The safest current setup is:

- CoWeb's small Node control plane on localhost
- Every generated site or application inside its own restricted Docker runtime

The included Docker Compose setup can host the CoWeb interface and Ollama, but project runtime management is unavailable there unless a future restricted Docker API proxy is added.

## Cross-platform strategy

CoWeb uses one repository for Windows, macOS, and Linux. Runtime behavior is normalized through Docker, while the control plane is a dependency-light Node application. Separate operating-system repositories are not needed.

A native desktop shell such as Tauri can be added later without replacing the current project and runtime architecture.

## Documentation

- [Usage guide](docs/USAGE.md)
- [Architecture and security](docs/ARCHITECTURE.md)
- [MCP design plan](docs/MCP.md)
- [Product specification](docs/SPEC.md)
- [Style Server](style-server/README.md)

## Development

```bash
npm test
npm run test:syntax
npm run test:docker
```

The unit suite covers project templates, safe file paths, runtime detection, Docker restrictions, gateway configuration, and port detection. `npm run test:docker` starts an isolated temporary CoWeb server and validates static, PHP, and Node applications through the direct gateway and instrumented preview proxy.

## Roadmap

- Local MCP server registry and permissioned tool bridge
- Python and additional runtime profiles
- Explicit, reviewed custom Dockerfile support
- Better binary asset management and project import
- Git integration and richer multi-file checkpoints
- Native desktop packaging
- One-click deployment adapters
- Community libraries for skills, style profiles, and runtime templates

## License

MIT. Fork it, extend it, and build on it.
