# CoWeb Usage Guide

This guide covers the current v0.2 workspace. For an interactive introduction, open CoWeb and choose **Help > Start guided tour**.

## 1. Install the prerequisites

CoWeb needs:

- Node.js 18 or newer
- Docker Desktop on Windows or macOS, or Docker Engine on Linux
- An AI model connection if you want generated changes

Check the first two from a terminal:

```bash
node --version
docker version
```

Docker must be running before a project can start.

## 2. Start CoWeb

From the repository:

```bash
npm start
```

CoWeb opens a localhost URL, normally `http://localhost:4321/`. If port 4321 is occupied, the server automatically tries the next port instead of crashing.

The complete workspace should be run through `server.mjs`. Opening `index.html` directly does not provide durable projects, Docker runtime APIs, or the optional local agent bridge.

### Optional environment variables

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | Preferred control-plane port | `4321` |
| `HOST` | Bind address | `127.0.0.1` |
| `COWEB_PROJECTS_DIR` | Project storage root | `~/.coweb/projects` |
| `COWEB_CLI` | Enable local Codex and Claude Code bridge when set to `1` | off |
| `NO_OPEN` | Do not open a browser when set to `1` | off |
| `COWEB_ISOLATE` | Enable control-page cross-origin isolation headers when set to `1` | off |

Keep the default localhost bind unless you understand the security consequences of exposing a local development tool.

## 3. Take the guided tour

A new browser profile receives an 11-step first-run tour. It explains:

- Project and runtime controls
- Model connection status
- Chat and model routing
- Live preview
- Click-to-edit
- Files, logs, history, and audit tabs
- Skills and Signature Style
- Self-healing
- Light and dark themes

Replay it anytime with **Help > Start guided tour**. The Help dialog also links back to this document.

## 4. Create and run a project

The workspace bar is directly below the top navigation.

1. Use the **Project** menu to select an existing project.
2. Press **New** to create a project.
3. Choose **Auto**, **Static**, **PHP**, or **Node** in the Runtime menu.
4. Press **Run**.
5. Press **Stop** when you no longer need the runtime.

Projects are real directories under `~/.coweb/projects` unless `COWEB_PROJECTS_DIR` overrides the location.

### Runtime selection

**Auto** detects the stack in this order:

1. `package.json` means Node
2. Any `.php` file means PHP
3. Otherwise use the static runtime

The runtime selector can override detection for the current launch.

### Static runtime

Use this for HTML, CSS, browser JavaScript, and assets that need only a web server.

- Image: `busybox:1.36`
- Internal port: `8080`
- Project mounted read-only

### PHP runtime

Use this for PHP pages and simple PHP applications.

- Image: `php:8.3-cli-alpine`
- Command: PHP's development server
- Internal port: `8080`
- Project mounted read-only

### Node runtime

Use this for Node servers and JavaScript frameworks.

CoWeb starts the first available option:

1. `npm run dev -- --host 0.0.0.0`
2. `npm start`
3. `node server.js`
4. `node index.js`

Vite projects are detected on port 5173. Other Node projects default to port 3000 unless project metadata specifies another port.

Dependencies from `package.json` are installed by a temporary dependency container. `node_modules` and framework caches live in Docker volumes, not in the source project.

## 5. Understand the live preview

A running project is shown inside the center pane. This is the actual Docker-hosted application, not a copied HTML string.

CoWeb gives each project a local preview origin similar to:

```text
http://project-id.localhost:4321/
```

The control plane proxies the project and injects `runtime-bridge.js` into HTML responses. That bridge provides:

- Runtime error reporting
- Console forwarding
- Click-to-edit element selection
- Live DOM audit requests
- Design token inspection

Non-HTML assets and WebSocket upgrades pass through the preview proxy without HTML rewriting.

### Preview controls

- **Desktop / Tablet / Mobile** change the viewport width.
- **Pick** arms click-to-edit mode.
- **Reload** reloads the current runtime.
- **Shot** uses an in-page capture when possible. Cross-origin runtime pages open separately so the browser's screenshot feature can be used.
- **Open** opens the live project in a new tab.

## 6. Edit files manually

The right panel contains a file selector and editor.

