# CoWeb

**Build the web with AI. Together.**

> The harness is the product. The engine is yours.

CoWeb is an AI-native web building runtime. You describe a website, any model you
choose builds it, and it renders **live and unsandboxed** in a true emulator pane.
Black backgrounds render black. Neon glows glow. Three.js fills the viewport.
Whatever the model builds runs exactly as intended.

It runs **100% in your browser**, speaks the **OpenAI-compatible API**, and works
**local-first with Ollama** so you can build with **zero API keys and zero cost**.
It also connects to **cloud models by API** (OpenRouter or any OpenAI-compatible endpoint).

> New here? Open the app and take the built-in **guided tour** (Help button), or
> read the [full Usage Guide](docs/USAGE.md).

<!-- A local model building a page live, with zero cloud cost. -->
![CoWeb demo](docs/demo.gif)

---

## Quick start

### Option A — just open it (fastest)
Download the repo and open `index.html` in any modern browser. That is the whole app.

To build with a **local model** (no keys), install [Ollama](https://ollama.com),
pull a model, and let the browser talk to it:

```bash
ollama pull qwen3.5:2b            # or any model you like
```

Then allow the browser to reach Ollama (one time):

- **Windows:** `powershell -ExecutionPolicy Bypass -File scripts\setup.ps1`
- **macOS / Linux:** `bash scripts/setup.sh`

These set `OLLAMA_ORIGINS=*` and restart Ollama so the browser can call it.

### Option B — run the tiny server (recommended)
Gives you a real `http://localhost` origin (needed later for WebContainers) and
auto-opens your browser. Requires Node 18+.

```bash
node server.mjs
# → http://localhost:4321/
```

### Option C — Docker (isolated, one command)
Runs CoWeb **and** a bundled Ollama together, models persisted in a volume:

```bash
docker compose up
# open http://localhost:4321/  →  point LLM config at http://localhost:11434/v1
```

---

## What it does (v0.1)

- **Three-panel UI** — chat, live render, code. Collapsible. **Light / dark toggle.**
- **Any model, any provider** — Ollama (local), OpenRouter, or any OpenAI-compatible
  endpoint. Models are auto-discovered from the provider's `/models` endpoint.
  **One-click OAuth** sign-in for OpenRouter (no manual keys).
- **Six-layer routing** — CoWeb classifies each turn and routes it to the right tier
  (Director / Vision / Reasoning / Nano / Writer). Short edits go to the fast model,
  full builds to the strong one. Force a **specific model per turn**, so you can build
  with your best coder then switch to your best writer. A live HUD shows the layer,
  token count, and latency.
- **Skills** — stackable expert modules (SEO, AEO, GEO, Design System, Accessibility,
  Copywriting, CRO, Performance, 3D, Data Viz). Toggle them on and the model applies
  that expertise automatically. Write and share your own as JSON.
- **Signature Style** — upload screenshots of your past work; a vision model extracts
  your design DNA (palette, type, spacing, mood) into a reusable profile. Turn it on
  and every new build carries *your* signature look, even for a totally different
  business. Store profiles in your own [Style Server](style-server/) (Docker).
- **Self-healing render loop** — runtime errors in the render are captured and fed back
  to the model, which fixes them automatically. *If it does not render, it is not done.*
- **Click-to-edit** — click any element in the render; its selector is injected into the
  next prompt. Say "make that bigger" and the model knows which *that*.
- **Design tokens panel** — edit `:root` colors/spacing and the render hot-reloads.
- **Checkpoints / time-travel** — every build and edit is snapshotted; revert anytime.
- **In-browser audit** — accessibility + SEO checks scored against the live DOM.
- **Assets** — drag-drop image upload to base64, plus free AI image generation via
  Pollinations (no key).
- **Export** — download the project as a `.zip` or copy the code. Zero dependencies.

---

## Configuration

CoWeb never hardcodes a provider. Every LLM layer speaks the same three fields:

```
Base URL    the /chat/completions endpoint (e.g. http://localhost:11434/v1)
API Key     bearer token (blank for local Ollama)
Model       the model id exactly as the provider expects it
```

That universal connector works with OpenRouter, Anthropic-via-proxy, Groq, Together,
Fireworks, DeepSeek, xAI, Perplexity, Ollama, LM Studio, llama.cpp, or anything that
launches next year. Settings persist in `localStorage`. Export/import your whole
config as JSON.

---

## Security model (read this)

CoWeb renders **AI-generated code**. The protection is the **browser sandbox**: the
render runs in an `iframe` and cannot touch your filesystem or OS. "Zero restrictions"
means CoWeb does not strip the model's *design* (styles, scripts, colors), not that
the code gets OS access.

- The local model only generates text; it executes nothing.
- For extra isolation, use the **Docker** path, which keeps the toolchain and Ollama
  in containers.
- Do not expose the dev server to a public network. It is meant for `localhost`.

---

## Cross-platform

One codebase runs on **Windows, macOS, and Linux** — it is a browser app plus a
zero-dependency Node server. The only OS-specific pieces are the small setup scripts
(`scripts/setup.ps1` / `scripts/setup.sh`) that enable Ollama CORS and open the app.

---

## Roadmap

- **v0.2** WebContainers (React/Vue/Svelte/Next), advanced per-layer config, config presets, [MCP servers](docs/MCP.md)
- **v0.3** Vision URL-to-design, side-by-side model comparison
- **v0.4** PHP-WASM, Pyodide, full-stack runtimes
- **v0.5** Video generation, full media pipeline
- **v0.6** Knowledge base, SEO/GEO/AEO content, spreadsheet-to-charts
- **v1.0** Community preset library, one-click deploy, plugin architecture

---

## License

MIT. Fork it, extend it, build on it. The harness is open. The engine is yours.
