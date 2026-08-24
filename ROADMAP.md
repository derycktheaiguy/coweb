# CoWeb Roadmap

This roadmap turns the product vision into buildable milestones. The rule is simple: do not add capability faster than the core can verify and contain it.

## P0 - Freeze the architecture and protect the core

Goal: make CoWeb safe to extend before adding major new features.

### Deliverables

- Split the large browser application into native ES modules while preserving the zero-build workflow.
- Add `ConnectionRegistry` for reusable provider connections.
- Add `AgentProfileRegistry` for persistent role definitions.
- Add schemas for `BuildSession`, `Task`, `Evidence`, `Failure`, `QualityGate`, and `ContextPolicy`.
- Add a central permission model.
- Add CI for syntax/unit tests and Docker E2E where practical.
- Expand tests around API routes, model output parsing, SSE handling, role routing, CLI execution, and preview bridge behavior.
- Add repository contribution templates and contributor-facing extension documentation.

### Exit criteria

- Existing v0.2 behavior remains functional.
- Core orchestration data structures exist and are tested.
- No new major orchestration logic is added to the current monolithic `app.js`.
- CI catches regressions before merge.

## P1 - Context Engine and persistent project intelligence

Goal: make model sessions disposable without losing project understanding.

### Deliverables

- Implement deterministic JSON project indexes.
- Add parsers/readers for `COWEB.md`, `CLIENT.md`, and `DESIGN.md`.
- Implement `ContextManager` with role/task-specific context recipes.
- Add configurable safe context ceiling, default around 60-65%.
- Implement structured working compaction and continuation packets.
- Add memory scopes: developer, client, project, agent experience.
- Add visible memory manager with remember/forget/change-scope controls.
- Add built-in local memory provider interface.
- Prototype optional TencentDB Agent Memory adapter after the local contract is stable.

### Exit criteria

- A fresh worker can continue a task from structured state without prior chat history.
- Context pack creation is deterministic and testable.
- Relevant source/memory can be selected without loading the whole project.
- Workers can be retired and replaced at the context ceiling without losing task state.

## P2 - Task engine and specialist workers

Goal: support real disposable specialists with configurable models and task loops.

### Initial roles

Start with five roles only:

1. Director / Planner
2. Architect
3. Frontend Engineer
4. QA / Browser Specialist
5. Security/Reality Reviewer

Add Designer, Copy, Backend/Integration, Search, and Delivery after the base loop is reliable.

### Deliverables

- Task decomposition and dependency graph.
- Fresh worker session creation from `AgentProfile` + `ContextPack`.
- Per-role provider/model/reasoning/instructions/skills/MCP/tool configuration.
- Bounded task write scopes.
- Retry/repair loop.
- Fallback model/specialist support.
- Structured handoffs.
- Evidence-based completion state.
- Task board UI.

### Exit criteria

- One user request can become multiple atomic tasks.
- Each task runs in a fresh specialist session.
- Failed verification routes back to repair.
- Worker text claiming success cannot mark a task complete.

## P3 - Browser QA and Quality Engine

Goal: make "done" mean the application was actually used and verified.

### Deliverables

- Browser automation runner, preferably isolated from the host control plane.
- Navigation checks.
- Forms and button interaction.
- Console-error capture.
- Network-failure capture.
- Responsive viewport tests.
- Screenshot evidence.
- Accessibility checks.
- Broken-link checks.
- User-defined acceptance checks.
- Structured `Evidence` and `Failure` records.
- Quality policies: Fast, Thorough, Maximum Quality.

### Exit criteria

- A generated application can be exercised automatically.
- Failures are structured and assigned back to the responsible role.
- Tests rerun after repairs.
- Tasks cannot pass with known blocking failures.

## P4 - Councils, judges, and selective Mixture of Agents

Goal: use multiple specialists only where extra judgment improves outcomes.

### Deliverables

- `solo`, `review`, `moa`, `repair-loop`, and `escalation` execution modes.
- Architecture Gate.
- Design/UX Gate when design roles are enabled.
- Content/Search Gate when content roles are enabled.
- Release Gate.
- Structured judge verdicts with blocker vs recommendation distinction.
- Aggregator/Director synthesis.

### Exit criteria

- Critical decisions can be reviewed independently before implementation proceeds.
- Failed gates route work backward.
- Nonblocking opinions do not create infinite perfection loops.

## P5 - Git-backed project history

Goal: replace fragile in-browser checkpoints with project-wide, inspectable history.

### Deliverables

- Git status/diff service.
- Initialize repository when approved.
- Task/milestone checkpoints.
- Rollback.
- Branch/worktree support later for safe parallel work.
- GitHub remote/push integration using existing user authentication rather than collecting PATs.

### Exit criteria

- Every meaningful passing milestone can be checkpointed.
- Users can see what an agent changed.
- Recovery is project-wide, not single-file only.