1. Choose a text file.
2. Edit its contents.
3. Press **Save**.
4. Reload the preview if the framework does not hot-reload automatically.

Use **New file** to add a supported text file. Server-side safe-path checks reject traversal outside the project and reject CoWeb's reserved metadata namespace.

Binary project asset browsing is still limited in this preview. Uploaded chat assets are handled separately in the chat panel.

## 7. Connect an AI model or coding agent

Open **Settings**.

### Local Ollama

Install Ollama, then pull one or more models:

```bash
ollama pull qwen3.5:2b
```

CoWeb expects the OpenAI-compatible endpoint at:

```text
http://localhost:11434/v1
```

If the browser reports a CORS error, run the included setup script and restart Ollama.

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

macOS or Linux:

```bash
bash scripts/setup.sh
```

Hugging Face models can be used after they are downloaded or imported into a compatible server such as Ollama, LM Studio, or llama.cpp. CoWeb talks to the serving endpoint rather than managing the model files itself.

### OpenRouter API key

1. Select **OpenRouter**.
2. Paste an API key.
3. Press **Test connection & load models**.
4. Save the configuration.

### OpenRouter OAuth

Select **OpenRouter** and press **Connect with OpenRouter**. CoWeb uses OpenRouter's public OAuth PKCE flow, receives a user-controlled OpenRouter key, and stores it in browser local storage.

This uses OpenRouter account credits. It is not a general ChatGPT Plus or Claude web subscription OAuth mechanism.

### Custom OpenAI-compatible API

Select **Custom**, then enter:

- Base URL
- API key if required
- Model selection after loading the provider's model catalog

This path supports local and cloud servers that implement compatible `/models` and `/chat/completions` endpoints.

### Local Codex or Claude Code CLI

This path is for users who already have an installed vendor CLI and have signed in through it.

The bridge is disabled by default. Enable it before launching CoWeb.

PowerShell:

```powershell
$env:COWEB_CLI = "1"
npm start
```

Command Prompt:

```bat
set COWEB_CLI=1
npm start
```

macOS or Linux:

```bash
COWEB_CLI=1 npm start
```

Then:

1. Open **Settings**.
2. Select **Local CLI**.
3. Choose Codex or Claude Code.
4. Press **Test connection & load models**.
5. Save.

CoWeb checks only its allowlisted executables. Prompts are sent through standard input, not interpolated into a shell command. The agent runs in the active project directory and may edit files directly.

This mode has more host access than a Docker project runtime. Enable it only when you trust the active project and agent.

## 8. Build and refine through chat

Enter a request such as:

> Build a responsive PHP site for a roofing contractor with a quote form, service areas, local SEO metadata, and a dark blue design system.

For API and Ollama models, CoWeb asks the model to return exact multi-file blocks:

```text
<<<FILE:index.php>>>
complete file contents
<<<END FILE>>>
```

CoWeb validates paths, writes the returned files, refreshes the editor, and starts or reloads the selected runtime.

For Local CLI agents, CoWeb asks the agent to inspect and edit the active project directly, then refreshes the file list and preview when the agent finishes.

### Per-turn routing

The composer supports automatic routing and manual roles.

- **Reasoning** handles full builds and larger changes.
- **Nano** handles small targeted edits.
- **Director** is available for high-level planning.
- **Writer** focuses on content and copy.
- **Vision** supports screenshot and style analysis.

You can also force a specific model or local agent for one turn.

### Advanced model configuration

Advanced mode assigns a model to each layer. This makes it possible to use:

- A strong coding model for architecture
- A small local model for quick edits
- A vision model for screenshots
- A writing model for copy

## 9. Click-to-edit

1. Start the project.
2. Press **Pick**.
3. Click an element in the preview.
4. Enter a request such as `make that heading smaller and left aligned`.

The runtime bridge sends the element selector, tag, classes, and a short text sample back to the composer. CoWeb adds that context to the next prompt.

## 10. Use the right-panel tools

| Tab | Purpose |
|---|---|
| **Code** | Select, create, edit, save, copy, and export project files |
| **Tokens** | Inspect and edit CSS custom properties when available |
| **History** | Revert recent in-session file checkpoints |
| **Logs** | Read stdout and stderr from the active application container |
| **Audit** | Run accessibility and SEO checks against the live DOM |

