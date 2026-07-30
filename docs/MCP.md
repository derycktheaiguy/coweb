# MCP Support — Design Note (planned for v0.2)

This documents how Model Context Protocol (MCP) support will work in CoWeb, and
the one real constraint that shapes the design. Written so contributors can pick
it up.

## Why MCP fits CoWeb

Many CoWeb users are developers. Letting them attach their own MCP servers means
the build agent can call custom tools: fetch from their database, read their design
system, hit an internal API, pull live inventory, run a linter. That turns CoWeb
from a page generator into an extensible build platform.

## The constraint: browsers cannot spawn stdio servers

Most MCP servers are launched as a local process over **stdio** (e.g.
`npx @modelcontextprotocol/server-filesystem`). A browser tab cannot spawn a
process or speak stdio. So there are two transport classes:

| Transport | Browser-only (`index.html`) | With `node server.mjs` |
|-----------|:---------------------------:|:----------------------:|
| **HTTP / SSE** MCP server | ✅ direct fetch | ✅ direct fetch |
| **stdio** MCP server (npx-style) | ❌ impossible | ✅ via bridge |

Conclusion: MCP is **progressive enhancement**. The single-file app supports
HTTP/SSE servers directly. Full stdio support arrives when the user runs the
optional Node server, which becomes a bridge.

## Architecture

```
                 ┌─────────────────────────────┐
                 │        CoWeb (browser)       │
                 │  agent loop with tool-calls  │
                 └───────────────┬──────────────┘
                                 │
             ┌───────────────────┴───────────────────┐
             │                                        │
   HTTP/SSE MCP server                     WebSocket to server.mjs
   (direct fetch, any URL)                          │
                                          ┌──────────┴──────────┐
                                          │   server.mjs bridge │
                                          │  spawns stdio MCP    │
                                          │  child processes,    │
                                          │  proxies JSON-RPC    │
                                          └──────────┬──────────┘
                                                     │ stdio
                                          ┌──────────┴──────────┐
                                          │  npx mcp-server-...  │
                                          └─────────────────────┘
```

## Work items

1. **Agent tool-calling loop.** Extend the chat loop to send `tools` (OpenAI
   function-calling schema) and handle `tool_calls` in the stream: pause, execute
   the tool, append the result as a `role:"tool"` message, continue. This is the
   biggest piece and is model-dependent (the model must support tool calls; most
   modern ones do, including many local models via Ollama).
2. **MCP client (browser).** Implement JSON-RPC 2.0 over:
   - `fetch` for HTTP MCP servers,
   - `EventSource`/SSE for streaming servers,
   - `WebSocket` to `server.mjs` for stdio-bridged servers.
   Handle `initialize`, `tools/list`, `tools/call`, `resources/list`.
3. **server.mjs stdio bridge.** Add a `--mcp` mode that reads a small
   `mcp.json` (list of servers + commands), spawns each on demand, and proxies
   JSON-RPC frames over a WebSocket. Guard with an allowlist and localhost-only.
4. **UI.** An "MCP Servers" modal (mirrors the Skills modal): add a server by URL
   or by command, list discovered tools, toggle which are exposed to the agent,
   and show call activity in the HUD/transcript.
5. **Config + sharing.** Persist server definitions in localStorage, export/import
   as JSON so teams can share a toolset, just like Skills and model configs.

## Security

- stdio bridge is **off by default**, localhost-bound, and requires an explicit
  allowlist of commands. It never auto-runs arbitrary commands from a page.
- Tool calls are surfaced in the transcript so the user sees exactly what ran.
- HTTP MCP servers are subject to normal CORS; document that servers must allow
  the CoWeb origin.

## Example `mcp.json` (bridge mode)

```json
{
  "servers": [
    { "name": "filesystem", "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "./"] },
    { "name": "postgres", "url": "http://localhost:8931/sse" }
  ],
  "allowlist": ["npx", "node"]
}
```

## Status

Not yet implemented. The Skills system shipped first because it delivers most of
the "custom expertise" value with zero transport complexity. MCP is the natural
next step for the developer audience.
