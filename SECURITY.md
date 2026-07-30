# Security Policy

CoWeb runs AI-generated application code and connects to local tools, so security boundaries are part of the product rather than optional deployment advice.

## Reporting a vulnerability

Once the public repository is created, use GitHub's private vulnerability reporting or a private security advisory. Do not open a public issue containing an exploit, credential, private project, or sensitive local path.

Until a public security channel is configured, keep the report private and provide only the minimum reproducible details to the repository owner.

## Supported version

The current `v0.2` preview receives security fixes. Older untagged prototypes are not supported.

## Security expectations

- CoWeb and its local MCP services bind or publish to loopback by default.
- Generated projects run in restricted Docker containers without the Docker socket.
- All project containers drop Linux capabilities, enable `no-new-privileges`, use read-only rootfs, and have PID/memory/CPU limits.
- The Local CLI bridge is opt-in because it runs a trusted agent process on the host.
- The CLI bridge filters sensitive environment variables and pipes prompts via stdin (no shell interpolation).
- Creative Library MCP resources are selected explicitly before entering model context.
- Automatic arbitrary MCP tool execution is disabled until a human-confirmation and audit workflow ships.
- The preview proxy injects a frame-safe CSP instead of stripping upstream security headers entirely.
- API mutating endpoints validate the browser Origin header against loopback-only values.
- Both the main API and the MCP server apply in-memory token-bucket rate limiting.
- CoWeb is not a hardened multi-tenant public web service. Do not expose it directly to the internet.

## Secrets

Never commit API keys, OAuth tokens, `.env` files, credentials, model-provider exports, private MCP configuration, or user data. Revoke any credential that is accidentally disclosed. CoWeb maintainers will never ask users to paste a personal access token into an issue or chat.
