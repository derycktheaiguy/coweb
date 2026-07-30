# CoWeb Usage Guide

A practical walkthrough of every function and option. If you prefer to learn by
doing, click **Help → Start guided tour** inside the app.

---

## 1. Start CoWeb

- **Fastest:** open `index.html` in any modern browser.
- **Recommended:** `node server.mjs`, then open the URL it prints (usually
  `http://localhost:4321/`). This gives a real localhost origin and auto-opens the browser.
- **Isolated:** `docker compose up` runs CoWeb plus a bundled Ollama.

On first launch you get an **8-step guided tour**. It replays anytime from the
**Help** button in the top bar.

---

## 2. Connect a model (Settings)

CoWeb works with **local models and cloud models by API**. Open **Settings** and pick one:

### Local (Ollama) — free, no key, offline
1. Install [Ollama](https://ollama.com) and pull any model:
   ```bash
   ollama pull qwen3.5:2b
   ```
2. Allow the browser to reach Ollama (one time), then restart Ollama:
   - Windows: `powershell -ExecutionPolicy Bypass -File scripts\setup.ps1`
   - macOS/Linux: `bash scripts/setup.sh`
   - Or manually set `OLLAMA_ORIGINS=*`.
3. CoWeb auto-detects it on `localhost:11434` and picks sensible models.

### OpenRouter — one key, hundreds of cloud models
1. Get a key at [openrouter.ai](https://openrouter.ai).
2. Settings → **OpenRouter** → paste the key → **Test connection & load models**.
3. Every layer fills with cloud models (Claude, GPT, Gemini, DeepSeek, and more).

### Custom — any OpenAI-compatible API
Point CoWeb at any endpoint with three fields:
```
Base URL   e.g. https://api.groq.com/openai/v1
API Key    your bearer token
Model      the model id exactly as the provider expects
```
Works with Groq, Together, Fireworks, DeepSeek, xAI, Perplexity, LM Studio,
llama.cpp, or any proxy. New providers never need a CoWeb update.

### One-click sign-in (OAuth)
For **OpenRouter**, you can skip manual keys entirely. Select **OpenRouter** in
Settings and click **Connect with OpenRouter**. You log into your OpenRouter
account, approve CoWeb, and a user-controlled key is created and stored in your
browser automatically. It uses your existing OpenRouter credits.

> OAuth requires an `http://localhost` origin, so run CoWeb with `node server.mjs`
> (not by double-clicking the file) for the sign-in redirect to work.

**About using a ChatGPT Plus / Codex or Claude subscription directly:** this is not
possible for any third-party app, including CoWeb. Those "Sign in with ChatGPT"
buttons belong to OpenAI's own first-party apps and are tied to their private
clients; there is no public OAuth that lets another app bill against your chat
subscription, and attempting it violates their terms. To use those models in CoWeb,
use the provider's **API key** (billed per token) via Custom, or reach them through
OpenRouter.

> **Mix local and cloud.** In **Advanced** mode you assign a model per layer.
> Example: a tiny local model for fast edits, Claude via API for planning.

Press **Test connection & load models**. Models are pulled live from the
provider's `/models` endpoint. Settings persist in your browser; nothing is sent
anywhere except the provider you choose. Use **Export/Import JSON** to share a config.

---

## 3. Build a website

1. Type a description in the chat, for example
   *"a neon cyberpunk landing page for a coffee shop with a hero and a menu"*.
2. Press **Enter** (Shift+Enter for a newline). The model streams code and it
   renders live in the center pane.
3. Keep chatting to refine: *"make the hero taller"*, *"add a contact form"*.

**The HUD** (top bar) shows the connected model, the active **layer**, token count,
and latency.

---

## 4. Refine visually

- **Pick** (render toolbar): click it, then click any element in the render. Its
  selector is attached to your next message, so you can say *"make that bigger"*.
- **Viewport**: Desktop / Tablet / Mobile widths.
- **Reload / Shot / Open**: re-run the render, save a PNG screenshot, or open the
  build in a new tab.

---

## 5. The right panel

| Tab | What it does |
|-----|--------------|
| **Code** | The raw HTML. Edit it and press **Apply**, or **Copy** / **Export** as `.zip`. |
| **Tokens** | Every `:root` CSS variable (colors, spacing, fonts). Edit and the render hot-reloads. |
| **History** | A checkpoint of every build and edit. **Revert** to any earlier version. |
| **Audit** | Accessibility + SEO checks scored against the live DOM. |

---

## 6. Model routing (the six-layer idea)

CoWeb classifies each message and routes it to the right model tier:

- **Reasoning** — full builds and complex changes.
- **Nano** — short, targeted edits (fast, cheap). "make the button blue" goes here.
- **Director** — high-level planning (strongest model).
- **Writer** — copy and content, tuned for prose.
- **Vision** — image/screenshot understanding.

Auto-routing is on by default. Above the chat box you can:
- Pick a **role** for the turn (Build / Edit / Plan / Write), or leave it on Auto.
- Force a **specific model** for a single turn with the model dropdown. This is how
  you say "use my best coder to build, then switch to my best writer for the copy,
  then a great image model for assets." Set exact models per role in
  **Settings → Advanced**.

---

## 7. Skills — stackable expertise

Open **Skills** (top bar) to toggle expert modules. When a skill is on, its
guidance is injected into the model's instructions on every build, so the model
applies that expertise automatically. Active skills show as chips above the chat box.

Built-in skills:

| Category | Skills |
|----------|--------|
| Content | SEO, AEO, GEO, Copywriting |
| Design | Design System, Accessibility |
| Growth | Conversion (CRO) |
| Engineering | Performance, 3D / Three.js, Data Viz |

- **Stack them.** Turn on SEO + Design System + Copywriting together for a
  marketing page that ranks, looks good, and converts.
- **Add your own.** Write a custom skill (name + instructions), e.g. a "Brand Voice"
  module. It is saved and reusable.
- **Share.** Export/import skills as JSON to share a setup with your team or the
  community.

---

## 7b. Signature Style — build in your own look

Open **Style** (top bar) to teach CoWeb your signature design.

1. **Upload screenshots** of websites you built before (2-4 of your best gives the
   strongest signature).
2. Click **Extract & create**. A vision model studies each screenshot and pulls out
   the design DNA: palette (hex), typography, spacing, component style, and mood.
   Multiple samples are distilled into one consistent signature spec.
3. The profile turns on automatically. Now every new build carries *your* look, even
   for a completely different business.

The extracted spec is plain text and **fully editable** (click **Spec**), so you can
fine-tune it or add notes like "always generous whitespace, avoid gradients".

**Requires a vision-capable model** for the Vision layer (Settings → Advanced). Local
options include `granite-vision` or `llava` via Ollama; cloud options include GPT-4o
or Claude vision via OpenRouter.

### Your own Style Server (optional, Docker)

Keep your signature profiles on a server you own so they stay yours and sync across
machines:

```bash
cd style-server
docker compose up -d      # http://localhost:4400
```

In CoWeb → **Style** → set the Style Server URL → **Push active profile** to store it,
**Pull from server** to bring profiles down on any machine. See
[style-server/README.md](../style-server/README.md).

---

## 8. Self-healing

With **self-heal** on (checkbox by the chat box), CoWeb captures runtime errors
from the render and asks the model to fix them automatically, up to twice per build.
*If it does not render, it is not done.*

---

## 8. Assets & images

- **Drag-drop** any image onto the window to add it as a base64 asset.
- **Image** button: generate an image from a text prompt via Pollinations (free, no key).
- Click an asset thumbnail to copy its data URL, or reference assets by name in chat.

---

## 9. Themes

Toggle **Light / Dark** from the top bar. Your choice is remembered.

---

## Troubleshooting

- **"Connection failed" with Ollama** — it is a CORS block. Set `OLLAMA_ORIGINS=*`
  and restart Ollama (run the setup script). Confirm Ollama is running.
- **Port already in use** — the server auto-falls back to the next free port and
  prints the URL. Or just open the port that is already running.
- **Screenshot fails** — pages that pull cross-origin CDN images cannot be captured
  to PNG by the browser; CoWeb opens the render in a tab instead. Use your OS
  screenshot tool for those.
- **Model returns no HTML** — some very small models drift. Try a larger model for
  the reasoning layer, or rephrase.
