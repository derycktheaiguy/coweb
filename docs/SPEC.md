# CoWeb

**Build the web with AI. Together.**

> *The harness is the product. The engine is yours.*

---

## Table of Contents

1. [Origin Story](#origin-story)
2. [The Problem](#the-problem)
3. [What CoWeb Is](#what-coweb-is)
4. [The Harness Philosophy](#the-harness-philosophy)
5. [Target Markets](#target-markets)
6. [Business Model](#business-model)
7. [Distribution Strategy](#distribution-strategy)
8. [Core Features](#core-features)
9. [Three-Panel UI](#three-panel-ui)
10. [Six-Layer Model Architecture](#six-layer-model-architecture)
11. [Configuration System](#configuration-system)
12. [BYOK and Open Endpoints](#byok-and-open-endpoints)
13. [Runtime Layer](#runtime-layer)
14. [Asset Pipeline](#asset-pipeline)
15. [Content Intelligence Layer](#content-intelligence-layer)
16. [Use Cases](#use-cases)
17. [The Local First Story](#the-local-first-story)
18. [V0.2 Build Specification](#v02-build-specification)
19. [Roadmap](#roadmap)
20. [Why This Trends](#why-this-trends)
21. [Architecture Diagram](#architecture-diagram)
22. [License and Credits](#license-and-credits)

---

## Origin Story

CoWeb started with a broken Vercel deploy and an open source model running naked in an Ollama CLI.

The test was simple. Take the output from a 1B parameter local model, render it exactly as the model intended, and evaluate the quality. The model produced a six-feature web concept called Quantum Interface. Three.js particle fields. A live visitor dashboard. A generative art canvas. Voice navigation. A code sandbox. Real technology choices. Genuine architectural reasoning.

The problem was nothing rendered correctly. Every tool available either sandboxed the output, stripped the CSS, constrained the JavaScript, or forced a design system over the top of what the model actually built. The evaluation was impossible because no tool existed that would simply run the output exactly as specified.

That gap is CoWeb.

The deeper problem surfaced next. The model that produced Quantum Interface was running with no system prompt, no tool loop, no validation layer, no iterative pass. It was an engine with no vehicle. The incomplete JSX, the dead imports, the fake run button were not evidence of the model's ceiling. They were evidence that nobody gave it the right harness.

CoWeb is that harness. And the render pane is the honest mirror that shows you truth instead of intent.

---

## The Problem

Every AI web builder on the market today shares the same fundamental flaw.

They sandbox the output. They constrain the model. They lock you to their infrastructure. They charge for access to the best models. They ask you to describe a design in text and then guess at what you meant. When the render does not match the vision they make you start over instead of letting you point at what is wrong and fix it in conversation.

The deeper problem is what happens before any of that. When an AI model produces code in a CLI or a chat window there is no harness around it. No system telling it the output has to actually execute. No validation loop catching dead imports and placeholder functions. No iterative pass where it tests its own output and fixes what broke. You get the model's first draft with no quality gate and no fast path to fix it.

For small business owners and founders the problem is even more fundamental. They have knowledge about their business that has never become web presence. Their services, their differentiators, their customer questions, their pricing, their story. All of it sitting in their head or in a Google Doc or in a folder of PDFs. No website that works for them. No budget for an agency. No ability to maintain what an AI tool already built them six months ago.

CoWeb fixes all of this in one product.

---

## What CoWeb Is

CoWeb is an AI-native web building runtime.

Not a code editor. Not a deploy tool. Not another AI chat interface that generates code you have to copy somewhere else. An execution environment where you describe, generate, render, and tweak websites in real time using any AI model you choose, running anywhere you want, at any price point from zero to frontier.

The render pane shows the real application running beside the conversation. No design system rewrites the project's styles, and no static-only preview pretends that server code executed. Black backgrounds render black. Neon glows glow. Three.js fills the viewport. Static sites, PHP, Node.js, and Node-based frameworks run in restricted Docker environments, with broader runtime profiles planned.

The conversation and the render are one continuous loop. You describe a change. The agent streams code updates as diffs. The render hot-reloads. You see the result before the agent finishes the sentence. You say change that. The agent already knows which that because you clicked it.

---

## The Harness Philosophy

A Cummins diesel sitting on a concrete floor does not move freight. That same engine inside a Peterbilt with the right transmission, drivetrain, and a driver who knows the route moves everything. Nobody blames the engine for sitting still.

The harness is the product.

CoWeb wraps any model you point it at with a structured build system, a validation loop, and a live render that shows you truth instead of intent. The same 1B parameter model that produces incomplete JSX in a bare CLI produces a deployable web experience inside CoWeb because the system prompt tells it to ship working code, the validation loop catches what breaks, the render shows it exactly what needs fixing, and the iterative pass runs until the output executes.

If the output does not render it is not done. That is the CoWeb product philosophy in one sentence.

This insight applies to every model at every scale. The MiniCPM5-1B running locally on a $80 ThinkPad improves dramatically inside CoWeb. Claude Opus improves inside CoWeb. The gap between what a model can do and what it actually delivers in a raw CLI session is not a model problem. It is a harness problem.

CoWeb is the harness the AI building space has been missing.

---

## Target Markets

### Primary Revenue Market: Small Business Owners and Founders

A roofing contractor in Norman Oklahoma who knows he needs a better website but cannot afford an agency. A restaurant owner who needs a menu page and a reservation flow but does not know what a CSS file is. A therapist who needs an intake form, an about page, and a blog that ranks for local search terms. A founder whose landing page is six months old and broken but has no developer to fix it. A consultant who needs their service pages to show up when AI search engines answer questions in their industry.

Every single one of these people has the same core problem. They have knowledge about their business that nobody has translated into web presence. CoWeb's content intelligence layer is built specifically for that moment. They upload what they know. CoWeb builds what they need. The AI is not guessing. It is working from their actual information.

This market does not need GitHub stars to find the product. They need a simple interface, clear results, and a price point that makes sense. CoWeb delivers all three.

**Pain points this market pays to solve:**
- Cannot maintain or update their existing website
- Need SEO content but cannot afford a copywriter
- Have business data in spreadsheets that should be on their website
- Need FAQ and blog content consistent with their brand
- Cannot afford agency rates for basic web updates
- Built something with an AI tool that they now cannot modify

### Technical Community: Developers and Open Source

Developers find CoWeb through GitHub. They star it because the emulator concept solves a real problem they hit every day. They fork it because the open endpoint architecture means they can point it at anything they are running. They contribute because the plugin architecture invites extension.

This community builds the credibility that makes small business owners trust the product. 10K stars on GitHub is a signal that says this is real, this works, people who know technology chose this.

**Pain points this market solves for free and contributes back:**
- Model evaluation on real deliverables instead of synthetic benchmarks
- Open source alternative to locked vendor tools
- Local first AI building with their existing Ollama setup
- Configuration portability across projects and teams
- Runtime support for the frameworks they actually use

### The Vibe Coder Market

Sits between both groups. Built something with AI, proud of it, cannot update it without breaking everything. Needs an interface that meets them where they are without requiring them to understand the code.

CoWeb's update mode loads their existing site as the starting point and lets them tweak it in conversation. No starting over. No losing what works. This audience is massive and growing every month as more non-technical people ship AI-built sites they cannot maintain.

---

## Business Model

**Free tier:** Full CoWeb functionality. Bring your own keys. Unlimited projects. Community support. This is what earns the GitHub stars and builds the user base.

**Pro tier:** Hosted key management so users do not have to get their own API keys. Preset model configurations maintained and optimized by the CoWeb team. Priority support. Usage-based billing that is transparent and predictable. Target price point matches what a small business owner would pay for one hour of agency time per month.

**Agency tier:** White label options. Client workspace management. Team collaboration. Custom knowledge base per client. Bulk project management. Priced per seat for agencies running CoWeb as their primary web building workflow.

**CoWeb Machines:** The ThinkPad T440 preloaded with CoWeb, Ollama, and MiniCPM5-1B-V2. Zero recurring cost. Works offline. Ships ready to build. This is the hardware product that anchors the local-first story and creates a physical entry point for people who do not want cloud dependency.

---

## Distribution Strategy

**GitHub for technical credibility.** The README GIF is the entire pitch. A $80 ThinkPad running CoWeb with MiniCPM5-1B building a production web experience with zero API cost. That GIF travels through every local AI community, every open source developer forum, every AI tools discussion on the internet. One GIF, no explanation needed.

**Deryck The AI Guy for the small business audience.** 1,400 Facebook followers approved for monetization. A voice that speaks construction, trades, and blue collar business. The content angle is the harness philosophy translated into plain language. You do not need the biggest model. You need the right setup. That message lands with exactly the audience that pays for CoWeb Pro.

**The MiniCPM5 timing window.** MarkTechPost covered the model three days ago. X community is buzzing about it this week. CoWeb drops into that moment as the missing piece. The model got press. CoWeb is the product that shows what the model can actually do with the right environment around it.

**Community preset library.** Developers submit their optimized six-layer configurations as JSON pull requests. The community curates the best setups for every use case. CoWeb becomes the source of truth for how to configure AI models for web building specifically. This scales the product's value without scaling the team.

**Show HN and Product Hunt.** The local-first demo is the Show HN story. A 657MB model, an $80 laptop, a 10-second demo GIF, zero cloud cost. That hits the front page. Product Hunt launch follows with the full feature set including image generation and content intelligence.

---

## Core Features

### Real-Time Collaborative Tweaking
Describe a change in the chat pane. The agent streams code updates as diffs. The render hot-reloads on every meaningful chunk. The conversation and the render are one continuous loop. No copy-paste cycle. No deploy step. No page refresh.

### Click-to-Edit Context Injection
Click any element in the live render. That element's CSS selector, computed styles, and DOM position inject automatically into the agent's context. You do not describe what you are pointing at. You just say change that and the agent knows exactly which element you mean.

### Vision Model URL-to-Design
Paste any URL. CoWeb screenshots the page and sends it to the vision model. Back comes a structured design specification with exact color values, font weights, spacing rhythm, border radius values, component patterns, and animation hints. The build brief becomes precise instead of approximate. First-render accuracy improves dramatically because the agent works from ground truth instead of a text description of a vibe.

### Asset Pipeline
Drag-drop image upload converts to base64 instantly and places the asset in the sidebar. AI image generation via chat: describe what you need, it generates, drops into the sidebar as base64, ready to embed anywhere in the render. AI video generation for looping backgrounds, hero sections, and product demos. All media managed in one sidebar without leaving the app.

### Company Knowledge and Content Intelligence
Upload documents, PDFs, spreadsheets, blogs, brand guidelines, competitor research, and product information. CoWeb indexes this as the context layer that feeds every content generation task. Every headline, paragraph, and call to action is grounded in what is actually true about the business instead of generic AI filler.

### SEO, GEO, and AEO Content Generation
Generate search-optimized page copy from company knowledge. Structure content for AI search engines including Perplexity, ChatGPT search, and Google AI Overviews. Create FAQ pages formatted around the questions people actually ask in search and voice. All grounded in uploaded company knowledge.

### Blog and Long-Form Content
Generate full blog articles consistent with the brand voice established in uploaded documents. Topic clusters, pillar pages, and supporting content generated as a coherent strategy from real company information.

### Spreadsheet to Charts and Graphs
Upload a spreadsheet. Tell the agent what to visualize. CoWeb generates interactive charts, graphs, tables, and dashboards rendered live in the page using the actual data. Sales figures become line charts. Product comparisons become bar charts. Survey results become infographics. All embedded directly in the built web page.

### Vibe Coder Update Mode
Paste existing website code or provide the live URL. CoWeb loads the current design as the starting point. Chat to update a section, fix a broken layout, add a feature, improve SEO, or rebuild a page without touching the rest. No starting over. No losing what works.

### Model Evaluation Mode
Load the same prompt into two render panes side by side. Assign different models to each. Watch both builds happen simultaneously. Compare quality, speed, and cost. Export the winner. Evaluate model output on real deliverables instead of synthetic tests.

### Export and Deploy
Export the complete project as a downloadable zip at any point. One-click deploy to Vercel and Netlify from the render pane planned for V1.0.

---

## Three-Panel UI

### Left Panel: Conversation and Configuration
The chat interface where you direct the build. Model selector showing active configuration per layer. Context display showing which documents are loaded into the knowledge base. Asset sidebar thumbnail strip. Configuration panel for keys and model routing. Collapsible to maximize render space.

### Center Panel: Live Render
The emulator view. Full viewport. Zero restrictions. Runs at the resolution you set. Ctrl-click or click-to-inject any element into agent context. Refresh, screenshot, and fullscreen controls in the toolbar. Viewport toggle between desktop, tablet, and mobile widths. Side-by-side mode for model comparison.

### Right Panel: Code View
The raw output. Edit directly or let the agent own it entirely. Syntax highlighted. Diff view shows exactly what changed on each agent response. File tree for multi-file projects. Export project as zip. Copy individual files to clipboard.

---

## Six-Layer Model Architecture

CoWeb routes each task to the right model tier automatically based on task scope, complexity, and token count. You configure the tiers. CoWeb handles the routing.

### Layer 1: Director
**Role:** Reads the full brief including vision model design spec. Produces the build plan. Assigns tasks to execution layers. Reviews first renders. Directs revisions. Coordinates the entire build from a high level.
**Fires:** Four to six times per project maximum. Never writes a CSS rule directly.
**Recommended models:** Claude Opus, Kimi K2, GLM-4.5, Gemini 2.5 Pro, Fable fine-tuned models.
**Cost rationale:** Low call volume, highest quality requirement. The superintendent who reads the plans, coordinates the trades, and signs off on the inspection. You spend pennies here because it fires rarely and the quality of its planning determines everything downstream.
**Target spend:** Under $0.10 per full project build.

### Layer 2: Vision
**Role:** URL screenshot analysis. Design spec extraction from reference images. Image understanding for reference-based builds. Visual QA on rendered output against original reference.
**Fires:** Once at project start. Again on each new reference URL or uploaded image.
**Recommended models:** Gemini Flash 2.0, GPT-4o Vision, Claude Sonnet Vision.
**Cost rationale:** Single call per reference. Enormous leverage on output quality. Working from visual ground truth instead of text descriptions eliminates the largest source of first-render errors.

### Layer 3: Reasoning and Code
**Role:** Full component generation. Complex logic. Multi-file architecture. Any task requiring sustained code reasoning across more than 200 tokens of output. The primary build engine.
**Fires:** Every substantial generation task during the build.
**Recommended models:** DeepSeek R1, Claude Sonnet, Gemini 2.5 Pro, DeepSeek V3.
**Cost rationale:** Mid-tier cost, mid-tier call volume. This is where the actual code gets written.

### Layer 4: Nano and Execution
**Role:** Every targeted edit. Move that button. Change that color. Increase the font. Fix that spacing. Adjust that padding. Any change the agent classifies as bounded and specific.
**Fires:** Every chat turn that is not a full rebuild. Highest call frequency by far.
**Recommended models:** Claude Haiku, Gemini Flash, DeepSeek V3 fast, GPT-4o Mini.
**Routing logic:** CoWeb classifies intent by token count, scope keywords, and change surface area. Short targeted edits route to nano automatically. User can override routing on any turn. Under one second per response.
**Cost rationale:** Lowest cost per call. Highest call volume. The trades who execute precisely what the superintendent decided.

### Layer 5: Image Generation
**Tier 1, Free Default:** Pollinations.ai. Zero key required. Works immediately for all users. No account needed.
**Tier 2, Pro:** FLUX Dev, FLUX Pro, Seedream, Reve via inference.sh key. Higher quality, consistent style, more control.
**Flow:** User describes image in chat. Director triggers image layer when build needs visual assets. Asset generates, drops to sidebar as base64, ready to embed anywhere in the render. Director can trigger automatically when it detects the build needs a hero image or background.

### Layer 6: Video Generation
**Key required:** inference.sh.
**Models:** Wan 2.5 for fast text-to-video. Seedance for quality output. Veo 3.1 where available.
**Flow:** Same as image. Describe in chat, generate, sidebar, embed. Looping background video, hero animations, product demos all rendered live in the page.
**Auto-trigger:** Director calls video layer when build spec includes animated sections or video backgrounds.

---

## Configuration System

### Easy Mode

Two decisions. Done in under 60 seconds. Designed for anyone including non-technical users.

**LLM Configuration — three options on a single toggle:**

**OpenRouter (Recommended)**
Paste one key. All six LLM layers fill with sensible defaults automatically. Best model coverage. Best selection. Single key manages everything.

**Local**
Auto-detects Ollama on localhost:11434. Zero key required. Maps MiniCPM5-1B-Claude-Opus-Fable5-V2-Thinking as the default model for reasoning and nano layers. Full CoWeb functionality at zero API cost. Works offline.

**Custom**
Reveals three fields. Base URL, API key, model string. Points CoWeb at any OpenAI-compatible endpoint. One configuration covers any provider past, present, or future.

**Media Configuration — one toggle:**

**Free**
Pollinations.ai for images. Zero key. Zero account. Works immediately.

**Pro**
Reveals inference.sh key field. Unlocks FLUX Pro, Wan 2.5, Seedance, the full generation stack.

---

### Advanced Mode

Full per-layer control. Six configuration panels, one per model layer. Each panel has an identical shape for consistency.

**Panel fields:**
```
Provider         Dropdown — pre-fills base URL for known providers
Base URL         Editable — overrides dropdown pre-fill
API Key          Masked input — stored in localStorage only
Model            Dynamic dropdown fetched from provider OR typed manually
Fallback Model   Fires when primary fails or times out
Temperature      Slider with numeric input
Max Tokens       Numeric input
Inherit Easy     Checkbox — pulls settings from global easy mode config
Test Connection  Button — fires minimal ping to verify credentials and model availability
```

**Provider dropdown behavior:**
Selecting a known provider pre-fills the base URL as a convenience. Selecting Custom keeps the URL field blank for any endpoint the list does not include. New providers never require a CoWeb update. Custom covers them permanently. The list is a convenience, not a constraint.

**Known provider pre-fills (non-exhaustive and community-maintained):**
```
OpenRouter          https://openrouter.ai/api/v1
Anthropic Direct    https://api.anthropic.com/v1
Google AI           https://generativelanguage.googleapis.com/v1beta
Groq                https://api.groq.com/openai/v1
Together AI         https://api.together.xyz/v1
Fireworks AI        https://api.fireworks.ai/inference/v1
Mistral             https://api.mistral.ai/v1
DeepSeek Direct     https://api.deepseek.com/v1
xAI Grok            https://api.x.ai/v1
Perplexity          https://api.perplexity.ai
Ollama Local        http://localhost:11434/v1
LM Studio Local     http://localhost:1234/v1
llama.cpp Server    http://localhost:8080/v1
Custom              [blank — user types endpoint]
```

**Dynamic model selection:**
When base URL and key are set, CoWeb calls that provider's `/models` endpoint and populates the selector with what is actually available right now. OpenRouter returns its full current catalog. Ollama returns locally installed models. If no models endpoint is exposed, the field stays as a text input. No CoWeb update required when new models launch anywhere. The app is self-updating by design.

**Granular override pattern:**
Set OpenRouter globally in easy mode. Switch to advanced mode and override only the director layer with a direct Anthropic key for maximum quality on architectural decisions. Everything else stays on OpenRouter. Granular without being complicated.

---

### Four One-Click Presets

Configure all six layers simultaneously with a single click.

**All Free**
Every LLM layer routes to Ollama with MiniCPM5-1B-V2 as default. Images via Pollinations. No keys required. No internet required after initial model download. Full functionality. This is the T440 demo configuration and the recommended starting point for new users.

**Budget**
OpenRouter key. Gemini Flash and DeepSeek V3 for nano and reasoning. Gemini Flash Vision for vision layer. GLM-4.5 or Kimi K2 for director. Pollinations for images. Minimal spend per project. Recommended for high-volume users who need quality at scale.

**Balanced**
OpenRouter key for all LLM layers. Claude Sonnet for reasoning. Claude Haiku for nano. Gemini Flash for vision. Claude Opus or Kimi K2 for director. inference.sh for FLUX Pro images. Wan 2.5 for video. Best quality-to-cost ratio for most projects.

**Max Quality**
Direct Anthropic key for director and reasoning. Gemini Pro for vision. Claude Haiku via OpenRouter for nano. inference.sh FLUX Pro for images. Seedance for video. Full frontier configuration. Best possible output at any cost point. Recommended for agency client work and high-value projects.

---

### Import and Export Config as JSON

One button exports the complete six-layer configuration as a portable JSON file. Import accepts a JSON file or paste and restores all six layers in one click. Share configurations with teammates. Post to Discord. Submit to the CoWeb community preset library as a pull request. The community builds and maintains the preset library without requiring a CoWeb team update cycle.

---

### Settings Persistence

Configuration saves to localStorage with no account required. Optional export to a local JSON file for backup and portability. No cloud sync unless the user explicitly enables it. No vendor lock on configuration. The user owns their setup completely.

---

## BYOK and Open Endpoints

CoWeb never hardcodes a provider. Every LLM layer speaks the OpenAI-compatible API format. That means three fields connects CoWeb to anything that exists now or will exist in the future.

```
Base URL    /chat/completions endpoint for the provider
API Key     Bearer token
Model       Model identifier string exactly as the provider expects it
```

This is the universal connector. OpenAI, Anthropic via LiteLLM proxy, Google via proxy, Groq, Together, Fireworks, DeepSeek direct, xAI, Perplexity, OpenRouter aggregating all of them, Ollama locally, LM Studio locally, llama.cpp server, any self-hosted proxy, any provider that launches in the future. CoWeb works with all of it without a code change.

For image and video generation, inference.sh is the recommended default because it covers the widest model selection from a single key. Advanced mode also accepts Replicate, fal.ai, Stability AI direct, a local ComfyUI instance on any port, a local A1111 server. Same open three-field schema.

**The core philosophy:**
Providers change. Models improve. Cost structures shift. Infrastructure evolves. CoWeb should never be the reason a developer cannot use the model they want or the infrastructure they prefer. The configuration system is designed to outlast any specific provider, any specific model, and any specific pricing environment. Times change. CoWeb adapts automatically.

---

## Runtime Layer

CoWeb detects the output type the agent produces and boots the appropriate runtime automatically. User can override detection if needed.

| Output Type | Runtime | Boot Time | Notes |
|---|---|---|---|
| HTML, CSS, Vanilla JS | Restricted BusyBox container | Fast | Real HTTP server, multi-file project |
| CDN-loaded browser libraries | Static or Node container | Fast | Normal browser loading rules apply |
| React, Vue, Svelte, Vite | Restricted Node container | Seconds | Uses project dev/start script |
| Next.js and Node SSR | Restricted Node container | Seconds | Server runs on the detected/configured port |
| PHP | Restricted PHP container | Fast | Real PHP development server |
| Node.js backend | Restricted Node container | Seconds | Full server process with logs and WebSockets |
| Python, Flask | Planned runtime profile | TBD | Not implemented in v0.2 |
| Custom Dockerfile | Planned explicit opt-in | TBD | Requires a stronger permission and review model |

Every generated application is treated as untrusted. Project containers use read-only source mounts and root filesystems, dropped capabilities, `no-new-privileges`, resource limits, internal networking by default, and no Docker socket. A restricted Nginx sidecar publishes only an ephemeral localhost port for the instrumented preview.

---

## Asset Pipeline

### Image Upload
Drag-drop any image onto the render pane or asset sidebar. Converts to base64 immediately. Appears in the sidebar as a thumbnail. Reference it in chat by name or click to embed anywhere in the render. Supports PNG, JPG, WebP, GIF, SVG.

### AI Image Generation
Type a description in chat. CoWeb routes to the active image generation layer. Image generates, converts to base64, drops to sidebar, appears in render where the agent places it. Director can trigger image generation automatically when it detects the build needs a visual asset. No switching apps. No downloading and re-uploading.

### AI Video Generation
Same flow as image. Describe in chat, generate via inference.sh, asset lands in sidebar as a video file blob. Embed as looping background video, hero animation, product demo, or any video element in the page. Auto-trigger available when director detects the build calls for video content.

### Logo and Brand Asset Upload
Upload a company logo once into the knowledge base. CoWeb makes it available across all projects for that account. Automatic format handling for SVG, PNG, and transparent backgrounds.

---

## Content Intelligence Layer

Upload company assets once. CoWeb indexes them as the context layer for every content generation task. The AI builds from what is true about the business instead of generating generic filler.

### Supported Input Formats
- PDF documents, contracts, service descriptions, product sheets
- Word documents and text files
- CSV files and spreadsheets (.xlsx, .xls, .csv, .ods)
- Blog posts and existing article archives
- Brand guidelines and style guides
- Competitor research documents
- FAQ collections and customer question lists
- Image assets, logos, and brand photography
- Email newsletters and marketing copy

### Knowledge Base Indexing
Documents are chunked, indexed, and stored as project context. When the agent builds any page, it queries the knowledge base first. Every output is grounded in the company's actual information. The more a user uploads, the more accurate and on-brand every generated page becomes.

### SEO Page Generation
Agent reads the knowledge base and generates search-optimized page copy targeting specific keywords. Title tags, meta descriptions, header structure, body copy, internal linking suggestions, and JSON-LD schema markup all generated from real company information. No keyword stuffing. No generic industry language. Every word grounded in what the business actually does and says.

### GEO Content (Generative Engine Optimization)
Structures content specifically for AI search engines including Perplexity, ChatGPT search, Claude.ai search, and Google AI Overviews. Formats information as direct answers, entity-rich paragraphs, and citation-ready content that AI engines surface as authoritative sources. The difference between a page AI engines ignore and a page they cite is structure. CoWeb builds the structure automatically.

### AEO Content (Answer Engine Optimization)
Generates FAQ pages and Q&A content structured around the questions people actually type and speak into search. Pulls from the knowledge base to ensure accuracy, then formats for featured snippet targeting and voice search compatibility. FAQ pages built this way rank for conversational queries and get pulled into AI answer boxes.

### Blog Content Generation
Generates full blog articles consistent with brand voice established in uploaded documents. Topic clusters and pillar pages generated as a coherent strategy. Supporting content fills the cluster. Every article grounded in company knowledge so nothing contradicts what the business actually does. Content calendar suggestions based on keyword gap analysis.

### Spreadsheet to Data Visualizations
Upload a CSV or spreadsheet. Tell the agent what to show. CoWeb generates interactive charts, graphs, tables, progress indicators, and full dashboards rendered live in the page using the actual data. Sales figures become line charts. Product comparisons become bar charts with tooltips. Survey results become infographics. Pricing tables pull from price sheet data. All embedded directly in the web page and hot-reloadable when the data changes.

---

## Use Cases

### Build From Scratch
Describe what you want. Paste a reference URL for vision model extraction. Upload brand assets. CoWeb's director layer plans the build, vision model extracts the design spec, reasoning layer writes the code, render goes live. Tweak from there in conversation until it is right.

### Small Business Website Build
Upload company documents, service descriptions, and logo. Tell CoWeb what pages you need. Agent generates the full site from real company information. Homepage, services pages, about page, contact page, FAQ, and blog all consistent with the brand voice and accurate to the business. SEO-optimized from the first render.

### Vibe Coder Website Update
Already have a website. Cannot update it without breaking everything. Paste the existing code or URL. CoWeb loads the current design as the starting point. Chat to update a section, fix a layout, add a feature, improve the SEO, or rebuild a page without touching the rest. No starting over. No losing what works.

### Agency Client Workflow
Load client brand guidelines and company documents into the project knowledge base. Generate SEO pages, blog content, FAQ sections, landing pages, and data visualizations all grounded in the client's actual information. Deliver first drafts faster. Revise in chat. Ship more projects without adding headcount.

### SEO and Content Campaign
Upload competitor research, target keyword lists, and company information. Generate a full content cluster including pillar page, supporting blog articles, FAQ page, and service pages all structured for both human readers and AI search engines. Everything consistent, everything accurate, everything built in one session.

### Model Benchmarking
Load the same prompt into two side-by-side render panes. Assign different models to each. Watch both builds happen simultaneously. Compare quality, speed, output accuracy, and cost. Export the winner. This is how you evaluate a model on a real deliverable instead of a benchmark leaderboard.

### Local AI Demo
No API keys. No internet after initial setup. A ThinkPad T440 running CoWeb with MiniCPM5-1B-V2 via Ollama. Full web building capability at zero recurring cost. Show anyone what small local models can actually do when the harness is right.

---

## The Local First Story

### The Model
**MiniCPM5-1B-Claude-Opus-Fable5-V2-Thinking-GGUF**
Creator: GnLOLot on Hugging Face
Base: openbmb/MiniCPM5-1B
Fine-tune: Fable 5 data for coding and instruction following
License: Apache-2.0

### The Specs
```
Parameters:     1.08B dense (LlamaForCausalLM architecture)
Context:        128K tokens (131,072)
Quantizations:  Q4_K_M ~657MB, Q8_0 ~1.1GB, F16 ~2.1GB
Recommended:    Q8_0 for best quality-to-size ratio
Capabilities:   Thinking mode, tool calling, coding, instruction following
```

### The Hardware
ThinkPad T440. Refurbished. $80.

### The Cost
Zero.

### Why This Matters

The benchmark crowd dismisses 1B models before the prompt finishes loading. They are calibrated on parameter count as a proxy for intelligence because they have never seen a well-trained dense thinking model wrapped in the right harness produce real results.

MiniCPM5-1B-V2 has native thinking mode. Chain-of-thought reasoning before committing to output. Native tool calling in XML format. 128K context window. Fine-tuned on Claude quality output via Fable 5 traces. Running inside CoWeb's harness with a proper system prompt, a validation loop, and a live render giving it real feedback, this model builds working web experiences.

The same model that produced incomplete JSX in a bare Ollama CLI session becomes a capable web builder inside CoWeb. Not because the model changed. Because the vehicle got built around it.

### The Ollama Command
```bash
ollama run hf.co/GnLOLot/MiniCPM5-1B-Claude-Opus-Fable5-V2-Thinking-GGUF:Q8_0
```

### The V2 Upgrade
V2 specifically strengthens tool calling and function calling behavior. Tool calling is the nervous system of CoWeb's build loop. The agent needs to write files, read them back, catch errors, and iterate. V2 is the version that belongs on the T440s.

---

## V0.2 Build Specification

### What Ships in V0.2

A dependency-light local Node control plane, a zero-build browser interface, durable multi-file projects, and restricted Docker runtimes for static, PHP, and Node applications.

### Features Included in V0.2

**Workspace**
- Three-panel chat, live application, and file/log/audit interface
- Durable projects under a user-controlled storage root
- Static, PHP, Node, and Node-framework runtime support
- Automatic runtime detection and manual override
- Light and dark themes
- Guided first-run tour and usage documentation

**Models and Agents**
- Ollama local model discovery
- OpenRouter API keys and OAuth PKCE
- Custom OpenAI-compatible endpoints
- Advanced per-layer model configuration
- Opt-in local Codex and Claude Code CLI bridge
- Per-turn role and model override

**Build Loop**
- Multi-file model output parsing and safe project writes
- Direct project editing by explicitly enabled local coding agents
- Live runtime reload
- Runtime logs and readiness checks
- Click-to-edit context
- Limited self-healing from runtime errors

**Customization**
- Built-in and custom stackable skills
- Skill import and export
- Signature Style extraction from screenshots
- Optional self-hosted Style Server
- Image upload and Pollinations generation

**Security**
- Localhost control plane
- Restricted project containers
- Internal Docker networking by default
- Fixed-function localhost gateway sidecar
- No Docker socket in generated runtimes
- Project metadata outside the served project tree

### Not Yet Included
- Local MCP server registry and permission UI
- Python and other additional runtime profiles
- Reviewed custom Dockerfile execution
- Git-backed history
- Full binary asset manager and project import
- Native desktop packaging
- Deployment adapters

---

## Roadmap

### V0.2: Integrated Local Workspace
Durable multi-file projects. Docker-backed static, PHP, Node, and framework runtimes. Live preview gateway and runtime bridge. Advanced per-layer model configuration. Skills. Signature Style. OpenRouter OAuth. Opt-in subscription-backed local agent CLIs.

### V0.3: Extensibility and Project Depth
Permissioned local MCP registry and bridge. Project import. Better binary asset handling. Git-backed history. More complete runtime and network settings. Side-by-side model comparison.

### V0.4: Additional Runtimes and Desktop Packaging
Python and selected additional runtime profiles. Explicit reviewed custom Dockerfile support. Native desktop packaging without changing the runtime protocol.

### V0.5: Full Media Pipeline
inference.sh integration for FLUX Pro image generation. Wan 2.5 and Seedance for video. Full asset sidebar with organization. Director auto-trigger for media generation. Video embedding in render.

### V0.6: Content Intelligence Layer
Document and spreadsheet upload. Knowledge base indexing. SEO page generation. GEO content formatting. AEO FAQ generation. Blog content creation. Spreadsheet to charts and graphs. Brand asset management.

### V0.7: Orchestration Layer Activation
Director model fully engaged with multi-layer task routing. Cost estimation per project before build starts. Smart model selection recommendations based on task complexity. Build plan visible to user before execution.

### V1.0: Community and Ecosystem
Community preset library with JSON pull request workflow. Public render gallery for sharing builds. One-click Vercel and Netlify deploy from render pane. CoWeb CLI for terminal-first developers. Plugin architecture for custom runtime and provider extensions. White label option for agencies.

---

## Why This Trends

### The Developer Angle
Every developer building with AI has hit the same wall. Model output that looks impressive in a chat window but cannot be rendered, runs only in a sandbox that strips the design, or requires a full project setup to evaluate. CoWeb is the answer. One sentence. Paste any AI output and see exactly what the model built.

### The Small Business Angle
Millions of people used an AI tool to build their first website and now cannot update it without breaking everything. Millions more have business knowledge that has never become web presence because they cannot afford an agency and AI tools are too technical. CoWeb serves both groups from one product.

### The Local AI Angle
A 657MB model. An $80 laptop. Zero API cost. A fully working web builder running completely offline. That demo does not exist anywhere else at this model size, on this hardware, at this price point. The local AI community shares that demo on its own.

### The Timing
The AI builder space is exploding but every product in it has the same sandbox problem. CoWeb launches into an active conversation with a solution nobody else built. The MiniCPM5 coverage is fresh. The community is primed. The README GIF is the whole pitch.

### The Origin Story
A construction veteran with 30 years of blue collar expertise and 4 years of deep AI implementation experience who built the tool he needed and could not find. That is not a developer building for developers. That is someone who understands what real people need from technology and built the harness around it.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                          USER INPUT                             │
│         Chat description, URL reference, file upload            │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    LAYER 1: DIRECTOR                            │
│    Reads full brief + vision spec. Plans the build.             │
│    Assigns tasks. Reviews renders. Directs revisions.           │
│    Claude Opus / Kimi K2 / GLM-4.5 / Gemini 2.5 Pro           │
│    Fires 4-6 times per project. Never writes a CSS rule.        │
└──────────┬──────────────┬──────────────┬────────────────────────┘
           │              │              │
           ▼              ▼              ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐
│  LAYER 2     │  │  LAYER 3     │  │  LAYER 4                 │
│  VISION      │  │  REASONING   │  │  NANO                    │
│              │  │  + CODE      │  │                          │
│  URL scan    │  │              │  │  Fast targeted edits     │
│  Design spec │  │  Full code   │  │  Under 1 second          │
│  extraction  │  │  generation  │  │  Highest call volume     │
│              │  │  Complex     │  │                          │
│  Gemini      │  │  logic       │  │  Claude Haiku            │
│  Flash Vision│  │  Multi-file  │  │  Gemini Flash            │
│  GPT-4o      │  │  architecture│  │  DeepSeek V3 fast        │
│  Vision      │  │              │  │  GPT-4o Mini             │
│              │  │  DeepSeek R1 │  │                          │
│              │  │  Claude      │  │                          │
│              │  │  Sonnet      │  │                          │
└──────┬───────┘  └──────┬───────┘  └──────────┬───────────────┘
       │                 │                      │
       └────────────────┬┘                      │
                        │                       │
                        ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                       CODE OUTPUT                               │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    VALIDATION LOOP                              │
│              Does it parse? Does it render?                     │
│          Did the agent verify its own output?                   │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     RUNTIME LAYER                               │
│    HTML/CSS/JS → restricted static Docker container            │
│    React/Vue/Svelte/Next → restricted Node container           │
│    PHP → restricted PHP container                              │
│    Preview → localhost-only Nginx gateway + bridge             │
│    Python and custom runtimes → planned explicit profiles      │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    LIVE RENDER PANE                             │
│       Real running application beside chat and files.          │
│         Black is black. Neon glows. Three.js runs.             │
│       Isolated runtime with instrumented visual feedback.      │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│              USER SEES TRUTH, NOT INTENT                        │
│         Click element → inject context → tweak in chat          │
│              Hot reload → render updates → repeat               │
└─────────────────────────────────────────────────────────────────┘

PARALLEL ASSET PIPELINE
┌───────────────────────────────────────────────────────┐
│  LAYER 5: IMAGE GENERATION                           │
│  Free: Pollinations.ai (no key)                      │
│  Pro: FLUX Dev/Pro, Seedream, Reve (inference.sh)    │
│  → Base64 → Asset Sidebar → Embed in render          │
└───────────────────────────────────────────────────────┘
┌───────────────────────────────────────────────────────┐
│  LAYER 6: VIDEO GENERATION                           │
│  Wan 2.5, Seedance, Veo 3.1 (inference.sh)           │
│  → Blob → Asset Sidebar → Embed in render            │
└───────────────────────────────────────────────────────┘

CONTENT INTELLIGENCE LAYER
┌───────────────────────────────────────────────────────┐
│  KNOWLEDGE BASE                                      │
│  PDFs, Docs, Spreadsheets, Blogs, Brand Guidelines  │
│  → Indexed → Feeds Director → Grounds all output    │
│                                                      │
│  Outputs: SEO pages, GEO content, AEO FAQ pages,   │
│  Blog articles, Charts from spreadsheet data        │
└───────────────────────────────────────────────────────┘
```

---

## Configuration Key Summary

```
Two keys covers the full power configuration.

OpenRouter Key    → All six LLM layers (Director, Vision, Reasoning,
                    Nano, plus any model on the OpenRouter catalog)

inference.sh Key  → Layer 5 image generation (FLUX Dev, FLUX Pro,
                    Seedream, Reve, ImagineArt)
                    Layer 6 video generation (Wan 2.5, Seedance, Veo 3.1)

No keys at all    → Ollama local LLM + Pollinations free images
                    Full functionality at zero cost
```

---

## License

MIT. Fork it, extend it, build on it. CoWeb is designed to outlast any specific model, provider, or infrastructure choice. The harness is open. The engine is yours.

---

## Credits

**Concept and Architecture:** Deryck Stidham, DWS Holdings Group LLC, Horizon Hub Media
**Anchor Model:** MiniCPM5-1B-Claude-Opus-Fable5-V2-Thinking by GnLOLot on Hugging Face
**Built With:** Node.js, Docker, Nginx, OpenRouter, Pollinations.ai, Ollama, and OpenAI-compatible APIs

---

*The harness is the product. The engine is yours.*

*Started July 23, 2026.*
