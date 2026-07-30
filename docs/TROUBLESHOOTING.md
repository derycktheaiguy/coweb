# Troubleshooting CoWeb

This guide covers common errors, their causes, and specific steps to resolve them.
If your problem is not listed here, check **[Usage Guide](USAGE.md)** and
**[Architecture](ARCHITECTURE.md)** for details on how each component works.

---

## 0. Start here: 60-second diagnostic

Most reported problems come from an incomplete setup rather than a bug. Run
these five checks in order before reading further. Each one rules out a whole
class of failures.

| # | Check | Command | Expected |
|---|---|---|---|
| 1 | Node version | `node --version` | `v18.0.0` or later |
| 2 | Docker daemon | `docker version` | Both **Client** and **Server** sections print, no error |
| 3 | Server running | `npm start` | Terminal prints `CoWeb ... http://localhost:4321/` |
| 4 | Correct URL | open the printed URL | Not `file:///...index.html` |
| 5 | Model reachable | **Settings → Test connection** | Model list populates |

If a check fails, jump straight to the matching section:

- Check 1 fails → [Setup](#1-setup)
- Check 2 fails → [Setup](#1-setup) and [Runtime and Docker](#3-runtime-and-docker)
- Checks 3-4 fail → [Setup](#1-setup) and [Common Misunderstandings](#9-common-misunderstandings)
- Check 5 fails → [Model Connection](#2-model-connection)

### The five most common user-side mistakes

1. **Opening `index.html` directly.** The workspace is a client for a local
   server. Without `npm start` there is no project storage, no Docker control,
   and no preview proxy. Always use the printed `http://localhost` URL.
2. **Docker installed but not started.** Installing Docker Desktop does not
   start the daemon. Launch it and wait for the status indicator to settle
   before pressing **Run**.
3. **Using the wrong port after a fallback.** If `4321` was busy, CoWeb moves
   to the next free port and prints it. A stale bookmark to `4321` will hit
   whatever else is listening there.
4. **Skipping the Ollama CORS setup.** A browser cannot call Ollama until
   `OLLAMA_ORIGINS` is set and Ollama is restarted. Run `scripts/setup.ps1`
   (Windows) or `scripts/setup.sh` (macOS/Linux).
5. **Expecting the CLI bridge to be on by default.** It is opt-in. Start with
   `COWEB_CLI=1` because the bridge grants an agent direct project access.

### Collecting information for a bug report

If nothing above resolves the issue, gather this before opening an issue:

```bash
node --version
docker version
npm start          # copy the full terminal output
```

Also include your operating system and version, the browser and version, the
exact error text from the CoWeb status bar or **Logs** panel, and the steps
that reproduce the problem. Never paste API keys, tokens, or `.env` contents.

---

## 1. Setup

### "workspace unavailable" in the bottom bar

**What happened**: The browser cannot reach the CoWeb local server.

**Check**:
1. Did you run `npm start`? Opening `index.html` directly does not provide
   projects, runtimes, or APIs.
2. Is the server still running? Check the terminal for errors.
3. Is the correct port? If port 4321 was occupied, CoWeb prints the alternate
   port. Use the exact URL from the terminal.
4. Are you behind a proxy or VPN that rewrites localhost? Try
   `http://127.0.0.1:4321/` instead of `http://localhost:4321/`.

### "Docker not running" / "Docker is installed but not running"

**What happened**: The health check found Docker CLI but the daemon rejected
the connection.

**Fix**:
- **Windows / macOS**: Start Docker Desktop. Wait for the whale/docker icon to
  stop animating, then press **Run** again.
- **Linux**: `sudo systemctl start docker` or `sudo dockerd`.
- Verify: `docker version` should show both Client and Server sections without
  errors.

### "Docker was not found"

**What happened**: The `docker` command is not on the system PATH.

**Fix**: Install [Docker Desktop](https://www.docker.com/products/docker-desktop/)
on Windows or macOS, or [Docker Engine](https://docs.docker.com/engine/install/)
on Linux. Restart the terminal, then restart CoWeb.

### Port 4321 already occupied — automatic fallback

CoWeb automatically tries the next port when its default is busy. The terminal
prints the exact URL. If you need a specific port:

```bash
PORT=4401 npm start
```

If every port in the range 4321-4330 is occupied, CoWeb stops and prints the
last port it tried.

### "start CoWeb server" shown when `npm start` is running

Are you opening the file directly (`file:///.../index.html`) instead of the
server URL? The workspace needs `http://localhost:4321/` (or the fallback
port). The file protocol cannot run projects or connect APIs.

---

## 2. Model Connection

### Ollama: "Connection failed" / "Failed to fetch"

| Symptom | Likely Cause | Fix |
|---|---|---|
| Browser network error | Ollama is not running | Run `ollama serve` or start the Ollama desktop app |
| CORS error in browser console | `OLLAMA_ORIGINS` not set | Run `scripts/setup.ps1` (Windows) or `scripts/setup.sh` (macOS/Linux), then restart Ollama |
| 404 from `/v1/models` | Ollama version too old for the OpenAI-compatible endpoint | Upgrade to Ollama 0.5.0 or newer |

After changing `OLLAMA_ORIGINS`, Ollama must be restarted. The setup scripts
handle this automatically. For manual restart, quit the Ollama app completely
or run `sudo systemctl restart ollama` on Linux.

### Ollama: models listed but the model dropdown is empty

CoWeb auto-assigns layers only when the model list loads successfully. Open
**Settings**, press **Test connection & load models** again. If the list is
still empty, confirm at least one model is pulled:

```bash
ollama list
```

### OpenRouter: "401" or "403"

- Verify the API key in **Settings** has no extra spaces or newlines.
- Create a new key at <https://openrouter.ai/keys> if the current one is
  revoked or expired.
- Check your OpenRouter credits at <https://openrouter.ai/credits>.

### OpenRouter OAuth: "OAuth failed"

Cancelled or expired flow. Open **Settings** and press **Connect with
OpenRouter** again. The PKCE flow requires the browser to follow a redirect.
If you blocked pop-ups or third-party cookies, allow them temporarily.

### OpenRouter OAuth: "OAuth needs a local server"

OAuth redirects cannot land on a `file://` page. Run `node server.mjs` and
open the `http://localhost` URL, then try again.

### OpenRouter: "No models available" after connection

The OpenRouter `/models` endpoint returns a large catalog. If it times out,
the connection may be slow. Wait a moment and press **Test connection** again.
If it still fails, verify your network can reach `openrouter.ai`.

### Custom API: model list is empty

CoWeb calls `/models` on the configured base URL. Not all servers expose this
endpoint. When the endpoint is unavailable, switch to **Advanced** mode and
type the model identifier directly into each layer.

### "No supported agent CLI was found"

Enable the bridge with `COWEB_CLI=1` before starting CoWeb. Then confirm the
CLI is installed:

```bash
codex --version
claude --version
```

On Windows, global npm package command shims (`.ps1` / `.cmd`) must be on
`PATH`. If `codex` works in PowerShell but not Command Prompt, restart CoWeb
from PowerShell.

---

## 3. Runtime and Docker

### "Runtime did not become ready" on port after container starts

The Docker container launched but the application did not respond to HTTP
requests within the readiness timeout. Check:

1. Open **Logs** in the right panel to see application output.
2. Is the application listening on `0.0.0.0`? Containers cannot bind to
   `127.0.0.1` and expect the host to reach them. Use `0.0.0.0` or omit the
   host parameter.
3. Did `npm run dev` exit after a build instead of staying alive? Some build
   tools quit after a one-shot production build. Add `--watch` or use
   `npm start` instead.
4. Is the port correct? Node defaults to 3000, Vite to 5173. If your
   framework uses another port, it will not be auto-detected in v0.2.

### "Dependency installation failed"

The temporary install container could not complete `npm ci` or `npm install`.
Check:

- Misspelled package names in `package.json`
- Lockfile from a different platform (`package-lock.json` created on macOS
  may not resolve cleanly in the Alpine container)
- Network restrictions blocking npm registry access from Docker

Fix the `package.json` in the editor, save, and press **Run** again.

### Node runtime starts but the preview is completely blank

The Node development server may be serving content on a path that is not `/`
or may be returning an error. Check **Logs**. If the server logs show it
listening on port 3000 but the logs tab is empty, the application may be
logging to a file rather than stdout.

### PHP runtime: "No input file specified" or blank page

PHP's built-in server (`php -S`) serves from `/workspace`. Ensure
`index.php` exists at the project root. PHP files in subdirectories need
correct relative paths for includes and assets.

### "co-web internal error - gateway timeout" in preview

The application container responded slowly or not at all. This is most common
when:

- A Node process is stuck in an infinite loop
- A PHP script exceeded the default 30-second execution limit
- The container ran out of memory (check Docker Desktop resource usage)

Press **Stop**, review the logs, fix the issue, and press **Run** again.

### Container keeps restarting

The Docker restart policy is `unless-stopped`. If the application process
exits immediately, Docker will restart it. Check **Logs** for the error that
causes the exit and fix the code. The container will stop restarting when
the application stays alive.

---

## 4. Project Files

### "file path leaves project" / "reserved file path"

CoWeb enforces strict path safety:
- `../escape.js` is rejected because it traverses outside the project
- `.coweb/project.json` is reserved for metadata
- Null bytes or absolute paths (`/etc/passwd`) are rejected

Use only relative paths inside the project, such as `src/app.js` or
`styles/theme.css`.

### "binary files cannot be edited as text"

The built-in editor supports a fixed list of text extensions. Files with
unknown extensions are listed but cannot be opened. Use an external editor
for binary assets. This restriction prevents accidental corruption of images
and compiled files.

### "file is too large to edit"

Individual text files are limited to 2 MiB for the built-in editor. Split
large files or use an external editor.

### "too many files in one update"

An AI model may try to return more than 100 files in one turn. CoWeb
deliberately caps batch updates to prevent runaway writes. Ask the model to
split the work into smaller batches if this limit is reached.

### File save during preview does not hot-reload

Not all runtimes watch the filesystem for changes. PHP and the static runtime
serve files on each request (no reload needed). Node runtimes depend on the
framework's dev server. If the framework does not watch or hot-reload is not
configured, press **Reload** in the preview toolbar.

---

## 5. Local CLI Bridge

### "Local CLI bridge is disabled"

The bridge is off by default. Set `COWEB_CLI=1` before starting the server:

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

macOS / Linux:
```bash
COWEB_CLI=1 npm start
```

### "CLI timed out (180s)"

The agent process did not finish within three minutes. The prompt may be too
complex for the model, the model may be processing a very large project, or
the agent may be stuck waiting for interactive input. CoWeb runs in
non-interactive mode, so prompts that ask the agent to confirm will hang until
the timeout.

Try a smaller, more specific prompt, or break the task into steps.

### Codex detected but produces no useful output

The Codex output parser expects the standard header/footer format. If the
model returns a malformed response or the `codex` marker is missing, CoWeb
returns the raw output. This is usually a temporary model-side issue.

### Claude CLI not detected on Windows

Claude Code may be installed as `claude` or `claude-cli`. Run `where claude`
to confirm the executable name. If it is installed through npm globally but
not on the terminal PATH that launched CoWeb, close the terminal and reopen
it, then restart CoWeb.

---

## 6. MCP and Creative Library

### "This preview only connects to localhost MCP servers"

The browser MCP client restricts connections to `localhost`, `127.0.0.1`, or
`::1` addresses. Remote MCP servers are not supported in v0.2. Start the
Creative Library locally:

```bash
npm run mcp:docker
# or
npm run mcp:start
```

### "MCP request timed out"

The Creative Library server did not respond within 12 seconds. Check:
1. Is the server running? `docker ps` or the terminal that ran `npm run mcp:start`.
2. Is the port correct? Default is `http://localhost:4400/mcp`.
3. If running in Docker, did the container start cleanly? Run
   `docker compose -f style-server/docker-compose.yml logs`.

### "origin not allowed" when connecting to the Creative Library

The MCP server validates the browser origin. The CoWeb UI running at
`http://localhost:4321` is an allowed origin by default. If you changed
CoWeb's port or are connecting from a different origin, set `CORS_ORIGINS`:

```bash
CORS_ORIGINS=http://localhost:4401 npm run mcp:start
```

### Creative Library items not appearing in build context

Only items explicitly selected in the **MCP** panel are injected into model
prompts. Connect to the Creative Library, then check the resources you want
to include. The selected resources appear as a count in the badge.

---

## 7. Signature Style

### "Vision model returned no structured design spec"

The vision model may not support structured extraction. Ensure the Vision
layer in advanced settings uses a model known to support image analysis
(GPT-4o, Claude Sonnet, Gemini Flash, or similar). Smaller local vision
models may not produce the expected format.

### Style profile created but builds do not reflect it

Ensure the profile is **active**. Open the Style panel and confirm the profile
has a checkmark or "active" indicator. Inactive profiles are stored but not
injected into prompts.

---

## 8. Browser and UI

### Preview shows "loading runtime…" indefinitely

The preview iframe cannot reach the proxied application. Check:
1. Is the runtime actually running? The pill should show the runtime type and
   "running".
2. Did the container start but the gateway port is still publishing? Wait a
   few seconds and press **Reload**.
3. Are you running a browser extension that blocks iframes or `localhost`
   connections? Try disabling ad blockers or privacy extensions temporarily.

### Dark/Light button does not toggle

Theme preference is stored in `localStorage` under `coweb.theme`. If
localStorage is cleared or blocked by browser settings, the theme resets to
dark on next load. Check your browser's site data settings for localhost.

### "Screenshot needs same-origin assets"

The canvas-based screenshot technique requires all images and fonts to be
same-origin or data URLs. If the project loads external CDN resources,
screenshot capture may fail. Use the **Open** button to open the live runtime
in a new tab, then use the browser's built-in screenshot tool.

### Config or skills import fails with "Invalid JSON"

The import expects valid JSON matching the export format. Files exported from
other CoWeb instances should work. Manually edited files may have syntax
errors. Validate with a JSON formatter before importing.

---

## 9. Common Misunderstandings

### "I opened index.html and nothing works"

The workspace requires the local server. Run `npm start` and open the
printed URL. `index.html` alone provides only the static interface without
project storage, Docker runtimes, file APIs, or CLI bridge.

### "Docker is required even for static HTML files"

Yes. CoWeb serves static files through a real HTTP server in a container,
not by opening them as local files. This ensures that relative paths,
JavaScript modules, and asset references all resolve correctly under real
server conditions. The container also provides the isolation boundary
discussed in the security documentation.

### "I can run npm install in my project and it works"

Node dependencies should be declared in `package.json` so CoWeb's install
container handles them properly. Running `npm install` directly writes
`node_modules` into the project source directory, which may conflict with
the volume overlay CoWeb uses. Let CoWeb manage dependencies through
`package.json` changes.

### "The model returned code but nothing updated"

CoWeb expects the multi-file format:
```
<<<FILE:path/to/file.ext>>>
content
<<<END FILE>>>
```

If the model returns plain code without the delimiters, or uses different
delimiters, CoWeb cannot parse the output. In **Advanced** mode, you can use
a specific coding model that follows the format more reliably. The system
prompt instructs the model to use this exact format.

---

## Getting More Help

1. Read the [Usage Guide](USAGE.md) for step-by-step instructions.
2. Read [Architecture & Security](ARCHITECTURE.md) to understand how CoWeb
   works under the hood.
3. Check the [MCP documentation](MCP.md) for Creative Library details.
4. If you found a bug, open an issue on the GitHub repository (include your
   OS, Node version, Docker version, and the steps that triggered the problem).
5. For security vulnerabilities, use private reporting as described in
   [SECURITY.md](../SECURITY.md).
