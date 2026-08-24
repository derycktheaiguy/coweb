# CoWeb Agent Operating Rules

This file defines how any AI coding agent must work on the CoWeb repository.

CoWeb is a local-first, open-source AI web-development workspace. The goal is not to maximize the amount of code produced per session. The goal is to leave the repository working, tested, understandable, and closer to the architecture described in `VISION.md`, `ROADMAP.md`, `docs/ORCHESTRATION.md`, and `docs/CONTEXT-MEMORY.md`.

## Read before significant work

Before modifying architecture or behavior, read:

- `VISION.md`
- `ROADMAP.md`
- `docs/ARCHITECTURE.md`
- `docs/ORCHESTRATION.md`
- `docs/CONTEXT-MEMORY.md`
- `SECURITY.md`
- `CONTRIBUTING.md`
- `package.json`

Then inspect the actual implementation relevant to the assigned task. Documentation is intent; the filesystem and running application are the source of truth.

## Non-negotiable rules

1. **One scoped task per worker session.** Do not expand a task because another feature would be convenient.
2. **No fake completion.** Do not claim a file, route, test, integration, or behavior exists unless you verified it from the filesystem/runtime.
3. **No placeholders standing in for required functionality.** Do not leave mock APIs, fake backends, empty folders, TODO architecture, or pretend integrations to make a milestone look complete.
4. **Preserve working behavior.** Refactors must not silently change user-visible behavior unless the task explicitly requires it.
5. **Preserve security invariants.** Never weaken localhost defaults, Docker isolation, path protection, secret handling, origin checks, permission gates, or the no-Docker-socket rule merely to make a feature easier.
6. **Prefer interfaces over conditionals.** New provider, agent, memory, QA, integration, image, or deployment capabilities should be implemented behind explicit contracts rather than accumulating special cases in `app.js` or `server.mjs`.
7. **Keep dependencies minimal.** New runtime dependencies require a concrete justification.
8. **Do not rewrite unrelated files.** Make the smallest coherent change that completes the task.
9. **Tests are part of implementation.** Add or update tests for meaningful behavior changes.
10. **The agent does not decide that a task is done.** Completion requires acceptance criteria plus evidence from tests/runtime/diff inspection.

## Context discipline

Long-running model context is disposable. Project intelligence belongs in CoWeb and the repository.

- Normal working context should stay below roughly **60-65%** of the model's usable context window.
- Do not load the whole repository when only a few modules are relevant.
- Prefer structured project indexes, targeted file reads, summaries, Git diffs, task requirements, and relevant decisions.
- Do not repeatedly inject old conversation history.
- If context approaches the safe ceiling before the task is complete, stop adding broad context and prepare a continuation handoff.

Before retiring a worker because of context pressure:

1. save actual filesystem state;
2. run the relevant tests;
3. inspect the current diff;
4. record what passes and fails;
5. record unresolved blockers;
6. produce a structured continuation handoff;
7. let a fresh worker continue from files + evidence, not from the full conversation.

## Required implementation loop

For every non-trivial task:

1. **Inspect** the existing implementation.
2. **Restate the task internally** as measurable acceptance criteria.
3. **Implement** the smallest correct change.
4. **Run** the relevant application/tests.
5. **Verify actual artifacts** on disk and behavior in the runtime.
6. If anything fails: **diagnose -> repair -> rerun**.
7. Inspect `git diff` for unintended changes.
8. Only then produce a handoff for independent review.

A task status should conceptually move through:

`planned -> working -> implemented -> verifying -> repairing (if needed) -> passed -> checkpointed -> complete`

Never jump from `working` directly to `complete`.

## Verification expectations

Use the strongest available evidence for the task:

- unit/integration tests;
- syntax checks;
- Docker runtime tests;
- browser/runtime behavior;
- console/network errors;
- filesystem verification;
- Git diff;
- screenshots or structured QA evidence when applicable.

Current baseline commands include:

```bash
npm test
npm run test:syntax
npm run test:docker
```

Run the subset relevant to an intermediate change, but a milestone should finish with the full applicable suite.

## Source-of-truth hierarchy

When information conflicts, prefer:

1. actual filesystem/runtime state;
2. tests and recorded evidence;
3. current architecture/security contracts;
4. current project/task JSON state;
5. durable project decisions/memory;
6. handoff summaries;
7. old conversational claims.

## Agent specialization

CoWeb is being designed around configurable specialist roles. A worker should act only within its assigned role/task.

Examples include:

- orchestrator/director;
- architect;
- designer;
- copy/content specialist;
- frontend engineer;
- backend/integration engineer;
- search/SEO/AEO/GEO specialist;
- QA/browser verifier;
- security reviewer;
- delivery/deployment specialist.

Different roles may use different providers, models, reasoning levels, instructions, skills, MCP tools, permissions, context recipes, retry policies, and fallback models.

**Models are replaceable. Roles and contracts are stable.**

## Handoffs

Do not dump a full conversation into the next worker. Produce the minimum context the next role needs.

Use this format when handing work to another agent:

```text
TASK
<id/name>

GOAL
<one precise outcome>

STATUS
<implemented / verifying / repair-required / passed>

FILES CHANGED
- ...

FILES/AREAS RELEVANT TO NEXT WORKER
- ...

DECISIONS
- ...

ACCEPTANCE CRITERIA
- [x] ...
- [ ] ...

TESTS / EVIDENCE
- command -> result
- runtime evidence

KNOWN FAILURES / RISKS
- ...

NEXT ACTION
<one concrete next action>

DO NOT REVISIT
<settled decisions unless new evidence proves them wrong>
```

Recipient-specific handoffs are preferred. A QA handoff should emphasize acceptance criteria and evidence. A frontend handoff should emphasize API contracts and UI requirements. A security handoff should emphasize auth, secrets, inputs, permissions, and trust boundaries.

## Memory rules

Persistent memory must be curated rather than accumulated.

Good durable memory:

- verified project facts;
- explicit user/client preferences;
- architectural decisions and reasons;
- recurring failure/repair patterns;
- stable integration constraints;
- reusable lessons proven by tests or user acceptance.

Bad durable memory:

- raw chat transcripts;
- superseded hypotheses;
- temporary debugging chatter;
- unverified model guesses;
- giant tool outputs.

Every factual business claim intended for publication should retain provenance when possible.

## Architecture direction

Do not implement the entire future system in one pass. The intended long-term core includes contracts such as:

- `ConnectionRegistry`
- `AgentProfileRegistry`
- `SkillRegistry`
- `MCPRegistry`
- `WorkflowRegistry`
- `BuildSession`
- `Task` / `TaskGraph`
- `ContextManager`
- `MemoryProvider`
- `QualityGate` / `Evidence`
- `IntegrationProvider`
- `DeploymentProvider`
- `ImageProvider`
- `QAProvider`

These names express architecture, not permission to scaffold empty modules. Add a contract only when the current milestone uses it and tests it.

## Anti-overengineering rule

Before adding a new abstraction, ask:

- Does the current milestone require it?
- Does it replace growing special-case logic?
- Can it be tested now?
- Does it leave CoWeb simpler to reason about?

If not, defer it.

## Completion report

At the end of a task, report:

```text
FILES_CHANGED

TESTS_RUN

RESULTS

ACCEPTANCE_CRITERIA

KNOWN_LIMITATIONS

DECISIONS

REVIEW_HANDOFF
```

If any required acceptance criterion is not met, the task is **not complete**. Say exactly what remains.