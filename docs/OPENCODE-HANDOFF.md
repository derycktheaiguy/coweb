# OpenCode Implementation Handoff

## Mission

Move CoWeb from the current v0.2 implementation toward the architecture in `VISION.md` and `ROADMAP.md` without destabilizing the working product.

This is an implementation handoff, not permission to build the whole roadmap in one session.

The immediate objective is to make CoWeb **safe to extend**, then prove the smallest real specialist-worker loop end-to-end.

## Mandatory first read

Read these files in this order:

1. `AGENTS.md`
2. `VISION.md`
3. `ROADMAP.md`
4. `docs/ARCHITECTURE.md`
5. `docs/ORCHESTRATION.md`
6. `docs/CONTEXT-MEMORY.md`
7. `SECURITY.md`
8. `CONTRIBUTING.md`
9. `package.json`

Then inspect the current source before making changes:

- `app.js`
- `index.html`
- `server.mjs`
- `runtime-bridge.js`
- `src/server/project-store.mjs`
- `src/server/docker-runtime.mjs`
- `test/`
- `scripts/docker-e2e.mjs`

If the local working tree already contains changes from a prior audit/session, inspect them first. Do not overwrite or discard unknown work. Use `git status` and `git diff` before editing.

## Current facts to preserve

CoWeb already has valuable working behavior. Preserve it while refactoring:

- durable multi-file projects;
- static/PHP/Node Docker runtimes;
- localhost-only control plane;
- restricted runtime containers and Nginx gateway;
- live preview and injected runtime bridge;
- logs and runtime controls;
- click-to-edit selection;
- model/provider configuration;
- optional local CLI agent bridge;
- Skills support;
- Creative Library MCP work;
- accessibility/SEO audit behavior;
- existing self-heal behavior;
- current tests and Docker E2E.

Do not weaken security boundaries to make refactoring easier.

# Milestone 1 — Decompose the browser application safely

## Goal

Reduce the risk of adding orchestration by extracting coherent client-side responsibilities from the large `app.js` into **native ES modules**, with no build step and no intentional user-visible behavior change.

This milestone is successful only if the existing app still works and the tests remain green.

## Why this comes first

The future systems — Agent Profiles, context management, tasks, QA evidence, memory, integrations, deployment and visual editing — must not be added as more conditionals in the existing monolithic browser script.

We need clean seams before adding capability.

## Target shape

Do not force this exact tree if inspection reveals a better minimal boundary, but stay close to it:

```text
src/client/
  main.js
  state.js
  workspace.js
  providers.js
  preview.js
  selection.js
  editor.js
  assets.js
  audits.js
  skills.js
```

Additional small modules are allowed when they represent an existing coherent responsibility. Do not create empty future-facing modules.

## Extraction strategy

Refactor incrementally, not in one rewrite.

Recommended sequence:

1. Extract pure/constants/state helpers first.
2. Extract workspace/project/file API functions.
3. Extract provider/model configuration and routing helpers that can move without changing behavior.
4. Extract preview/runtime bridge UI handling.
5. Extract selection/click-to-edit behavior.
6. Extract editor/file rendering helpers.
7. Extract assets/audits/skills where boundaries are clear.
8. Leave orchestration/chat behavior in place until its dependencies are clean enough to move safely.
9. Introduce `src/client/main.js` as the composition/bootstrap point.
10. Change `index.html` to load the native module entry only when the migrated code is ready.

Avoid a flag-day rewrite of `app.js`.

## Important constraint

The current provider/layer behavior should remain functionally equivalent during Milestone 1. Do **not** redesign Director/Vision/Reasoning/Nano/Writer routing yet. That comes after the client boundaries and tested contracts exist.

## Tests to add while extracting

Whenever logic can be made pure/testable, cover it.

Highest-value candidates include:

- layer classification;
- provider/model configuration normalization;
- generated file block parsing;
- safe path/file helper behavior exposed on the client side;
- SSE chunk/parser logic if extractable;
- selected-element context formatting;
- task-independent context helpers already present;
- audit result normalization where applicable.

Do not create tests that simply snapshot implementation trivia.

## Milestone 1 acceptance criteria

All of the following must be true:

- [ ] Browser code is meaningfully decomposed into native ES modules.
- [ ] No build/transpile step is required.
- [ ] Existing core UI loads.
- [ ] Existing project open/create/save behavior still works.
- [ ] Existing preview/runtime start/stop/log behavior still works.
- [ ] Existing model configuration still works.
- [ ] Existing click-to-edit/selection behavior still works.
- [ ] Existing audits/assets/skills behavior is not knowingly broken.
- [ ] No security invariant is weakened.
- [ ] `npm test` passes.
- [ ] `npm run test:syntax` passes.
- [ ] `npm run test:docker` passes when Docker is available.
- [ ] `git diff` contains no accidental rewrites unrelated to this milestone.
- [ ] No placeholder orchestration modules were added.

If any item is not verified, Milestone 1 is not complete.

# Milestone 2 — Introduce tested orchestration contracts only

Do not start this until Milestone 1 passes.

## Goal

Create small, serializable, tested data contracts that the future orchestrator can use. Do **not** build the full orchestration engine yet.

Start with the minimum useful contracts:

```text
Connection
AgentProfile
ContextPolicy
Task
Evidence
Failure
QualityGate
BuildSession
```

Prefer a server-side/shared module location that does not add more logic to `app.js`.

## AgentProfile must support the architecture we have defined

At minimum, the schema should be able to represent:

- stable role id/name;
- backend/provider connection id;
- model id;
- reasoning setting/capability;
- editable instructions reference/content;
- Skills list;
- MCP/tool grants;
- permissions;
- context policy and safe ceiling;
- retry policy;
- fallback agent/model configuration;
- session strategy (fresh per task by default).

Do not hard-code current vendor/model preferences into the role contract.

**Models are replaceable; roles are stable.**

## ContextPolicy must represent

- safe context ceiling, default around 60-65%;
- required context domains;
- optional/retrieved context domains;
- explicitly excluded context;
- compaction behavior;
- fresh-session default;
- output/tool reserve where known.

## Task must represent

- id;
- goal;
- responsible role;
- dependencies;
- acceptance criteria;
- relevant files/scope;
- status;
- attempt count;
- evidence/failure references;
- handoff/continuation metadata.

## Evidence/Failure must be structured

Never reduce verification to an agent saying "it works."

Evidence should be able to record:

- command/test;
- pass/fail;
- expected vs actual;
- file/artifact references;
- console/network/runtime information;
- screenshot path/reference when applicable;
- severity;
- responsible task/role.

## Milestone 2 acceptance criteria

- [ ] Contracts are serializable.
- [ ] Validation rejects malformed states where practical.
- [ ] Unit tests cover lifecycle/state rules.
- [ ] A worker cannot mark a task `complete` merely by returning success text.
- [ ] No provider is hard-coded as the universal model source.
- [ ] No production orchestration loop has been shoved into browser conditionals.
- [ ] Existing v0.2 behavior remains working.

# Milestone 3 — Smallest real vertical worker loop

Do not start until Milestone 2 passes.

## Goal

Prove the architecture with **only two worker roles**:

1. Frontend Engineer
2. QA / Verifier

The test is not to build an entire website. The test is to complete one atomic modification on a real CoWeb project using structured state and evidence.

## Required flow

```text
atomic Task
  -> build task-specific Context Pack
  -> fresh Frontend worker
  -> apply actual file changes
  -> run/render actual project
  -> QA verifies acceptance criteria
  -> if fail: structured Failure/Evidence
  -> repair worker gets only relevant context + failure evidence
  -> rerun verification
  -> if pass: checkpoint task state
  -> retire worker
```

## Rules

- Fresh worker session per task is the default.
- Do not load full prior chat history.
- Context should stay under the configured safe ceiling (~60-65% default).
- If the task reaches the ceiling, create a continuation packet and use a fresh worker.
- The filesystem and runtime are authoritative.
- QA must be independent from the implementer's success claim.
- Limit retries and support escalation/fallback rather than infinite loops.

## Milestone 3 acceptance criteria

- [ ] One atomic task can be represented and persisted.
- [ ] One `AgentProfile` can be resolved to a configured provider/model/backend.
- [ ] A task-specific Context Pack is generated without loading the whole project.
- [ ] A fresh worker can perform a real file change.
- [ ] Verification is based on deterministic/runtime evidence.
- [ ] Failure routes back to repair with structured evidence.
- [ ] Pass is computed from acceptance criteria/evidence.
- [ ] Worker/session can be discarded without losing project/task state.

# Stop conditions

Stop and hand off rather than continuing when any of these occurs:

- model context approaches the configured 60-65% safe ceiling;
- a change would require broad architecture outside the current milestone;
- tests expose a pre-existing blocker that changes the plan materially;
- security would need to be weakened;
- repeated repair attempts fail and a stronger/different specialist should be used;
- the working tree contains unexpected changes that cannot be safely attributed.

A stop is not failure if it leaves a precise handoff.

# Required handoff format

At the end of each worker session produce:

```text
MILESTONE

TASK

STATUS

FILES_CHANGED

TESTS_RUN

RESULTS

ACCEPTANCE_CRITERIA
- [x] ...
- [ ] ...

DECISIONS

FAILURES / RISKS

CURRENT_GIT_DIFF_SUMMARY

NEXT_ACTION

CONTEXT_CONTINUATION
Only the minimum state a fresh worker needs.
```

# What not to build yet

Until the first three milestones are reliable, do not attempt to fully implement:

- 10-role team UI;
- MoA councils everywhere;
- TencentDB/OpenViking memory integration;
- Stripe/Supabase/PocketBase production integrations;
- Secrets Vault;
- image studio;
- Penpot integration;
- OCR pipeline;
- deployment-provider suite;
- client portal;
- maintenance scheduler;
- plugin marketplace.

The contracts should anticipate these capabilities, but working vertical slices come first.

# Definition of success for this handoff

Success is not "a lot of new code."

Success is:

1. CoWeb is easier to safely modify than before.
2. Existing behavior still works.
3. The orchestration contracts are explicit and tested.
4. A fresh specialist can complete one task, be independently verified, hand off structured state, and disappear.
5. The next specialist does not require the previous specialist's full conversation.

Once that loop is reliable, expand one specialist/provider/capability at a time.