## P6 - Knowledge ingestion and client workspace

Goal: give specialists durable business/client context.

### Deliverables

- Client workspace above projects.
- Knowledge uploads: PDF, DOCX, XLSX/CSV, Markdown/TXT, images.
- Native parsing first, OCR fallback, vision where needed.
- Tesseract optional local OCR integration.
- Publishable/Internal/Restricted classification.
- Provenance on extracted facts.
- Knowledge JSON index.
- Structured company/client profile.
- Decision log.

### Exit criteria

- A project can be reopened months later and understand its client, rules, architecture, and prior decisions without old chat history.
- Unsupported factual claims can be flagged instead of invented.

## P7 - Integrations and Secrets Vault

Goal: make external services planned, testable project capabilities.

### Deliverables

- `IntegrationProvider` interface.
- `SecretStore` interface.
- Local encrypted/OS-backed secret storage strategy.
- Agents see secret declarations, not raw values by default.
- First adapters: PocketBase, Supabase, Stripe.
- Firebase adapter after the contract stabilizes.
- Integration capability/compatibility metadata.
- Integration-specific verification checks.

### Exit criteria

- Planner can recommend services from project requirements.
- Secrets never need to be pasted into source files.
- Integrations can be verified before release.

## P8 - Visual editing and Motion System

Goal: make the running website directly adjustable while keeping source code authoritative.

### Deliverables

- Rich selected-element packet: selector, rect, viewport, relevant computed styles, DOM context.
- Point-and-instruct editing.
- Design-token editing.
- Spacing/type/color controls.
- Motion settings and `prefers-reduced-motion` validation.
- Gesture intent for reorder/resize where practical.
- Source translation after temporary preview manipulation.

### Exit criteria

- User can select a rendered element, request/change it, and the persisted source reproduces the result after reload.

## P9 - CoWeb Studio / creative pipeline

Goal: make image creation and editing part of the website workflow.

### Deliverables

- `ImageProvider` interface.
- Local/cloud provider adapters.
- Investigate InvokeAI as a friendly local creative engine.
- Keep ComfyUI as a separate provider/service integration where licensing boundaries require it.
- Subject/scene/style references.
- Variations, crop, background removal, upscale.
- Persistent project media library.
- Asset metadata and rights/source fields.
- AI-generated images flow directly into project assets/content.

### Exit criteria

- A designer/content worker can request a real project asset, generate/edit it, save it, use it in source, and verify the page visually.

## P10 - Deployment adapters

Goal: ship without leaving CoWeb.

### Deliverables

- `DeploymentProvider` interface.
- GitHub Pages adapter for compatible static projects.
- Vercel adapter.
- Netlify adapter.
- Firebase Hosting adapter.
- Hostinger/community providers as contracts mature.
- Deployment compatibility filtering.
- Preview deploy and production deploy.
- Environment/secret transfer with explicit permission.
- Post-deploy smoke tests.

### Exit criteria

- Supported projects can go from passing local build to verified deployed URL through CoWeb.

## P11 - Maintenance mode

Goal: keep CoWeb valuable after launch.

### Deliverables

- Structured content store.
- Blog/articles.
- Galleries.
- Testimonials.
- Services/products/pricing.
- Team/FAQ/promotions.
- Content queue and scheduled-publishing architecture.
- Project health dashboard.
- Regression checks after maintenance changes.

### Exit criteria

- A developer or business owner can make future site changes through the same plan -> change -> test -> ship loop.

## P12 - Plugin and community ecosystem

Goal: allow contributors to expand CoWeb without destabilizing core.

### Extension contracts

- IntegrationProvider
- DeploymentProvider
- MemoryProvider
- ImageProvider
- Model/BackendProvider
- RuntimeProvider
- QAProvider
- ContentProvider
- DesignProvider
- Skills
- MCP servers
- Agent/team/workflow presets

### Contributor experience

- Example extension for each contract.
- Manifest/schema documentation.
- Permission declarations.
- Automated extension tests.
- Git-native Skill format.
- Shareable `coweb-team.json` and workflow presets.
- GitHub Discussions/RFC process.
- `good first issue` and `help wanted` lanes.

### Exit criteria

- A contributor can build one useful extension without understanding or modifying CoWeb core internals.

## First implementation target

Do not begin with the whole roadmap.

The first serious implementation slice is:

**P0 + the smallest vertical slice of P1/P2/P3**

Build this end-to-end:

1. Create an `AgentProfile` for Frontend and QA.
2. Create one atomic `Task`.
3. Build a task-specific Context Pack.
4. Spawn a fresh Frontend worker.
5. Apply its changes to a real project.
6. Run a deterministic/browser verification.
7. On failure, produce structured evidence and retry with a fresh/continued worker under the context ceiling.
8. On pass, checkpoint task state and terminate the worker.

If that loop is reliable, every additional specialist becomes an extension of a proven system rather than another source of complexity.
