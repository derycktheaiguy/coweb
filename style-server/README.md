# CoWeb Creative Library MCP

Your private creative memory, running on a machine you control.

The Creative Library is a zero-dependency [Model Context Protocol](https://modelcontextprotocol.io/) server for the material that makes a developer or studio distinctive:

- Screenshots and reference websites
- Signature Style profiles
- Brand kits, colors, fonts, logos, and voice rules
- Animation and interaction recipes
- Design patterns and reusable components
- Copy voices and other project guidance

It implements the MCP `2025-06-18` Streamable HTTP transport at `http://localhost:4400/mcp`. The earlier Style Server `/profiles` REST API remains available, and legacy profile files migrate automatically.

## Run in Docker (recommended)

From the CoWeb repository root:

```bash
npm run mcp:docker
```

Or directly:

```bash
cd style-server
docker compose up -d --build
```

The Docker port is published on `127.0.0.1` only. Data persists in the `creative-library-data` named volume.

Stop the standalone service without deleting its volume:

```bash
npm run mcp:docker:stop
```

## Run directly with Node

```bash
npm run mcp:start
# MCP: http://localhost:4400/mcp
# REST: http://localhost:4400
```

Direct mode binds to `127.0.0.1` by default. Override storage with `DATA_DIR` and the port with `PORT`.

## Connect from CoWeb

1. Start the server.
2. Start CoWeb with `npm start`.
3. Open **MCP**.
4. Press **Connect** beside **Creative Library**.
5. Add a reference, brand kit, animation recipe, pattern, component, or copy voice.
6. Check only the resources that should become context for AI builds.

Saved items are not silently sent to a model. CoWeb injects only the checked text resources. Images remain local references unless a future user-approved vision operation reads them.

Signature Style continues to use the compatible REST base URL `http://localhost:4400`.

## MCP capabilities

### Tools

| Tool | Purpose |
|---|---|
| `library_search` | Search names, notes, tags, content, URLs, and structured data |
| `library_get` | Read one item by ID |
| `library_upsert` | Create or update an item |
| `library_remove` | Remove one item |

### Resources

Each item is exposed as:

```text
coweb://library/{id}
```

Stored screenshots and logos are exposed separately as binary resources:

```text
coweb://library/{id}/image/{index}
```

### Supported item types

- `style-profile`
- `reference-site`
- `brand-kit`
- `animation-recipe`
- `design-pattern`
- `component`
- `copy-voice`
- `other`

## REST compatibility

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness, protocol version, types, and item count |
| `GET` | `/library` | List or search all Creative Library items |
| `POST` | `/library` | Create or update an item |
| `GET` | `/library/:id` | Read an item |
| `DELETE` | `/library/:id` | Remove an item |
| `GET` | `/profiles` | List Signature Style profiles |
| `POST` | `/profiles` | Create or update a Signature Style profile |
| `GET` | `/profiles/:id` | Read a Signature Style profile |
| `DELETE` | `/profiles/:id` | Remove a Signature Style profile |

## Security

- Direct mode binds to `127.0.0.1` by default.
- Docker publishes `127.0.0.1:4400`, not a LAN-wide port.
- Incoming browser origins are validated. Loopback CoWeb origins are allowed.
- The container runs as a non-root user with all Linux capabilities dropped, `no-new-privileges`, a read-only root filesystem, PID and memory limits, and no Docker socket.
- URLs are stored as references but never fetched by the server, avoiding server-side request forgery.
- Images must be explicit base64 image data URLs and are size-limited.
- MCP calls are rate-limited.
- Do not expose this service to the public internet without a real authentication and authorization layer.

## Other MCP clients

Any client supporting MCP Streamable HTTP can connect to:

```text
http://localhost:4400/mcp
```

The client should initialize with protocol version `2025-06-18`, send `notifications/initialized`, and then use `tools/list`, `tools/call`, `resources/list`, and `resources/read`.
