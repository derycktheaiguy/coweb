# CoWeb Orchestration Architecture

## Goal

CoWeb should coordinate a small, configurable set of specialist role definitions while using fresh worker sessions for individual tasks. The system must favor verified completion over fast but fragile generation.

## Core model

- Role definitions persist.
- Worker sessions are normally disposable.
- Tasks are atomic and measurable.
- Context is task-specific and budgeted.
- The filesystem/runtime are authoritative.
- Quality gates control phase transitions.
- Failed work loops back to the responsible specialist until it passes or escalates.

## Default role slots

1. Director / Planner
2. Architect
3. Designer
4. Copy / Content Specialist
5. Frontend Engineer
6. Backend / Integration Engineer
7. Search Specialist
8. QA / Browser Specialist
9. Security Reviewer
10. Delivery Engineer

Projects may activate fewer roles. The orchestrator may spawn temporary hyper-specialists for tasks such as Stripe, Supabase, PocketBase, motion, image creation, accessibility, migrations, or deployment providers.

## AgentProfile

An `AgentProfile` is configuration, not a live conversation.

Suggested shape:

```json
{
  "id": "frontend-engineer",
  "name": "Frontend Engineer",
  "connectionId": "openai-primary",
  "backend": "codex",
  "model": "user-selected",
  "reasoning": "high",
  "instructionsPath": "agents/frontend.md",
  "skills": ["responsive-web", "accessibility"],
  "tools": ["project-files", "browser", "tests"],
  "mcp": ["browser"],
  "permissions": {},
  "contextPolicyId": "frontend-default",
  "verificationPolicyId": "frontend-quality",
  "retryPolicyId": "standard-repair",
  "fallbackProfileId": "frontend-senior"
}
```

Provider/model capability negotiation must be explicit. Unsupported reasoning or tool features should be reported rather than silently emulated.

## BuildSession

The persistent unit of orchestration is a `BuildSession`, not a model conversation.

A session should eventually contain:

- project goal
- approved brief
- requirements
- selected workflow/team
- task graph
- task statuses
- active worker IDs
- file leases
- quality gates
- failures
- evidence
- decisions
- costs/usage
- checkpoints
- deployment state

## Task lifecycle

```text
planned
  -> ready
  -> working
  -> implemented
  -> verifying
  -> failed -> repairing -> verifying
  -> passed
  -> checkpointed
  -> complete
```

Workers cannot directly set `complete`.

## Task contract

Every task should include:

- stable ID
- role/specialist type
- goal
- dependencies
- bounded write scope
- relevant context selectors
- acceptance criteria
- verification policy
- retry/escalation policy
- expected artifacts

Example:

```json
{
  "id": "TASK-027",
  "role": "frontend-engineer",
  "goal": "Implement responsive navigation",
  "dependsOn": ["TASK-012"],
  "writeScope": [
    "src/components/Header.tsx",
    "src/styles/navigation.css"
  ],
  "acceptanceCriteria": [
    "works at 320px, 375px, 768px and desktop",
    "Escape closes the mobile menu",
    "keyboard focus remains visible",
    "no horizontal overflow",
    "no console errors"
  ]
}
```

## Worker lifecycle

1. Orchestrator chooses an AgentProfile.
2. Context Engine builds a task-specific Context Pack.
3. Fresh worker session starts.
4. Worker inspects actual project state.
5. Worker implements.
6. Worker self-verifies.
7. Quality system independently verifies when required.
8. Failure evidence is returned to the responsible role.
9. Worker repairs and verification repeats.
10. On pass, CoWeb records evidence, memory, decisions, and checkpoint.
11. Worker terminates.

## Context ceiling

Workers should not routinely approach full model context.

Recommended defaults:

- healthy: under 50%
- monitor: 50-60%
- compact / handoff preparation: 60-65%
- above configured ceiling: retire/replace worker

Before retirement:

1. Persist filesystem changes.
2. Run relevant tests.
3. Capture diff.
4. Record unresolved failures.
5. Extract durable decisions/memory.
6. Create a structured continuation packet.
7. Spawn a fresh worker if work remains.

