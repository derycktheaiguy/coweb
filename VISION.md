# CoWeb Vision

## One sentence

CoWeb is an open-source, AI-native web development workspace where a human and a configurable team of specialist AI workers plan, build, run, inspect, test, repair, ship, and maintain real websites without leaving the project environment.

## The problem

AI website builders often optimize for first-generation speed instead of verified completion. Long-running agents accumulate context, lose precision, invent files, leave placeholders, or declare work complete without proving the application works. Developers then spend longer repairing the generated project than they saved creating it.

CoWeb is designed around the opposite principle:

> Optimize for verified completion, not apparent speed.

A build that takes longer but passes its requirements, browser tests, visual checks, security gates, and deployment smoke tests is more valuable than a fast build followed by hours of cleanup.

## Product promise

A CoWeb project should support this complete lifecycle:

**Discover -> Knowledge -> Plan -> Design -> Build -> Run -> Inspect -> Test -> Repair -> Approve -> Git -> Deploy -> Maintain**

The user should be able to stay inside CoWeb while the real application is built and used.

## Core principles

### 1. The real runtime is the source of truth

Generated code is not considered complete because an agent says it is complete. CoWeb verifies actual files, actual runtime behavior, actual tests, and actual deployment state.

### 2. Persistent project, disposable workers

Project intelligence belongs to CoWeb, not to a worker's conversation history. Specialist workers should receive a task-specific context pack, perform the work, produce evidence and a structured handoff, then terminate. A new task should normally receive a fresh worker.

### 3. Context is disposable; memory is curated

No worker should routinely operate near the end of its context window. CoWeb should keep normal context utilization below a configurable safe ceiling, approximately 60-65% by default, compacting or replacing workers before context degradation becomes likely.

Durable facts, decisions, preferences, lessons, and project state are extracted into persistent memory and structured indexes instead of relying on old chat history.

### 4. Models are replaceable; roles are stable

Users choose the provider, model, reasoning level, instructions, skills, tools, MCP access, memory policy, context policy, retry behavior, and fallback for each specialist role.

CoWeb should not assume one model vendor is best at everything. Different models have different strengths and change over time.

### 5. Specialists work on atomic tasks

Large goals are decomposed into measurable tasks. A specialist receives one clear mission, bounded scope, relevant context, tools, and acceptance criteria.

### 6. Agents cannot declare themselves done

A task moves through implementation, verification, repair, and quality gates. Only CoWeb's quality system can transition a task to complete.

### 7. Evidence over claims

Completion evidence may include file existence, Git diffs, tests, browser runs, console/network results, screenshots, accessibility checks, security checks, and deployed smoke tests.

### 8. Mixture of Agents when it adds value

Important decisions may be reviewed by multiple specialists or judges. CoWeb should use multiple agents selectively for architecture, design, difficult debugging, security, and release decisions rather than multiplying agents for trivial work.

### 9. Mixture of Context

Different workers receive different slices of project knowledge. A copywriter does not need backend logs; a frontend worker does not need an entire price-sheet archive; a security reviewer does not need full brand history.

The Context Engine chooses the smallest sufficient mixture of files, memory, knowledge, decisions, requirements, and evidence for each task.

### 10. Easy defaults, deep control

A new user should be able to choose a recommended team and build strategy. An advanced developer should be able to tune nearly every part of the workflow.

## Primary users

### Independent builders and business owners

Users can discuss an idea, upload company knowledge, choose recommended services, review the plan, watch the real site come alive, point at elements to change them, approve the result, and deploy.

### Web developers and agencies

Each client/project keeps durable context so future maintenance does not begin from zero. Developers can maintain client profiles, decisions, design systems, secrets, content, deployments, and project memory while using their own preferred AI team configuration.

## Persistent project intelligence

A project may include:

- `COWEB.md` - how agents should work on the project
- `CLIENT.md` - durable client/business context
- `DESIGN.md` - visual language and design rules
- structured JSON indexes
- project, client, developer, and agent-experience memory
- knowledge sources and provenance
- decisions
- requirements and task state
- design tokens and motion rules
- integrations and secrets declarations
- evidence, tests, and deployment history

Private CoWeb control data must remain outside the publicly served application surface.

## Knowledge system

Users should be able to add company summaries, SOPs, PDFs, spreadsheets, price sheets, product/service information, images, brand assets, FAQs, testimonials, existing website content, and other references.

CoWeb retains original sources and creates structured, attributable knowledge. Material should be classified as publishable, internal reference, or restricted.

The Content and Search specialists should prefer verified project knowledge over invented facts.

