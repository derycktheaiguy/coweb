# Local MCP and Creative Library

CoWeb v0.2 includes a secure localhost Model Context Protocol foundation. It is designed as the platform's private extension layer rather than as a cloud account requirement.

## What is implemented

- A zero-dependency Creative Library MCP server in `style-server/`
- MCP `2025-06-18` Streamable HTTP at `/mcp`
- `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`, `resources/list`, `resources/read`, and `resources/templates/list`
- Tools for searching, reading, saving, and removing creative library items
- Resources for reference sites, style profiles, brand kits, animation recipes, patterns, components, copy voices, and stored images
- Browser MCP server registry with connection testing and discovery
- Explicit trusted-tool toggles
- Explicit resource selection and text-resource injection into the build prompt
- MCP configuration import and export
- A Docker deployment restricted to `127.0.0.1`
- Backward compatibility with the original Signature Style `/profiles` API

## Why this matters

A developer can keep the material that makes their work unique on their own machine:

- Screenshots of previous work
- Websites they admire and notes explaining why
- Logo, palette, typography, and brand-voice rules
- Motion timing and CSS animation recipes
- Preferred components and layout patterns
- Reusable copy and content rules

A vision-capable model can extract structured design guidance from screenshots through Signature Style. The Creative Library then preserves the source references and reusable guidance. The user chooses which resources are included in each build context.

## Architecture

```mermaid
flowchart LR
  UI[CoWeb browser UI] -->|MCP Streamable HTTP| MCP[Local MCP servers]
  UI -->|selected text resources| LLM[Chosen local or remote model]
  MCP --> LIB[(Creative Library volume)]
  MCP --> CUSTOM[Developer-built local servers]
  LLM --> PROJECT[Project files]
  PROJECT --> RUNTIME[Restricted Docker runtime]
  RUNTIME --> UI
```

The browser cannot spawn stdio processes. The current client therefore supports localhost Streamable HTTP endpoints. A future control-plane bridge can add permissioned stdio servers without changing the user-facing registry.

## Current trust model

1. CoWeb accepts MCP endpoint URLs on `localhost`, `127.0.0.1`, or `::1` only.
2. The user explicitly enables each server.
3. The user explicitly chooses trusted tools.
4. The user explicitly checks which resources become model context.
5. Only text resource content is injected into builds. Binary screenshots are not silently uploaded.
6. Saving a Creative Library item is a direct user action.
7. Automatic model-driven arbitrary tool calls are not enabled in v0.2.

The final limitation is intentional. MCP recommends a visible human-in-the-loop flow for tool calls. CoWeb will not let a model silently invoke developer tools until the confirmation transcript, per-tool permissions, call timeouts, and audit trail are complete.

## Creative Library tools

- `library_search`
- `library_get`
- `library_upsert`
- `library_remove`

The remove tool is marked destructive. CoWeb's UI does not invoke it without an explicit user operation.

## Start it

```bash
npm run mcp:docker
# or
npm run mcp:start
```

Then open **MCP** in CoWeb and connect to:

```text
http://localhost:4400/mcp
```

## Adding a custom local server

A custom server must:

- Implement MCP Streamable HTTP
- Provide one endpoint such as `http://localhost:8931/mcp`
- Permit the CoWeb loopback browser origin through CORS
- Validate `Origin` to prevent DNS rebinding
- Bind or publish only on loopback unless the developer deliberately adds authentication

Open **MCP**, enter its name and endpoint, and select the tools and resources you trust.

## Next MCP milestones

1. A reviewed model tool-calling loop with visible confirmation and transcript entries
2. Per-tool policies such as always allow, ask every time, and deny
3. A localhost control-plane bridge for allowlisted stdio MCP servers
4. Project-specific MCP selections instead of only browser-profile selections
5. Vision indexing that converts reference screenshots into searchable structured metadata
6. Optional embedding search through a local model or database
7. Portable team Creative Library bundles without secrets