Current history is an in-session convenience feature, not a replacement for Git. Persistent, repository-level checkpoints are roadmap work.

## 11. Skills

Open **Skills** to enable expert instruction modules.

Built-in areas include:

- SEO
- AEO
- GEO
- Design systems
- Accessibility
- Copywriting
- Conversion optimization
- Performance
- Three.js and 3D
- Data visualization

Skills can be stacked. They are injected into model instructions for each build.

You can also:

- Create a custom skill with a name, category, and instructions
- Export skills as JSON
- Import skills shared by another user

MCP server management is not implemented yet. The planned permission and transport model is described in [MCP.md](MCP.md).

## 12. Signature Style

Open **Style** to create a reusable visual profile from screenshots.

1. Give the profile a name.
2. Upload two to four screenshots.
3. Ensure the Vision layer uses a vision-capable model.
4. Press **Extract & create**.
5. Activate the resulting profile.

The profile can include palette, typography, spacing, shapes, effects, mood, and layout guidance. Active style guidance is injected into future prompts.

The optional Style Server in `style-server/` stores profiles in a user-controlled local service and can run in Docker.

## 13. Images and assets

- Drag image files into CoWeb or use **Upload**.
- Click an asset to copy its data URL.
- Use **Image** to request a free image from Pollinations.

The current generated-project export focuses on editable text files. Rich binary asset persistence and project import are roadmap items.

## 14. Self-healing

When **Self-heal** is enabled, runtime errors reported by the preview bridge can be sent back to the active model for a limited number of repair attempts.

Self-healing is a feedback loop, not a security boundary. Review generated changes and use runtime logs when an application still fails.

## 15. Light and dark themes

Use the top-bar **Light** or **Dark** button. The preference is stored in browser local storage.

Both themes use dedicated text, muted text, panel, border, and soft-border tokens so controls and separators remain visible.

## 16. Security notes

Project containers use:

- Read-only root filesystems
- Read-only source mounts
- Dropped Linux capabilities
- `no-new-privileges`
- CPU, memory, and PID limits
- Localhost-only published gateway ports
- Internal Docker networking by default
- No Docker socket access

The Nginx gateway denies CoWeb's reserved metadata path. New project metadata is stored outside the mounted project folder.

Node dependency installation temporarily needs outbound access to download declared packages. The running application returns to the project's configured network afterward.

Browser JavaScript in a generated application still follows normal browser behavior and may attempt web requests. Review projects before entering sensitive data into them.

## 17. Troubleshooting

### Docker not running

Start Docker Desktop or the Docker daemon, then press **Run** again. The runtime status pill reports whether Docker is available.

### Port 4321 is already in use

Current CoWeb versions automatically select the next port. Use the exact URL printed in the terminal.

To request a specific port:

PowerShell:

```powershell
$env:PORT = "4401"
npm start
```

Command Prompt:

```bat
set PORT=4401
npm start
```

### Model connection fails

- Confirm the provider process is running.
- Confirm the base URL includes the compatible API prefix, commonly `/v1`.
- Check Ollama CORS configuration.
- Confirm the API key is valid for the selected provider.
- For Local CLI, confirm `COWEB_CLI=1`, then run `codex --version` or `claude --version`.

### Node runtime starts but the preview is blank

- Open **Logs**.
- Confirm the development server listens on `0.0.0.0`, not only `localhost` inside the container.
- Confirm the project uses port 3000 or a detected Vite port, or set project runtime metadata through the API until a UI field is added.
- Confirm the start script remains running instead of exiting after a build.

### A framework dependency will not install

The dependency installer uses `npm ci` when a lockfile exists and `npm install --no-package-lock` otherwise. Check package names, lockfile compatibility, Docker network access, and the runtime logs.

### Local CLI is installed but not detected

Run the CLI's version command from the same terminal environment that starts CoWeb. On Windows, global npm command shims must be visible on `PATH`.

## 18. Cross-platform notes

The same repository supports Windows, macOS, and Linux.

- Paths are normalized by the project store.
- Runtime environments are normalized by Docker.
- Local CLI discovery uses platform-appropriate command resolution.
- The Node control plane has no third-party runtime dependency.

A separate repository per operating system is not necessary.
