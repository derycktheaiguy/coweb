# CoWeb Context and Memory Architecture

## Goal

Prevent context rot by keeping worker sessions small, fresh, task-specific, and disposable while preserving durable project intelligence outside model conversations.

## Core rule

> Context is disposable. Memory is curated. Filesystem state is authoritative.

The project must remain understandable even if every model session disappears.

## Context sources

CoWeb may draw from:

- current task and acceptance criteria
- actual source files
- project JSON indexes
- `COWEB.md`
- `CLIENT.md`
- `DESIGN.md`
- client/business knowledge
- developer preferences
- project decisions
- agent experience
- relevant test failures/evidence
- integrations/runtime/deployment state

Not every worker receives every source.

## Context recipes

Each AgentProfile references a `ContextPolicy` that defines:

- always included sources
- retrievable sources
- excluded sources
- maximum context percentage
- output/tool reserve
- chunking strategy
- compaction policy
- handoff policy

Example frontend recipe:

```json
{
  "id": "frontend-default",
  "maxContextPercent": 62,
  "always": [
    "task",
    "acceptanceCriteria",
    "COWEB.md"
  ],
  "retrieve": [
    "relevantSource",
    "designSystem",
    "projectDecisions",
    "qaFailures",
    "projectMemory"
  ],
  "exclude": [
    "unrelatedChats",
    "fullKnowledgeLibrary",
    "deploymentHistory"
  ]
}
```

## Mixture of Context

Context is role- and task-specific.

### Frontend

Typically needs:

- task
- relevant components/styles
- design system/tokens
- responsive requirements
- related decisions
- current runtime/QA failures

### Copy / Content

Typically needs:

- client profile
- brand voice
- verified company facts
- audience
- page goal
- existing related content
- search brief

### Backend

Typically needs:

- architecture
- API contracts
- schema/data model
- relevant source
- integration declarations
- secrets names (not values)
- security requirements

### Security

Typically needs:

- trust boundaries
- auth
- API routes
- database policies
- dependency inventory
- runtime configuration
- secrets declarations
- relevant code/diffs

### QA

Typically needs:

- acceptance criteria
- implementation summary
- routes/flows
- expected behavior
- test data
- failure history relevant to the task

## Context budget

The Context Engine should know the model/provider's usable window and reserve space for output and tool results.

Suggested normal defaults:

- under 50%: healthy
- 50-60%: monitor
- 60-65%: compact / prepare continuation
- above safe ceiling: replace worker rather than continuing normal work

These values are configurable and must account for models with different context/tool behavior.

## Progressive disclosure

Do not inject full sources when summaries are sufficient.

Use levels such as:

- L0: identifier / tiny abstract
- L1: useful structured summary
- L2: full source or relevant semantic unit

Workers may request deeper material when needed.

## Smart chunking

Chunk according to source semantics rather than arbitrary token ranges.

### Source code

Prefer:

- module
- class
- function
- component
- route
- schema
- test suite
- configuration section
- CSS logical group

### Business documents

Prefer:

- sections/headings
- policies
- procedures
- services/products
- pricing tables
- entities
- FAQs
- claims

### Spreadsheets

Preserve:

- sheet names
- column schema
- row groups
- ranges
- inferred entities
- source cell/range provenance when practical

### Design references

Preserve:

- tokens
- typography
- spacing
- component rules
- motion rules
- brand constraints

## Context Librarian

A small local/embedded model may optionally maintain semantic summaries and indexes. It should assist deterministic indexing, not replace it.

Potential responsibilities:

- file/module summaries
- component summaries
- document summaries
- entity extraction
- decision summaries
- task-history summaries
- memory candidate extraction
- semantic retrieval ranking

The deterministic project state remains authoritative.

## Persistent memory scopes

### Developer memory

Preferences that may apply across projects.

Examples:

- preferred stacks
- styling tendencies
- disliked patterns
- preferred testing standards

### Client memory

Durable knowledge and preferences for one client across projects.

### Project memory

Architecture, project-specific rules, accepted decisions, known constraints, and recurring project facts.

### Agent experience

Reusable lessons from verified task outcomes, including successful patterns and repeated failure modes.

### Task state

Temporary operational state. Do not promote every task detail into durable memory.

## Memory approval and control

Users should be able to decide whether learned preferences are remembered:

- session only
- this project
- this client
- all future projects
- do not remember

Memory should be visible, editable, forgettable, and scope-changeable.

## Memory curation

Do not save everything.

After a task, extract only durable candidates such as:

- new user preference
- new project fact
- architectural decision
- verified integration behavior
- recurring failure pattern
- proven implementation lesson

Discard transient debugging chatter and superseded hypotheses.

## JSON indexes

CoWeb should keep deterministic project indexes such as:

```text
.coweb/
  index/
    project.json
    files.json
    routes.json
    components.json
    architecture.json
    integrations.json
    dependencies.json
    content.json
    assets.json
    knowledge.json
    decisions.json
    memories.json
```

The exact persistent location may remain outside the served project tree according to CoWeb's security architecture.

These indexes support context routing even when no vector database or external memory provider is configured.

## Memory providers

Memory backends should be pluggable.

Possible providers:

- built-in CoWeb local memory
- TencentDB Agent Memory adapter
- OpenViking adapter where license/deployment boundaries are appropriate
- future community providers

CoWeb should not require an external memory engine to function.

## Knowledge ingestion

Pipeline:

```text
upload
  -> classify
  -> extract
  -> normalize
  -> index
  -> summarize
  -> optional semantic memory
```

Supported source categories should eventually include:

- PDF
- DOCX
- XLSX/CSV
- Markdown/TXT
- images
- websites
- brand assets

Prefer native parsing when available. Use OCR for scanned material and vision models where layout/image understanding is required.

## Provenance

Facts created from uploaded knowledge should preserve source attribution whenever practical.

Example:

```json
{
  "fact": "Emergency roof repair is available 24/7",
  "source": "knowledge/company-services.pdf",
  "location": "page 3",
  "confidence": 0.98,
  "publishable": true,
  "verifiedByUser": true
}
```

Summarization must not erase provenance.

For factual business copy, agents should prefer verified project knowledge and flag unsupported claims instead of inventing them.

## Working compaction

If the current task continues but context grows:

Preserve:

- task/acceptance criteria
- current implementation state
- relevant decisions
- current failures
- relevant code references
- next action

Compress or discard:

- resolved tool logs
- old failed hypotheses
- superseded code excerpts
- conversational filler

## Handoff compaction

When a task or phase transitions, create a recipient-specific packet rather than a universal summary.

Example backend -> frontend handoff:

- API endpoint
- request/response schema
- error states
- auth expectations

Example backend -> security handoff:

- boundaries
- validation
- secrets
- data access
- dependencies
- permissions

## Filesystem and runtime truth

Model statements are not proof.

CoWeb should verify:

- claimed files exist
- claimed changes are present
- expected symbols/routes exist
- runtime boots
- tests execute
- browser behavior matches requirements
- Git diff matches task scope

This protects against hallucinated or incomplete artifacts.

## Future learning

CoWeb may record anonymized/local performance data per user/project such as:

- role
- model
- task type
- first-pass success
- repair count
- QA defects
- cost/tokens
- user corrections

This data can improve local routing and context recipes without retraining base models.
