# CoWeb Style Server

Your signature style, housed on a machine you own.

This is a tiny, zero-dependency service that stores your **style profiles** — the
design DNA a vision model extracted from screenshots of your past work — plus the
source images. CoWeb connects to it to pull your signature look into any build and
to push new profiles up. Because it is your server, your style stays yours and can
sync across machines and teammates.

## Run it in Docker (recommended)

```bash
cd style-server
docker compose up -d
```

Profiles persist in a named Docker volume, so they survive restarts.

## Or run it directly

```bash
cd style-server
node server.mjs
# http://localhost:4400
```

## Connect CoWeb to it

1. In CoWeb, open **Style**.
2. Under **Style Server**, enter the URL (default `http://localhost:4400`).
3. **Push active profile** to store your signature on the server.
4. On any machine, **Pull from server** to bring your profiles down.

## How the signature works

1. You upload screenshots of websites you built before.
2. A **vision model** (e.g. `granite-vision` via Ollama, or any vision model) studies
   each one and extracts its design DNA: palette (hex), typography, spacing, component
   style, and mood.
3. Multiple samples are distilled into one consistent **signature spec**.
4. When a profile is active, that spec is injected into every build, so new sites for
   completely different businesses still carry your signature look.

The spec is plain text and fully editable in CoWeb, so you can fine-tune it.

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | liveness check |
| GET | `/profiles` | list all profiles |
| GET | `/profiles/:id` | one profile |
| POST | `/profiles` | upsert a profile (body = profile JSON) |
| DELETE | `/profiles/:id` | remove a profile |

A profile is:

```json
{
  "id": "sp-abc123",
  "name": "My Studio Look",
  "notes": "always generous whitespace",
  "spec": "Palette: ... Typography: ... Mood: ...",
  "images": ["data:image/png;base64,..."],
  "source": "server"
}
```

## Security notes

- Set `CORS_ORIGIN` to your CoWeb origin (e.g. `http://localhost:4321`) instead of
  `*` for anything beyond local use.
- The server is meant for your LAN / localhost. Do not expose it publicly without
  adding auth in front of it.

## This is the "custom MCP-like server" idea, done simply

You wanted a server a developer owns that houses what makes their work unique, so a
vision-capable model can reproduce their signature look. That is exactly this: a
small service you control, holding your design DNA, that CoWeb reads from. It is
deliberately a plain HTTP service rather than a full MCP server so it works directly
from the browser with no bridge. A richer MCP transport is documented in
[../docs/MCP.md](../docs/MCP.md) for the future.
