# Publishing CoWeb to GitHub

CoWeb is ready to live in one cross-platform repository. Do not create separate Windows, macOS, and Linux repositories. The Node control plane and Docker runtime boundary are deliberately portable.

## Before choosing an account

Keep all work local until the owner chooses the GitHub account and final repository name. A GitHub personal access token must never be pasted into chat, committed, placed in a config export, or saved in the repository.

Recommended authentication:

```bash
gh auth login --web
gh auth status
```

The browser login flow is preferable to copying a token into a terminal command because it avoids shell-history leakage.

## Pre-push checklist

Run from the repository root:

```bash
npm test
npm run test:syntax
npm run test:docker
docker compose config
npm pack --dry-run
git diff --check
git status --short
```

Also verify:

- `.env`, credentials, model files, user projects, logs, and Creative Library data are not tracked.
- `git remote -v` is empty or points to the intended account.
- The active branch is `main`.
- README screenshots do not reveal tokens, private bookmarks, customer names, local file paths, or account details.
- The repository contains the MIT `LICENSE`, `SECURITY.md`, and `CONTRIBUTING.md`.

## Option A: GitHub CLI

After the owner selects the authenticated account and repository name:

```bash
gh auth status
gh repo create coweb --public --source=. --remote=origin --push
```

If the chosen name differs, replace `coweb`. Confirm the account shown by `gh auth status` before running the create command.

## Option B: Create an empty repository in the browser

1. Choose the intended GitHub account or organization.
2. Create a public repository.
3. Do not initialize it with a README, `.gitignore`, or license because the local project already has them.
4. Copy the repository URL.
5. Run:

```bash
git remote add origin https://github.com/ACCOUNT/REPOSITORY.git
git push -u origin main
```

Use Git Credential Manager or `gh auth login`. Do not embed a token in the remote URL.

## After the first push

1. Add repository topics such as `ai`, `mcp`, `ollama`, `docker`, `web-builder`, `php`, `nodejs`, and `local-first`.
2. Enable GitHub Discussions if community design and MCP extensions are welcome.
3. Enable private vulnerability reporting and security advisories.
4. Add a short screen recording and clean screenshots to the README.
5. Create a `v0.2.0` release with the working features and known limitations.
6. Add branch protection after the initial setup if multiple contributors join.
7. Publish to npm only after confirming the `coweb` package name and reviewing `npm pack --dry-run`.

## Known release wording

Be precise in the first release:

- Static, PHP, and Node runtime support is implemented.
- Local Ollama, OpenRouter, compatible APIs, and opt-in agent CLIs are implemented.
- Local MCP Streamable HTTP discovery and selected resource context are implemented.
- Automatic model-driven arbitrary MCP tool execution and stdio bridging remain roadmap work.
