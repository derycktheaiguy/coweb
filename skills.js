/* ============================================================================
   CoWeb skill library — curated instruction modules.
   A "skill" is expert guidance injected into the model's system prompt when
   enabled. Users toggle built-ins, add their own, and share them as JSON.
   Loaded before app.js so BUILTIN_SKILLS is available at boot.
   ========================================================================== */
'use strict';

const BUILTIN_SKILLS = [
  {
    id: 'seo',
    name: 'SEO',
    category: 'Content',
    blurb: 'Search-engine-optimized markup and copy.',
    prompt: `SEO SKILL — apply search engine optimization to everything you build:
- Include a descriptive <title> (50-60 chars) and a <meta name="description"> (150-160 chars).
- Use one <h1> and a logical h2/h3 hierarchy that reflects the content outline.
- Add Open Graph and Twitter card meta tags for social sharing.
- Emit JSON-LD structured data (schema.org) appropriate to the page type (Organization, LocalBusiness, Product, Article, FAQPage).
- Write descriptive alt text on every image. Use semantic HTML5 landmarks (header, nav, main, section, article, footer).
- Prefer real, keyword-relevant copy over lorem ipsum. Include internal anchor links where natural.`,
  },
  {
    id: 'aeo',
    name: 'AEO',
    category: 'Content',
    blurb: 'Answer Engine Optimization for voice and featured snippets.',
    prompt: `AEO SKILL — Answer Engine Optimization. Structure content so answer engines and voice assistants surface it:
- Add a FAQ section using real questions people ask, each as an <h3> question followed by a concise 40-60 word answer.
- Mark up FAQs with FAQPage JSON-LD.
- Lead sections with a direct one-sentence answer, then elaborate (inverted pyramid).
- Use question-based headings ("How do I...", "What is...", "Where can...").
- Keep answers self-contained so they work as isolated snippets. Use lists and tables for scannable facts.`,
  },
  {
    id: 'geo',
    name: 'GEO',
    category: 'Content',
    blurb: 'Generative Engine Optimization for AI search (Perplexity, ChatGPT).',
    prompt: `GEO SKILL — Generative Engine Optimization. Make content citation-ready for AI answer engines (Perplexity, ChatGPT Search, Google AI Overviews):
- Write entity-rich, factual paragraphs with clear subject-predicate statements the model can quote verbatim.
- Include specific numbers, dates, named entities, and definitional sentences ("X is a ...").
- Add author/organization attribution and a "last updated" signal where relevant.
- Structure claims as standalone, verifiable statements. Avoid fluff and hedging.
- Provide comparison tables and pros/cons lists that engines can extract as authoritative summaries.`,
  },
  {
    id: 'design',
    name: 'Design System',
    category: 'Design',
    blurb: 'Cohesive tokens, type scale, spacing rhythm, polish.',
    prompt: `DESIGN SYSTEM SKILL — build with professional visual craft:
- Define a coherent palette in :root (background, surface, text, muted, primary, accent) with proper contrast (WCAG AA, 4.5:1 for text).
- Use a consistent type scale (e.g. 1.25 ratio) and a spacing scale (4/8px rhythm) as CSS custom properties.
- Establish a clear visual hierarchy: generous whitespace, aligned grids, purposeful contrast.
- Add tasteful micro-interactions (hover states, transitions 150-250ms, subtle shadows) without overdoing it.
- Ensure responsive layout with CSS grid/flex and fluid clamp() typography. Prefer system font stacks or one tasteful Google Font.
- Every color, radius, and space value should reference a token so the design is tunable.`,
  },
  {
    id: 'a11y',
    name: 'Accessibility',
    category: 'Design',
    blurb: 'WCAG-compliant, keyboard and screen-reader friendly.',
    prompt: `ACCESSIBILITY SKILL — meet WCAG 2.1 AA:
- Ensure text/background contrast >= 4.5:1 (>=3:1 for large text and UI components).
- Every interactive element is keyboard reachable with a visible :focus-visible outline.
- Use semantic elements (button, nav, main, label). Add ARIA roles/labels only where semantics fall short.
- Associate every form input with a <label>. Provide alt text for images and aria-hidden for decorative ones.
- Respect prefers-reduced-motion. Do not convey information by color alone. Set html lang.`,
  },
  {
    id: 'copywriting',
    name: 'Copywriting',
    category: 'Content',
    blurb: 'Persuasive, benefit-led marketing copy.',
    prompt: `COPYWRITING SKILL — write like a senior conversion copywriter:
- Lead with a benefit-driven headline that states the outcome, not the feature.
- Use the "problem -> agitation -> solution" flow for hero and section copy.
- Write in second person, active voice, short sentences. Cut hedging and filler.
- Every section earns its place and drives toward one primary call to action.
- Use concrete specifics and social proof placeholders (testimonials, stats, logos) where they strengthen trust.`,
  },
  {
    id: 'cro',
    name: 'Conversion (CRO)',
    category: 'Growth',
    blurb: 'Layouts optimized to convert visitors.',
    prompt: `CRO SKILL — optimize for conversion:
- Put a single, prominent primary CTA above the fold; repeat it at natural decision points.
- Reduce friction: minimal form fields, clear value proposition, visible trust signals (guarantees, security, reviews).
- Use directional cues, whitespace, and contrast to guide the eye to the CTA.
- Add urgency/scarcity only when honest. Make the next step obvious on every screen.
- Ensure fast perceived load and mobile-first tap targets (>=44px).`,
  },
  {
    id: 'performance',
    name: 'Performance',
    category: 'Engineering',
    blurb: 'Fast-loading, lightweight output.',
    prompt: `PERFORMANCE SKILL — ship fast pages:
- Inline critical CSS; avoid heavy frameworks when vanilla will do.
- Load only necessary fonts/weights; use font-display: swap. Prefer system fonts when possible.
- Use responsive images with width/height to prevent layout shift; lazy-load below-the-fold media.
- Defer non-critical scripts. Avoid render-blocking resources. Keep the DOM shallow.
- Target a Lighthouse-friendly structure: minimal reflow, no unused CSS, efficient animations (transform/opacity only).`,
  },
  {
    id: 'threejs',
    name: '3D / Three.js',
    category: 'Engineering',
    blurb: 'Immersive WebGL scenes and particle fields.',
    prompt: `THREE.JS SKILL — when a build calls for 3D or immersive visuals:
- Load Three.js from a CDN (unpkg/jsdelivr) and initialize a full-viewport renderer with proper resize handling.
- Use requestAnimationFrame loops, dispose resources, and cap pixel ratio for performance.
- Prefer tasteful effects: particle fields, subtle camera drift, gradient backgrounds, responsive to pointer.
- Provide a graceful fallback background color so the page looks intentional before WebGL initializes.`,
  },
  {
    id: 'charts',
    name: 'Data Viz',
    category: 'Engineering',
    blurb: 'Interactive charts from data.',
    prompt: `DATA VISUALIZATION SKILL — when the build involves data:
- Use Chart.js (or a lightweight lib) from a CDN to render responsive, accessible charts.
- Choose the right chart type (line for trends, bar for comparison, doughnut for composition).
- Add readable labels, legends, tooltips, and a title. Respect the page's color tokens.
- Make charts responsive and provide a data table fallback for accessibility.`,
  },
];

const SKILL_CATEGORIES = ['Content', 'Design', 'Growth', 'Engineering', 'Custom'];
