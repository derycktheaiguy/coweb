# Contributing to CoWeb

Thank you for helping build a local-first AI application workspace.

## Development setup

Requirements:

- Node.js 18 or newer
- Docker Desktop on Windows or macOS, or Docker Engine on Linux
- Optional Ollama or another OpenAI-compatible model provider

```bash
npm start
npm test
npm run test:syntax
npm run test:docker
```

Start the Creative Library MCP separately when working on MCP features:

```bash
npm run mcp:docker
```

## Pull requests

- Keep Windows, macOS, and Linux behavior in one repository.
- Preserve localhost-only defaults and the split control-plane/runtime security model.
- Do not mount the Docker socket into generated project containers.
- Add tests for protocol, storage, runtime, permission, and path-handling changes.
- Update user documentation when behavior changes.
- Keep dependencies minimal and justify new runtime dependencies.
- Never include API keys, OAuth tokens, user projects, model weights, screenshots with private information, or Creative Library data.

## MCP contributions

Custom servers should prefer MCP Streamable HTTP for browser compatibility. They must validate `Origin`, document every tool's effect, mark destructive tools accurately, and avoid exposing a LAN or public port by default.

Model-controlled MCP tool execution requires a visible confirmation and audit path. Do not bypass the human-in-the-loop design to make a demo appear more autonomous.

## Reporting bugs

Include the operating system, Node version, Docker version, runtime type, reproduction steps, and relevant sanitized logs. Remove tokens and private project content before posting.