## Structured handoffs

Handoffs are recipient-specific. Do not pass entire worker transcripts.

Suggested fields:

```json
{
  "task": "TASK-027",
  "status": "repair_required",
  "completed": [],
  "failing": [],
  "filesChanged": [],
  "decisions": [],
  "evidence": [],
  "nextAction": "",
  "recipient": "qa-browser"
}
```

A QA handoff should emphasize acceptance criteria and evidence. A frontend handoff from backend should emphasize API contracts. A security handoff should emphasize boundaries, secrets, validation, permissions, and dependencies.

## Mixture of Agents

Use multiple agents selectively.

Execution modes:

- `solo`: one specialist
- `review`: specialist then independent reviewer
- `moa`: multiple relevant specialists then aggregator
- `repair-loop`: specialist -> verify -> repair
- `escalation`: replace with stronger/different specialist after repeated failure

Recommended MoA use cases:

- requirements/architecture
- high-impact design decisions
- difficult debugging after repeated failures
- payment/auth/security-sensitive changes
- release readiness

Avoid MoA for trivial edits.

## Councils / judges

Specialists propose work. Judges decide whether a gate passes.

Potential gates:

### Architecture Gate
- frontend judge
- backend judge
- security judge
- UX judge

### Design Gate
- UX judge
- visual judge
- brand judge

### Content Gate
- brand judge
- SEO/AEO/GEO judge

### Implementation Gate
- deterministic tests
- browser QA
- visual QA
- accessibility QA

### Release Gate
- requirement coverage
- browser QA
- security
- production readiness

Judge output must be structured:

```json
{
  "decision": "revise",
  "blockingIssues": [],
  "recommendations": []
}
```

Only blockers should force a phase backward. Recommendations should not create endless perfection loops unless required by the selected quality policy.

## Evidence-driven completion

A task may require evidence such as:

- expected files exist
- no blocked placeholder/TODO implementations
- unit/integration tests pass
- actual application renders
- browser interactions pass
- console errors = 0
- relevant network requests pass
- responsive checks pass
- screenshot evidence exists
- accessibility checks pass
- security checks pass

The orchestrator computes completion from evidence. It should not trust textual claims of success.

## File ownership and concurrency

Parallel work must avoid uncontrolled shared-file writes.

Initial implementation can sequence conflicting tasks. Later versions may support file leases or Git worktrees.

Example scopes:

- Content: `content/**`
- Design: `.coweb/design/**`, approved asset paths
- Frontend: component/style paths
- Backend: API/server paths

The orchestrator must detect overlapping write scopes before running workers concurrently.

## Retry and escalation

A failed task should not loop forever with the same context/model.

Example policy:

1. attempt 1 - normal worker
2. attempt 2 - same role with failure evidence
3. attempt 3 - fresh worker / stronger fallback model
4. repeated failure - debugging or architecture specialist
5. unresolved blocker - surface to user with evidence

Retry limits should be configurable by role/task/quality preset.

## Build quality presets

### Fast
- fewer reviewers
- limited MoA
- deterministic tests + basic browser smoke test

### Thorough
- independent QA
- major milestone gates
- repair loops
- broader responsive/accessibility coverage

### Maximum Quality
- MoA on critical decisions
- specialized judges
- full functional/visual/accessibility/security gates
- stronger fallback/escalation policies

Stopping conditions are evidence-based, not time-based.

## Orchestrator responsibilities

The orchestrator should primarily manage work rather than write application code.

Core operations eventually include:

- create/decompose tasks
- assign specialists
- build dependencies
- inspect state
- request context packs
- enforce permissions
- manage write scopes
- request verification
- route failures
- spawn replacement workers
- trigger gates
- checkpoint passing work
- request user approval where required

## Non-goals

- A permanent swarm of dozens of chatty agents
- Agent-to-agent free-form conversation as the primary coordination mechanism
- One giant shared context
- Trusting agents to self-certify completion
- Hardcoding one model vendor to one role
- Allowing retries to continue indefinitely