## AI team

CoWeb ships with a small set of configurable role slots rather than a giant permanent swarm. Typical roles include:

1. Director / Planner
2. Architect
3. Designer
4. Copy / Content Specialist
5. Frontend Engineer
6. Backend / Integration Engineer
7. Search Specialist (SEO / AEO / GEO)
8. QA / Browser Specialist
9. Security Reviewer
10. Delivery Engineer

Not every project activates every role. Hyper-specialists such as Stripe, Supabase, PocketBase, motion, image, accessibility, or migration workers can be spawned for specific tasks.

Each role can select its own provider/model and execution backend.

## Agent profile

An agent profile should eventually configure:

- provider / connection
- execution backend
- model
- reasoning level
- temperature / provider-specific inference settings
- internal Markdown instructions
- Skills
- MCP/tool grants
- permissions
- memory sources
- context recipe and context ceiling
- session strategy
- verification policy
- retry limit
- fallback model or specialist
- cost limits

The profile persists. Individual worker sessions normally do not.

## Quality councils and judges

Important phase transitions should use specialized gates. Examples:

- Architecture: frontend, backend, security, UX review
- Design: UX, visual, brand review
- Content: brand and search review
- Frontend: browser, visual, accessibility review
- Backend: integration, API, security review
- Release: requirements, QA, security, production readiness

Judges return structured blocking issues and recommendations. A failed gate routes work back to the responsible specialist, followed by verification again.

## Context health

Default policy:

- 0-50%: healthy
- 50-60%: monitor
- 60-65%: compact / prepare handoff
- above safe ceiling: retire or replace worker rather than continuing normally

Exact values remain configurable per model/profile.

Compaction must be structured, not a generic chat summary. Preserve task state, decisions, changed files, failures, evidence, acceptance criteria, and next action. Remove superseded discussion and resolved debugging noise.

## Services and integrations

Planning should treat external services as project capabilities. CoWeb should support adapter-driven choices such as:

- Stripe
- Supabase
- PocketBase
- Firebase
- email providers
- storage providers
- analytics
- maps
- CMS/content systems
- custom APIs

The planner recommends compatible services based on project needs. Integrations declare required secrets, runtime capabilities, tests, permissions, and deployment behavior.

## Secrets

Secrets are first-class project configuration. Agents should normally know that a secret exists without receiving its value. CoWeb supplies secrets to approved runtime/integration/deployment operations only when required.

Real secret values must not be committed to Git.

## Deployment

Deployment providers should be adapters. Potential providers include:

- Vercel
- Netlify
- GitHub Pages
- Firebase Hosting
- Hostinger
- Cloudflare and future community providers

CoWeb should filter recommendations according to the project's actual runtime requirements.

The target delivery path is:

**production build -> tests -> Git checkpoint -> approval -> GitHub push -> preview deploy -> smoke test -> production -> production smoke test**

## Visual editing and motion

Users should be able to adjust the running site through conversation, direct selection, property controls, and eventually drag/reorder/resize gestures. Temporary preview manipulation must be translated back into real source code so source remains authoritative.

Motion should support design-level controls, accessibility such as `prefers-reduced-motion`, and provider/library adapters where appropriate.

## Content and maintenance

After deployment, CoWeb remains useful. Users should be able to add and manage:

- articles and blogs
- galleries and images
- testimonials
- services and products
- pricing
- team members
- FAQs
- promotions
- SEO content
- brand assets

Content should be structured rather than unnecessarily hard-coded into large components.

## Image and creative tooling

CoWeb should provide an integrated creative workspace for generating and editing web assets, with provider adapters for local and cloud image engines. Reference-image workflows should support subject, scene, style, brand assets, variations, cropping, background removal, upscaling, and project media organization.

## Open-source strategy

CoWeb Core should remain genuinely useful as an open-source project. Extensibility should be designed so contributors can add capabilities without destabilizing the core.

Extension areas include:

- integrations
- deployment providers
- memory providers
- image providers
- model/back-end providers
- runtime providers
- QA providers
- Skills
- MCP servers
- content providers
- design providers
- workflow/team presets

Complexity should move outward behind stable contracts rather than accumulating in central application files.

## Definition of success

The most important demonstration of CoWeb is not that AI can generate a page.

It is this:

> A user describes a real project, supplies business knowledge, approves a plan, watches specialists build the real application, sees CoWeb test and repair it until gates pass, directly adjusts the rendered site, then ships it through Git and deployment without leaving the workspace.

The user should be able to say:

> I never had to leave CoWeb.
