/* ============================================================================
   CoWeb v0.1 — the harness. Single-page, zero-build, local-first.
   No framework. No bundler. Speaks the OpenAI-compatible API to any provider.
   ========================================================================== */
'use strict';

/* ----------------------------------------------------------------------------
   State + persistence
---------------------------------------------------------------------------- */
const LS_KEY = 'coweb.config.v1';
const LS_THEME = 'coweb.theme';

const DEFAULT_CONFIG = {
  mode: 'easy',
  provider: 'ollama',            // ollama | openrouter | custom
  baseUrl: 'http://localhost:11434/v1',
  apiKey: '',
  oauthConnected: false,         // true when the key came from an OAuth sign-in
  layers: {
    // model gets auto-filled after a model list loads
    director:  { model: '', temperature: 0.4, maxTokens: 2048 },
    vision:    { model: '', temperature: 0.2, maxTokens: 1024 },
    reasoning: { model: '', temperature: 0.5, maxTokens: 4096 },
    nano:      { model: '', temperature: 0.3, maxTokens: 2048 },
    writer:    { model: '', temperature: 0.7, maxTokens: 4096 },
  },
  enabledSkills: [],               // ids of active skills
  customSkills: [],                // user-authored {id,name,category,prompt}
};

let config = loadConfig();
let availableModels = [];          // [{id}]
let messages = [];                 // chat history {role, content}
let currentHTML = '';              // the site being built
let assets = [];                   // {id, name, dataUrl}
let checkpoints = [];              // {id, ts, label, html}
let selection = null;              // {selector, tag}
let streaming = false;
let abortCtrl = null;
let healAttempts = 0;
const MAX_HEAL = 2;

function loadConfig() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return deepMerge(structuredClone(DEFAULT_CONFIG), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return structuredClone(DEFAULT_CONFIG);
}
function saveConfig() { localStorage.setItem(LS_KEY, JSON.stringify(config)); }
function deepMerge(base, over) {
  for (const k in over) {
    if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k])) {
      base[k] = deepMerge(base[k] || {}, over[k]);
    } else if (over[k] !== undefined) base[k] = over[k];
  }
  return base;
}

/* ----------------------------------------------------------------------------
   Tiny DOM helpers
---------------------------------------------------------------------------- */
const $ = (id) => document.getElementById(id);
const el = (sel, root = document) => root.querySelector(sel);
const els = (sel, root = document) => [...root.querySelectorAll(sel)];

function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = msg;
  $('toastWrap').appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 3200);
  setTimeout(() => t.remove(), 3600);
}

/* ----------------------------------------------------------------------------
   Theme
---------------------------------------------------------------------------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  $('themeBtn').textContent = theme === 'dark' ? 'Dark' : 'Light';
  localStorage.setItem(LS_THEME, theme);
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}
applyTheme(localStorage.getItem(LS_THEME) || 'dark');

/* ----------------------------------------------------------------------------
   Panels + tabs + viewport
---------------------------------------------------------------------------- */
$('toggleLeft').onclick = () => { $('panelLeft').classList.toggle('collapsed'); markToggle('toggleLeft', 'panelLeft'); };
$('toggleRight').onclick = () => { $('panelRight').classList.toggle('collapsed'); markToggle('toggleRight', 'panelRight'); };
function markToggle(btn, panel) { $(btn).classList.toggle('active', !$(panel).classList.contains('collapsed')); }
$('toggleLeft').classList.add('active');
$('toggleRight').classList.add('active');
$('themeBtn').onclick = toggleTheme;

els('#tabs button').forEach(b => b.onclick = () => {
  els('#tabs button').forEach(x => x.classList.remove('active'));
  els('.tabpage').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  el(`.tabpage[data-page="${b.dataset.tab}"]`).classList.add('active');
  if (b.dataset.tab === 'tokens') renderTokens();
});

els('#viewportSeg button').forEach(b => b.onclick = () => {
  els('#viewportSeg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  $('frameHolder').style.width = b.dataset.w;
});

/* ----------------------------------------------------------------------------
   Settings modal
---------------------------------------------------------------------------- */
const PROVIDER_PRESETS = {
  ollama:     { baseUrl: 'http://localhost:11434/v1', key: false, desc: 'Auto-detects Ollama on localhost:11434. Zero key, works offline.' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', key: true, desc: 'One key unlocks the full OpenRouter catalog for every layer.' },
  custom:     { baseUrl: '', key: true, desc: 'Point CoWeb at any OpenAI-compatible endpoint. Base URL + key + model.' },
};

function openSettings() { syncSettingsUI(); $('settingsOverlay').classList.add('show'); }
function closeSettings() { $('settingsOverlay').classList.remove('show'); }
$('settingsBtn').onclick = openSettings;
$('closeSettings').onclick = closeSettings;

els('#modeToggle button').forEach(b => b.onclick = () => {
  config.mode = b.dataset.mode;
  syncSettingsUI();
});
els('#providerToggle button').forEach(b => b.onclick = () => {
  config.provider = b.dataset.p;
  const preset = PROVIDER_PRESETS[config.provider];
  config.baseUrl = preset.baseUrl;
  syncSettingsUI();
});

function syncSettingsUI() {
  els('#modeToggle button').forEach(x => x.classList.toggle('active', x.dataset.mode === config.mode));
  els('#providerToggle button').forEach(x => x.classList.toggle('active', x.dataset.p === config.provider));
  const preset = PROVIDER_PRESETS[config.provider];
  $('providerDesc').textContent = preset.desc;
  $('baseUrl').value = config.baseUrl;
  $('apiKey').value = config.apiKey;
  $('apiKeyField').style.display = preset.key ? 'flex' : 'none';
  // OAuth is offered for OpenRouter (the provider that supports a public PKCE flow).
  const showOauth = config.provider === 'openrouter';
  $('oauthField').style.display = showOauth ? 'flex' : 'none';
  if (showOauth) {
    const connected = !!config.apiKey && config.oauthConnected;
    $('oauthConnect').textContent = connected ? 'Reconnect OpenRouter' : 'Connect with OpenRouter';
    $('oauthDesc').innerHTML = connected
      ? 'Connected via OAuth. Your OpenRouter account key is in this browser only.'
      : 'One-click sign-in with your OpenRouter account (OAuth) — no manual key. Uses your existing OpenRouter credits/subscription.';
  }
  $('easyMode').style.display = config.mode === 'easy' ? 'block' : 'none';
  $('advancedMode').style.display = config.mode === 'advanced' ? 'block' : 'none';
  if (config.mode === 'advanced') renderLayerGrid();
}

/* ----------------------------------------------------------------------------
   OAuth (PKCE) — one-click connect for providers that support it.
   OpenRouter: https://openrouter.ai/docs/use-cases/oauth-pkce
---------------------------------------------------------------------------- */
function base64url(bytes) {
  let bin = '';
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function sha256Challenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return base64url(hash);
}
function randomVerifier() {
  const arr = new Uint8Array(48);
  crypto.getRandomValues(arr);
  return base64url(arr);
}

async function startOpenRouterOAuth() {
  // file:// cannot receive an OAuth redirect reliably; require an http origin.
  if (location.protocol === 'file:') {
    toast('OAuth needs a local server. Run: node server.mjs, then open the localhost URL.', 'bad');
    addMsg('system', 'To use one-click OpenRouter sign-in, start CoWeb with "node server.mjs" and open the http://localhost URL. Then click Connect again. (The file:// protocol cannot receive the OAuth redirect.)');
    return;
  }
  const verifier = randomVerifier();
  const challenge = await sha256Challenge(verifier);
  sessionStorage.setItem('coweb.pkce.verifier', verifier);
  sessionStorage.setItem('coweb.pkce.pending', '1');
  const callback = location.origin + location.pathname; // return to this page
  const url = 'https://openrouter.ai/auth?callback_url=' + encodeURIComponent(callback)
    + '&code_challenge=' + encodeURIComponent(challenge)
    + '&code_challenge_method=S256';
  window.location.href = url;   // full redirect; we resume on return
}

async function completeOpenRouterOAuth(code) {
  const verifier = sessionStorage.getItem('coweb.pkce.verifier');
  sessionStorage.removeItem('coweb.pkce.pending');
  addMsg('system', 'Finishing OpenRouter sign-in…');
  try {
    const res = await fetch('https://openrouter.ai/api/v1/auth/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }),
    });
    if (!res.ok) throw new Error('exchange failed ' + res.status);
    const { key } = await res.json();
    if (!key) throw new Error('no key returned');
    config.provider = 'openrouter';
    config.baseUrl = PROVIDER_PRESETS.openrouter.baseUrl;
    config.apiKey = key;
    config.oauthConnected = true;
    saveConfig();
    // clean the code out of the URL
    history.replaceState({}, document.title, location.origin + location.pathname);
    toast('Connected to OpenRouter', 'good');
    try { await loadModels(); setConnected(true); addMsg('system', 'OpenRouter connected. Models loaded and layers assigned.'); }
    catch { addMsg('system', 'OpenRouter connected. Open Settings and Test connection to load models.'); }
    sessionStorage.removeItem('coweb.pkce.verifier');
  } catch (e) {
    toast('OAuth failed: ' + e.message, 'bad');
    addMsg('system', 'OpenRouter sign-in failed: ' + e.message + '. You can still paste an API key manually in Settings.');
  }
}

// Handle the redirect back from OpenRouter (?code=...).
function handleOAuthCallback() {
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  if (code && sessionStorage.getItem('coweb.pkce.pending')) {
    completeOpenRouterOAuth(code);
    return true;
  }
  return false;
}

$('baseUrl').oninput = (e) => config.baseUrl = e.target.value.trim();
$('apiKey').oninput = (e) => config.apiKey = e.target.value.trim();
$('oauthConnect').onclick = startOpenRouterOAuth;

function renderLayerGrid() {
  const grid = $('layerGrid');
  const labels = {
    director: 'Director — plans the build',
    vision: 'Vision — screenshots & QA',
    reasoning: 'Reasoning — writes the code',
    nano: 'Nano — fast targeted edits',
    writer: 'Writer — copy & content',
  };
  grid.innerHTML = '';
  for (const layer of ['director', 'vision', 'reasoning', 'nano', 'writer']) {
    const l = config.layers[layer];
    const card = document.createElement('div');
    card.className = 'layer-card';
    const opts = availableModels.length
      ? availableModels.map(m => `<option value="${escapeAttr(m.id)}" ${m.id === l.model ? 'selected' : ''}>${escapeHtml(m.id)}</option>`).join('')
      : `<option value="${escapeAttr(l.model)}">${escapeHtml(l.model || '(load models)')}</option>`;
    card.innerHTML = `
      <b>${labels[layer]}</b>
      <select data-layer="${layer}" data-f="model" class="mini-select">${opts}</select>
      <div class="sub">temp ${l.temperature} · ${l.maxTokens} tok</div>`;
    grid.appendChild(card);
  }
  els('#layerGrid select').forEach(s => s.onchange = () => {
    config.layers[s.dataset.layer].model = s.value;
  });
}

/* ----------------------------------------------------------------------------
   Provider I/O — OpenAI-compatible
---------------------------------------------------------------------------- */
function apiHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (config.apiKey) h['Authorization'] = 'Bearer ' + config.apiKey;
  if (config.provider === 'openrouter') { h['HTTP-Referer'] = 'https://coweb.local'; h['X-Title'] = 'CoWeb'; }
  return h;
}
function apiUrl(path) {
  let base = config.baseUrl.replace(/\/+$/, '');
  return base + path;
}

async function loadModels() {
  const res = await fetch(apiUrl('/models'), { headers: apiHeaders() });
  if (!res.ok) throw new Error('models endpoint returned ' + res.status);
  const json = await res.json();
  const list = (json.data || json.models || []).map(m => ({ id: m.id || m.name })).filter(m => m.id);
  availableModels = list;
  autoAssignLayers();
  populateModelOverride();
  return list;
}

// Fill the per-turn "force a specific model" dropdown in the composer.
function populateModelOverride() {
  const sel = $('modelOverride');
  if (!sel) return;
  const cur = sel.value;
  sel.innerHTML = '<option value="">role default</option>' +
    availableModels.map(m => `<option value="${escapeAttr(m.id)}">${escapeHtml(m.id)}</option>`).join('');
  sel.value = cur;
}

// Heuristic auto-routing so a fresh user gets working defaults with no effort.
// force=true reassigns even filled slots (used when switching providers, where the
// old model ids no longer exist in the new catalog).
function autoAssignLayers(force = false) {
  if (!availableModels.length) return;
  const ids = availableModels.map(m => m.id);
  const idSet = new Set(ids);
  // If a layer points at a model the current provider does not offer, clear it so
  // it gets reassigned below. This makes an OAuth/provider switch "just work".
  const L0 = config.layers;
  for (const k of Object.keys(L0)) {
    if (force || (L0[k].model && !idSet.has(L0[k].model))) L0[k].model = '';
  }
  const nanoHints = /(0\.?5b|1\.?\d?b|2b|3b|mini|nano|small|haiku|flash|tiny|lfm|minicpm)/i;
  const codeHints = /(cod(e|er)|qwen|deepseek|sonnet|llama|gpt|glm|mistral|granite|gemma)/i;
  const bigHints  = /(9b|1[0-9]b|2[0-9]b|3[0-9]b|70b|opus|pro|large|moe|k2|laguna|max)/i;
  const visHints  = /(vision|vl|ocr|granite-vision|llava|moondream|minicpm-v|gpt-4o|gemini)/i;
  const writeHints = /(writer|mythos|claude|opus|sonnet|gpt|hermes|nemo|storyteller|instruct)/i;

  const pick = (re, fallbackIdx = 0) => ids.find(x => re.test(x)) || ids[fallbackIdx] || '';
  const L = config.layers;
  if (!L.reasoning.model) L.reasoning.model = ids.find(x => codeHints.test(x) && !nanoHints.test(x)) || ids[0];
  if (!L.nano.model)      L.nano.model = pick(nanoHints);
  if (!L.director.model)  L.director.model = ids.find(x => bigHints.test(x)) || L.reasoning.model;
  if (!L.vision.model)    L.vision.model = pick(visHints);
  if (L.writer && !L.writer.model) L.writer.model = ids.find(x => writeHints.test(x)) || L.reasoning.model;
}

$('testConn').onclick = async () => {
  const status = $('connStatus');
  status.style.display = 'block';
  status.className = 'status-line';
  status.innerHTML = '<span class="spin"></span> Connecting to ' + config.baseUrl + ' ...';
  try {
    const list = await loadModels();
    status.className = 'status-line ok';
    status.textContent = `Connected. ${list.length} model(s) available. Layers auto-assigned.`;
    setConnected(true);
    if (config.mode === 'advanced') renderLayerGrid();
  } catch (e) {
    status.className = 'status-line bad';
    status.innerHTML = failHelp(e);
    setConnected(false);
  }
};

function failHelp(e) {
  let msg = 'Connection failed: ' + e.message + '. ';
  if (config.provider === 'ollama') {
    msg += 'Is Ollama running? If the browser is blocked by CORS, set <code>OLLAMA_ORIGINS=*</code> and restart Ollama (run scripts/setup).';
  } else if (!config.apiKey) {
    msg += 'This provider needs an API key.';
  }
  return msg;
}

function setConnected(ok, layerLabel) {
  $('connDot').className = 'dot' + (ok ? ' on' : '');
  $('connText').textContent = ok ? providerLabel() : 'Not connected';
  if (layerLabel) $('hudLayer').textContent = layerLabel;
}
function providerLabel() {
  const m = config.layers.reasoning.model || '(no model)';
  return ({ ollama: 'Ollama', openrouter: 'OpenRouter', custom: 'Custom' }[config.provider]) + ' · ' + m;
}

$('saveSettings').onclick = () => { saveConfig(); closeSettings(); toast('Configuration saved', 'good'); };

/* config import/export */
$('exportCfg').onclick = () => {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'coweb-config.json');
};
$('importCfg').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { config = deepMerge(structuredClone(DEFAULT_CONFIG), JSON.parse(await f.text())); saveConfig(); syncSettingsUI(); toast('Config imported', 'good'); }
  catch (err) { toast('Invalid config JSON', 'bad'); }
};

/* ----------------------------------------------------------------------------
   Chat rendering
---------------------------------------------------------------------------- */
function addMsg(role, content, tag) {
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + role;
  const who = document.createElement('div'); who.className = 'who'; who.textContent = role;
  const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.textContent = content;
  wrap.appendChild(who);
  if (tag) { const t = document.createElement('div'); t.className = 'tag'; t.textContent = tag; wrap.appendChild(t); }
  wrap.appendChild(bubble);
  $('chat').appendChild(wrap);
  $('chat').scrollTop = $('chat').scrollHeight;
  return bubble;
}
$('clearChat').onclick = () => { messages = []; $('chat').innerHTML = ''; toast('Conversation cleared'); };

/* ----------------------------------------------------------------------------
   Router — classify a turn into a model layer
---------------------------------------------------------------------------- */
function classifyLayer(text) {
  const manual = $('routeSel').value;
  if (manual !== 'auto') return manual;
  const t = text.toLowerCase();
  const hasSite = currentHTML.trim().length > 0;
  if (!hasSite) return 'reasoning';                 // first build is a full generation
  const editVerbs = /(change|make|set|move|increase|decrease|smaller|bigger|color|colour|padding|margin|font|align|swap|replace|rename|shrink|grow|tweak|adjust|fix the|remove|hide|show|bold|center|round)/;
  const bigVerbs = /(rebuild|redesign|add (a|an) (page|section|feature)|full|entire|from scratch|whole|convert to|migrate)/;
  if (bigVerbs.test(t)) return 'reasoning';
  if (selection || (editVerbs.test(t) && text.length < 220)) return 'nano';
  return 'reasoning';
}

/* ----------------------------------------------------------------------------
   System prompts
---------------------------------------------------------------------------- */
function systemFor(layer) {
  const base = `You are CoWeb, an elite web engineer inside a live-render harness.
RULES:
- Output ONE complete, self-contained HTML document, nothing else.
- Wrap it in a single \`\`\`html code fence.
- No explanations before or after the fence.
- Everything inline: <style> in <head>, <script> before </body>. You may load libraries from a CDN (Three.js, Chart.js, Google Fonts).
- It must render and run with zero errors on first load. No dead imports, no undefined functions, no placeholder TODOs.
- Use modern, attractive, responsive design. Respect any theme/colors the user asks for exactly.
- Prefer CSS custom properties in :root for colors, spacing, and fonts so they can be tuned.`;
  let sys = base;
  if (layer === 'nano') {
    sys += `
You are in NANO edit mode. The user wants a small, targeted change to the CURRENT document.
Preserve everything else exactly. Return the FULL updated document (still one html fence).`;
  } else if (layer === 'director') {
    sys += `
You are in DIRECTOR mode. Think about structure and hierarchy first, then output the full document.`;
  } else if (layer === 'writer') {
    sys += `
You are in WRITER mode. Focus on high-quality, on-brand copy: headlines, body text, and calls to action.
Weave the copy into the existing document structure and return the FULL updated document (still one html fence).`;
  }
  const skills = activeSkillPrompts();
  if (skills) {
    sys += `\n\nACTIVE SKILLS — apply all of the following expertise to your output:\n${skills}`;
  }
  const style = (typeof styleProfilePrompt === 'function') ? styleProfilePrompt() : '';
  if (style) {
    sys += `\n\n${style}`;
  }
  return sys;
}

/* ----------------------------------------------------------------------------
   Skills — curated expertise injected into the system prompt
---------------------------------------------------------------------------- */
function allSkills() { return [...BUILTIN_SKILLS, ...(config.customSkills || [])]; }
function skillById(id) { return allSkills().find(s => s.id === id); }
function isSkillOn(id) { return (config.enabledSkills || []).includes(id); }
function activeSkillPrompts() {
  return (config.enabledSkills || [])
    .map(id => skillById(id))
    .filter(Boolean)
    .map(s => `### ${s.name}\n${s.prompt}`)
    .join('\n\n');
}
function toggleSkill(id, on) {
  const set = new Set(config.enabledSkills || []);
  if (on) set.add(id); else set.delete(id);
  config.enabledSkills = [...set];
  saveConfig();
  renderSkillChips();
  renderSkillGroups();
}

function openSkills() { renderSkillGroups(); $('skillsOverlay').classList.add('show'); }
function closeSkills() { $('skillsOverlay').classList.remove('show'); }

function renderSkillGroups() {
  const root = $('skillGroups');
  const skills = allSkills();
  root.innerHTML = '';
  for (const cat of SKILL_CATEGORIES) {
    const inCat = skills.filter(s => s.category === cat);
    if (!inCat.length) continue;
    const group = document.createElement('div');
    group.className = 'skill-group';
    group.innerHTML = `<h5>${cat}</h5>`;
    for (const s of inCat) {
      const on = isSkillOn(s.id);
      const custom = (config.customSkills || []).some(c => c.id === s.id);
      const card = document.createElement('div');
      card.className = 'skill-card' + (on ? ' on' : '');
      card.innerHTML = `
        <div class="info"><b>${escapeHtml(s.name)}</b><span>${escapeHtml(s.blurb || '')}</span></div>
        ${custom ? '<button class="del" title="Delete custom skill">&times;</button>' : ''}
        <button class="toggle ${on ? 'on' : ''}" aria-label="toggle ${escapeAttr(s.name)}"></button>`;
      card.querySelector('.toggle').onclick = () => toggleSkill(s.id, !isSkillOn(s.id));
      const del = card.querySelector('.del');
      if (del) del.onclick = () => {
        config.customSkills = config.customSkills.filter(c => c.id !== s.id);
        config.enabledSkills = (config.enabledSkills || []).filter(x => x !== s.id);
        saveConfig(); renderSkillGroups(); renderSkillChips();
      };
      group.appendChild(card);
    }
    root.appendChild(group);
  }
}
function renderSkillChips() {
  const wrap = $('skillChips');
  const on = (config.enabledSkills || []).map(skillById).filter(Boolean);
  wrap.innerHTML = on.map(s => `<span class="chip">${escapeHtml(s.name)}<button data-id="${escapeAttr(s.id)}" title="turn off">&times;</button></span>`).join('');
  els('#skillChips .chip button').forEach(b => b.onclick = () => toggleSkill(b.dataset.id, false));
}

$('skillsBtn').onclick = openSkills;
$('closeSkills').onclick = closeSkills;
$('saveSkills').onclick = () => { closeSkills(); const n = (config.enabledSkills||[]).length; toast(n ? `${n} skill(s) active` : 'Skills updated', 'good'); };
$('addSkillBtn').onclick = () => {
  const name = $('newSkillName').value.trim();
  const prompt = $('newSkillPrompt').value.trim();
  if (!name || !prompt) { toast('Name and instructions required', 'bad'); return; }
  const id = 'custom-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36);
  config.customSkills = config.customSkills || [];
  config.customSkills.push({ id, name, category: $('newSkillCat').value, blurb: 'Custom skill', prompt });
  config.enabledSkills = [...(config.enabledSkills || []), id];
  saveConfig();
  $('newSkillName').value = ''; $('newSkillPrompt').value = '';
  renderSkillGroups(); renderSkillChips();
  toast('Custom skill added and enabled', 'good');
};
$('exportSkills').onclick = () => {
  const payload = { enabledSkills: config.enabledSkills || [], customSkills: config.customSkills || [] };
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'coweb-skills.json');
};
$('importSkills').onclick = () => $('importSkillsFile').click();
$('importSkillsFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (Array.isArray(data.customSkills)) config.customSkills = data.customSkills;
    if (Array.isArray(data.enabledSkills)) config.enabledSkills = data.enabledSkills;
    saveConfig(); renderSkillGroups(); renderSkillChips();
    toast('Skills imported', 'good');
  } catch { toast('Invalid skills JSON', 'bad'); }
  e.target.value = '';
};

/* ----------------------------------------------------------------------------
   The build loop
---------------------------------------------------------------------------- */
async function send(userText, opts = {}) {
  if (streaming) { stopStreaming(); return; }
  userText = (userText ?? $('input').value).trim();
  if (!userText && !opts.heal) return;
  if (!config.layers.reasoning.model && !availableModels.length) {
    toast('Connect a model first (Settings)', 'bad'); openSettings(); return;
  }

  if (!opts.heal) {
    $('input').value = '';
    let shown = userText;
    if (selection) shown += `  ⟶ (target: ${selection.selector})`;
    addMsg('user', shown);
    messages.push({ role: 'user', content: buildUserContent(userText) });
  }

  const layer = opts.layer || classifyLayer(userText);
  // Per-turn specific-model override wins over the role's configured model.
  const override = !opts.heal ? ($('modelOverride').value || '') : '';
  const model = override || config.layers[layer].model || config.layers.reasoning.model || availableModels[0]?.id;
  $('hudLayer').textContent = layer;
  setConnected(true, layer);

  const sys = { role: 'system', content: systemFor(layer) };
  const reqMessages = [sys, ...trimHistory(messages)];

  const bubble = addMsg('assistant', '', `${layer} · ${model}`);
  bubble.innerHTML = '<span class="spin"></span> thinking…';

  streaming = true;
  setSendState(true);
  abortCtrl = new AbortController();
  const t0 = performance.now();
  let raw = '';
  let tok = 0;

  try {
    const res = await fetch(apiUrl('/chat/completions'), {
      method: 'POST',
      headers: apiHeaders(),
      body: JSON.stringify({
        model,
        messages: reqMessages,
        temperature: config.layers[layer].temperature,
        max_tokens: config.layers[layer].maxTokens,
        stream: true,
      }),
      signal: abortCtrl.signal,
    });
    if (!res.ok) throw new Error('API ' + res.status + ' ' + (await res.text()).slice(0, 200));

    for await (const delta of parseSSE(res)) {
      raw += delta;
      tok++;
      const preview = stripThinking(raw);
      bubble.textContent = preview.slice(-1400) || '…';
      $('hudTokens').textContent = tok;
      $('hudMs').textContent = Math.round(performance.now() - t0);
      const partial = extractHTML(raw);
      if (partial && partial.length > 40) { $('code').value = partial; }
      $('chat').scrollTop = $('chat').scrollHeight;
    }

    const html = extractHTML(raw) || (looksLikeHTML(raw) ? raw : '');
    if (!html) {
      bubble.textContent = stripThinking(raw) || '(no output)';
      messages.push({ role: 'assistant', content: raw });
      toast('Model returned no HTML document', 'bad');
    } else {
      bubble.textContent = summarize(stripThinking(raw), html);
      messages.push({ role: 'assistant', content: '```html\n' + html + '\n```' });
      currentHTML = html;
      $('code').value = html;
      snapshot(opts.heal ? 'self-heal' : (layer === 'nano' ? 'edit' : 'build'));
      render(html);
      if (!opts.heal) healAttempts = 0;
    }
  } catch (e) {
    if (e.name === 'AbortError') { bubble.textContent += '\n\n[stopped]'; }
    else { bubble.textContent = 'Error: ' + e.message; toast(e.message, 'bad'); }
  } finally {
    streaming = false; setSendState(false); abortCtrl = null;
    clearSelection();
    $('hudMs').textContent = Math.round(performance.now() - t0);
  }
}

function buildUserContent(text) {
  let c = text;
  if (selection) {
    c = `The user selected this element in the live render:\n- selector: ${selection.selector}\n- tag: <${selection.tag}>${selection.classes ? '\n- classes: ' + selection.classes : ''}${selection.text ? '\n- text: "' + selection.text.slice(0, 80) + '"' : ''}\n\nApply this change to that element (and only what is necessary): ${text}`;
  }
  if (assets.length) {
    c += `\n\nAvailable image assets you may reference by these exact data URLs:\n` +
      assets.map(a => `- ${a.name}: ${a.dataUrl.slice(0, 64)}... (use the full data URL you were given)`).join('\n');
  }
  return c;
}

// Keep context bounded: system + last build + recent turns.
function trimHistory(msgs) {
  if (msgs.length <= 8) return msgs;
  return msgs.slice(-8);
}

function setSendState(on) {
  $('sendBtn').textContent = on ? 'Stop' : (currentHTML ? 'Send' : 'Build');
  $('sendBtn').style.background = on ? 'var(--bad)' : '';
}
function stopStreaming() { if (abortCtrl) abortCtrl.abort(); }

/* ----------------------------------------------------------------------------
   SSE stream parser (OpenAI-compatible)
---------------------------------------------------------------------------- */
async function* parseSSE(res) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const line of lines) {
      const s = line.trim();
      if (!s || !s.startsWith('data:')) continue;
      const data = s.slice(5).trim();
      if (data === '[DONE]') return;
      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta?.content
                   ?? json.choices?.[0]?.message?.content ?? '';
        if (delta) yield delta;
      } catch { /* partial json across chunks — ignore */ }
    }
  }
}

/* ----------------------------------------------------------------------------
   Output parsing
---------------------------------------------------------------------------- */
function stripThinking(s) {
  return s.replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/<think>[\s\S]*$/i, '')
          .trim();
}
function extractHTML(s) {
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '');
  // full or partial fenced html block
  let m = s.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (m && /<(!doctype|html|body|div|section|main|head)/i.test(m[1])) return m[1].trim();
  // unclosed fence still streaming
  m = s.match(/```(?:html)?\s*([\s\S]*)$/i);
  if (m && /<(!doctype|html|body|head)/i.test(m[1])) return m[1].trim();
  // bare document
  m = s.match(/<!doctype html[\s\S]*<\/html>/i) || s.match(/<html[\s\S]*<\/html>/i);
  if (m) return m[0].trim();
  return '';
}
function looksLikeHTML(s) { return /<(!doctype|html|body)/i.test(s); }
function summarize(text, html) {
  const clean = text.replace(/```[\s\S]*?```/g, '').trim();
  const bytes = (html.length / 1024).toFixed(1);
  return (clean ? clean.slice(0, 200) + '\n\n' : '') + `✓ Rendered ${bytes} KB document.`;
}

/* ----------------------------------------------------------------------------
   Render harness — this is the honest mirror
---------------------------------------------------------------------------- */
// This function is stringified and injected INTO the iframe. It must be
// self-contained (no closure references to the parent scope).
function cowebBridge() {
  const send = (msg) => parent.postMessage(Object.assign({ __coweb: true }, msg), '*');
  window.addEventListener('error', (e) => {
    send({ type: 'error', message: e.message, source: e.filename, line: e.lineno, col: e.colno, stack: e.error && e.error.stack });
  });
  window.addEventListener('unhandledrejection', (e) => {
    send({ type: 'error', message: 'Unhandled promise rejection: ' + (e.reason && (e.reason.message || e.reason)) });
  });
  const origErr = console.error;
  console.error = function (...a) { send({ type: 'console', message: a.map(String).join(' ') }); origErr.apply(console, a); };

  // click-to-edit
  let picking = false, hovered = null;
  const cssPath = (elm) => {
    if (!elm || elm.nodeType !== 1) return '';
    if (elm.id) return '#' + elm.id;
    const parts = [];
    let node = elm;
    while (node && node.nodeType === 1 && parts.length < 5 && node.tagName !== 'BODY') {
      let sel = node.tagName.toLowerCase();
      if (node.className && typeof node.className === 'string') {
        const c = node.className.trim().split(/\s+/).slice(0, 2).join('.');
        if (c) sel += '.' + c;
      }
      const parent = node.parentNode;
      if (parent) {
        const sibs = [...parent.children].filter(x => x.tagName === node.tagName);
        if (sibs.length > 1) sel += ':nth-of-type(' + (sibs.indexOf(node) + 1) + ')';
      }
      parts.unshift(sel);
      node = node.parentNode;
    }
    return parts.join(' > ');
  };
  const outline = (elm, on) => { if (elm) elm.style.outline = on ? '2px solid #4f8cff' : ''; };
  document.addEventListener('mouseover', (e) => { if (!picking) return; outline(hovered, false); hovered = e.target; outline(hovered, true); }, true);
  document.addEventListener('mouseout', () => { if (picking) outline(hovered, false); }, true);
  document.addEventListener('click', (e) => {
    if (!picking) return;
    e.preventDefault(); e.stopPropagation();
    const t = e.target;
    outline(hovered, false);
    send({ type: 'pick', selector: cssPath(t), tag: t.tagName.toLowerCase(),
           classes: (typeof t.className === 'string' ? t.className : ''), text: (t.textContent || '').trim().slice(0, 100) });
    picking = false;
  }, true);
  window.addEventListener('message', (e) => {
    if (e.data && e.data.__cowebCmd === 'pick') { picking = true; }
    if (e.data && e.data.__cowebCmd === 'token') {
      document.documentElement.style.setProperty(e.data.name, e.data.value);
    }
  });
  send({ type: 'ready' });
}

function injectBridge(html) {
  const bridge = `<script>(${cowebBridge.toString()})();<\/script>`;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, bridge + '</body>');
  if (/<\/html>/i.test(html)) return html.replace(/<\/html>/i, bridge + '</html>');
  return html + bridge;
}

function render(html) {
  $('emptyState').style.display = 'none';
  $('renderStatus').style.display = 'flex';
  $('rsText').textContent = 'rendering…';
  const frame = $('render');
  frame.srcdoc = injectBridge(html);
  frame.onload = () => {
    $('rsText').textContent = 'live';
    setTimeout(() => { if ($('rsText').textContent === 'live') $('renderStatus').style.display = 'none'; }, 1200);
  };
}

// messages coming back from the render
window.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || !d.__coweb) return;
  if (d.type === 'error' || d.type === 'console') handleRenderError(d);
  if (d.type === 'pick') applyPick(d);
});

let errorBuffer = [];
let errorTimer = null;
function handleRenderError(d) {
  $('rsText').textContent = 'error';
  $('renderStatus').style.display = 'flex';
  $('renderStatus').style.borderColor = 'var(--bad)';
  errorBuffer.push(d.message + (d.line ? ` (line ${d.line})` : ''));
  if (errorTimer) clearTimeout(errorTimer);
  // debounce: collect a burst of errors, then optionally self-heal once
  errorTimer = setTimeout(() => {
    const errs = [...new Set(errorBuffer)]; errorBuffer = [];
    if ($('healToggle').checked && !streaming && currentHTML && healAttempts < MAX_HEAL) {
      healAttempts++;
      addMsg('system', `Render error detected. Self-healing (attempt ${healAttempts}/${MAX_HEAL})…`);
      const prompt = `The document you produced throws these errors at runtime:\n${errs.map(e => '- ' + e).join('\n')}\nFix the root cause and return the full corrected document.`;
      messages.push({ role: 'user', content: prompt });
      send('', { heal: true, layer: 'reasoning' });
    } else {
      toast('Render error: ' + errs[0], 'bad');
    }
  }, 500);
}

/* ----------------------------------------------------------------------------
   Click-to-edit
---------------------------------------------------------------------------- */
$('pickBtn').onclick = () => {
  $('renderWrap').classList.toggle('pick-mode');
  const on = $('renderWrap').classList.contains('pick-mode');
  $('pickBtn').classList.toggle('active', on);
  if (on) { $('render').contentWindow.postMessage({ __cowebCmd: 'pick' }, '*'); toast('Click an element in the render'); }
};
function applyPick(d) {
  selection = d;
  $('renderWrap').classList.remove('pick-mode');
  $('pickBtn').classList.remove('active');
  $('selName').textContent = d.selector || d.tag;
  $('selChip').classList.add('show');
  $('input').focus();
}
function clearSelection() { selection = null; $('selChip').classList.remove('show'); }
$('clearSel').onclick = clearSelection;

/* ----------------------------------------------------------------------------
   Design tokens
---------------------------------------------------------------------------- */
function parseTokens(html) {
  const rootMatch = html.match(/:root\s*{([^}]*)}/i);
  if (!rootMatch) return [];
  const out = [];
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g; let m;
  while ((m = re.exec(rootMatch[1]))) out.push({ name: m[1].trim(), value: m[2].trim() });
  return out;
}
function renderTokens() {
  const list = $('tokenList');
  const tokens = parseTokens(currentHTML);
  if (!tokens.length) { list.innerHTML = '<div class="hint">No :root tokens found. Ask the model to use CSS variables.</div>'; return; }
  list.innerHTML = '';
  for (const t of tokens) {
    const row = document.createElement('div'); row.className = 'token-row';
    const isColor = /^#([0-9a-f]{3,8})$/i.test(t.value) || /^(rgb|hsl)/i.test(t.value);
    const label = document.createElement('label'); label.textContent = t.name; label.title = t.name;
    row.appendChild(label);
    if (isColor) {
      const cp = document.createElement('input'); cp.type = 'color';
      try { cp.value = toHex(t.value); } catch {}
      cp.oninput = () => updateToken(t.name, cp.value);
      row.appendChild(cp);
    }
    const tx = document.createElement('input'); tx.type = 'text'; tx.value = t.value;
    tx.onchange = () => updateToken(t.name, tx.value);
    row.appendChild(tx);
    list.appendChild(row);
  }
}
function updateToken(name, value) {
  // live hot-patch
  $('render').contentWindow.postMessage({ __cowebCmd: 'token', name, value }, '*');
  // persist into code so export keeps it
  currentHTML = currentHTML.replace(new RegExp('(' + name.replace(/[-]/g, '\\-') + '\\s*:\\s*)([^;]+)(;)'), `$1${value}$3`);
  $('code').value = currentHTML;
}
function toHex(v) {
  v = v.trim();
  if (v[0] === '#') { if (v.length === 4) return '#' + [...v.slice(1)].map(c => c + c).join(''); return v.slice(0, 7); }
  const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (m) return '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join('');
  return '#000000';
}

/* ----------------------------------------------------------------------------
   Checkpoints / time travel
---------------------------------------------------------------------------- */
function snapshot(label) {
  checkpoints.unshift({ id: Date.now(), ts: new Date(), label, html: currentHTML });
  if (checkpoints.length > 40) checkpoints.pop();
  renderCheckpoints();
}
function renderCheckpoints() {
  const list = $('cpList');
  if (!checkpoints.length) { list.innerHTML = '<div class="hint">No checkpoints yet.</div>'; return; }
  list.innerHTML = '';
  checkpoints.forEach((c, i) => {
    const row = document.createElement('div'); row.className = 'cp';
    row.innerHTML = `<div class="meta"><b>${c.label}</b><span>${c.ts.toLocaleTimeString()} · ${(c.html.length/1024).toFixed(1)} KB</span></div>`;
    const revert = document.createElement('button'); revert.className = 'btn'; revert.textContent = i === 0 ? 'current' : 'revert';
    revert.disabled = i === 0;
    revert.onclick = () => { currentHTML = c.html; $('code').value = c.html; render(c.html); toast('Reverted to: ' + c.label); };
    row.appendChild(revert);
    list.appendChild(row);
  });
}

/* ----------------------------------------------------------------------------
   Audit — a11y + SEO against the live DOM
---------------------------------------------------------------------------- */
$('runAudit').onclick = runAudit;
function runAudit() {
  const doc = $('render').contentDocument;
  if (!doc) { toast('Nothing to audit yet', 'bad'); return; }
  const checks = [];
  const add = (ok, label, detail) => checks.push({ ok, label, detail });

  add(!!doc.querySelector('title')?.textContent?.trim(), 'Has <title>', doc.querySelector('title')?.textContent || 'missing');
  add(!!doc.querySelector('meta[name="description"]'), 'Meta description', 'for SEO snippets');
  add(!!doc.querySelector('meta[name="viewport"]'), 'Responsive viewport', 'mobile rendering');
  const h1 = doc.querySelectorAll('h1');
  add(h1.length === 1, 'Exactly one <h1>', h1.length + ' found');
  const imgs = [...doc.querySelectorAll('img')];
  const noAlt = imgs.filter(i => !i.getAttribute('alt'));
  add(imgs.length === 0 || noAlt.length === 0, 'All images have alt', noAlt.length + ' missing of ' + imgs.length);
  add(!!doc.documentElement.getAttribute('lang'), 'Has lang attribute', doc.documentElement.getAttribute('lang') || 'missing');
  add(!!doc.querySelector('meta[charset], meta[http-equiv="Content-Type"]'), 'Charset declared', '');
  // contrast heuristic: body text vs background
  try {
    const b = doc.body, cs = doc.defaultView.getComputedStyle(b);
    add(cs.color !== cs.backgroundColor, 'Text/background differ', 'basic contrast');
  } catch {}
  const links = [...doc.querySelectorAll('a')];
  const emptyLinks = links.filter(a => !a.textContent.trim() && !a.querySelector('img'));
  add(emptyLinks.length === 0, 'Links have text', emptyLinks.length + ' empty');

  const passed = checks.filter(c => c.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  $('auditScore').textContent = score;
  $('auditScore').style.color = score >= 80 ? 'var(--good)' : score >= 50 ? 'var(--warn)' : 'var(--bad)';
  $('auditList').innerHTML = checks.map(c =>
    `<div class="audit-item"><span class="ic ${c.ok ? 'pass' : 'fail'}">${c.ok ? '✓' : '✗'}</span><div><b>${c.label}</b> <span class="hint">${escapeHtml(c.detail || '')}</span></div></div>`
  ).join('');
}

/* ----------------------------------------------------------------------------
   Assets — upload + drag/drop + Pollinations generation
---------------------------------------------------------------------------- */
$('uploadBtn').onclick = () => $('fileInput').click();
$('fileInput').onchange = (e) => { [...e.target.files].forEach(addImageFile); e.target.value = ''; };
function addImageFile(file) {
  if (!file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => addAsset(file.name, reader.result);
  reader.readAsDataURL(file);
}
function addAsset(name, dataUrl) {
  const a = { id: Date.now() + Math.random(), name, dataUrl };
  assets.push(a);
  renderAssets();
  toast('Asset added: ' + name, 'good');
}
function renderAssets() {
  const grid = $('assetGrid');
  grid.innerHTML = '';
  assets.forEach(a => {
    const d = document.createElement('div'); d.className = 'asset'; d.title = a.name + ' — click to copy data URL';
    d.innerHTML = `<img src="${a.dataUrl}" alt="${escapeAttr(a.name)}"><button class="x" title="remove">×</button>`;
    d.querySelector('img').onclick = () => { navigator.clipboard.writeText(a.dataUrl); toast('Data URL copied'); };
    d.querySelector('.x').onclick = () => { assets = assets.filter(x => x.id !== a.id); renderAssets(); };
    grid.appendChild(d);
  });
  $('assetHint').textContent = assets.length ? `— ${assets.length} loaded` : '— drag images anywhere';
}
// drag-drop anywhere
['dragover', 'drop'].forEach(ev => document.addEventListener(ev, (e) => {
  e.preventDefault();
  if (ev === 'drop' && e.dataTransfer?.files) [...e.dataTransfer.files].forEach(addImageFile);
}));

// Pollinations image generation (free, no key)
$('imgBtn').onclick = () => $('imgOverlay').classList.add('show');
$('closeImg').onclick = () => $('imgOverlay').classList.remove('show');
$('genImg').onclick = async () => {
  const prompt = $('imgPrompt').value.trim();
  if (!prompt) return;
  const w = parseInt($('imgW').value) || 1024, h = parseInt($('imgH').value) || 576;
  const status = $('imgStatus'); status.style.display = 'block'; status.className = 'status-line';
  status.innerHTML = '<span class="spin"></span> Generating via Pollinations…';
  try {
    const seed = Math.floor(Math.random() * 1e6);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${w}&height=${h}&seed=${seed}&nologo=true`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Pollinations ' + res.status);
    const blob = await res.blob();
    const dataUrl = await blobToDataURL(blob);
    addAsset('gen-' + seed + '.jpg', dataUrl);
    status.className = 'status-line ok'; status.textContent = 'Image added to assets.';
    setTimeout(() => $('imgOverlay').classList.remove('show'), 700);
  } catch (e) {
    status.className = 'status-line bad'; status.textContent = 'Failed: ' + e.message;
  }
};

/* ----------------------------------------------------------------------------
   Render toolbar actions
---------------------------------------------------------------------------- */
$('reloadBtn').onclick = () => currentHTML && render(currentHTML);
$('openBtn').onclick = () => {
  if (!currentHTML) return;
  const blob = new Blob([currentHTML], { type: 'text/html' });
  window.open(URL.createObjectURL(blob), '_blank');
};
$('shotBtn').onclick = screenshot;
async function screenshot() {
  const frame = $('render');
  const doc = frame.contentDocument;
  if (!doc) { toast('Nothing to capture', 'bad'); return; }
  try {
    const w = frame.clientWidth, h = frame.clientHeight;
    const html = doc.documentElement.outerHTML;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${xmlEscapeDoc(html)}</foreignObject></svg>`;
    const img = new Image();
    const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error('external resources block capture')); img.src = svgUrl; });
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0);
    canvas.toBlob(b => { if (b) downloadBlob(b, 'coweb-screenshot.png'); else throw new Error('encode failed'); });
    toast('Screenshot saved', 'good');
  } catch (e) {
    toast('Screenshot needs same-origin assets. Opening render instead.', 'bad');
    $('openBtn').onclick();
  }
}
function xmlEscapeDoc(html) {
  // wrap serialized HTML so it is valid XML inside foreignObject
  return '<div xmlns="http://www.w3.org/1999/xhtml">' + html.replace(/<!DOCTYPE[^>]*>/i, '') + '</div>';
}

/* ----------------------------------------------------------------------------
   Code editor actions + export
---------------------------------------------------------------------------- */
$('applyCode').onclick = () => { currentHTML = $('code').value; snapshot('manual edit'); render(currentHTML); };
$('copyCode').onclick = () => { navigator.clipboard.writeText($('code').value); toast('Code copied', 'good'); };
$('exportBtn').onclick = exportZip;

function exportZip() {
  if (!currentHTML) { toast('Nothing to export', 'bad'); return; }
  const files = [{ name: 'index.html', data: strToU8(currentHTML) }];
  files.push({ name: 'README.txt', data: strToU8('Built with CoWeb — https://github.com/  \nOpen index.html in any browser.') });
  const zip = makeZip(files);
  downloadBlob(new Blob([zip], { type: 'application/zip' }), 'coweb-project.zip');
  toast('Exported coweb-project.zip', 'good');
}

/* ----------------------------------------------------------------------------
   Minimal ZIP writer (store, no compression) — zero dependency, offline
---------------------------------------------------------------------------- */
function strToU8(s) { return new TextEncoder().encode(s); }
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
  return t;
})();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files) {
  const chunks = [], central = []; let offset = 0;
  const u16 = (n) => [n & 0xFF, (n >>> 8) & 0xFF];
  const u32 = (n) => [n & 0xFF, (n >>> 8) & 0xFF, (n >>> 16) & 0xFF, (n >>> 24) & 0xFF];
  for (const f of files) {
    const name = strToU8(f.name), data = f.data, crc = crc32(data);
    const local = [0x50,0x4b,0x03,0x04, ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
    chunks.push(new Uint8Array(local), name, data);
    const cen = [0x50,0x4b,0x01,0x02, ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)];
    central.push(new Uint8Array(cen), name);
    offset += local.length + name.length + data.length;
  }
  const centralStart = offset;
  let centralSize = 0; central.forEach(c => centralSize += c.length);
  const end = [0x50,0x4b,0x05,0x06, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(centralSize), ...u32(centralStart), ...u16(0)];
  const all = [...chunks, ...central, new Uint8Array(end)];
  let total = 0; all.forEach(a => total += a.length);
  const out = new Uint8Array(total); let p = 0; all.forEach(a => { out.set(a, p); p += a.length; });
  return out;
}

/* ----------------------------------------------------------------------------
   Misc utils
---------------------------------------------------------------------------- */
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function blobToDataURL(blob) { return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); }); }
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function escapeAttr(s) { return escapeHtml(s).replace(/'/g, '&#39;'); }

/* ----------------------------------------------------------------------------
   Composer wiring
---------------------------------------------------------------------------- */
$('sendBtn').onclick = () => send();
$('input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});

/* ----------------------------------------------------------------------------
   Help + guided tour
---------------------------------------------------------------------------- */
const LS_TOUR = 'coweb.tourSeen';

const TOUR_STEPS = [
  { el: '#hud', title: 'Model status HUD', text: 'Shows your connected model, which layer is working, token count, and latency. Green dot means connected.', side: 'bottom' },
  { el: '#settingsBtn', title: 'Connect a model', text: 'Open Settings to choose Local Ollama (free, no key), OpenRouter (one key, cloud models), or any Custom API endpoint.', side: 'bottom' },
  { el: '#input', title: 'Describe your site', text: 'Type what you want and press Enter. Example: "a neon cyberpunk landing page for a coffee shop". The model builds it.', side: 'top' },
  { el: '#panelCenter', title: 'The live render', text: 'Your site appears here and runs exactly as written. No sandbox stripping styles. Toggle desktop / tablet / mobile up top.', side: 'left' },
  { el: '#pickBtn', title: 'Click-to-edit', text: 'Click Pick, then click any element in the render. Then just say "make that bigger" and CoWeb knows what you mean.', side: 'bottom' },
  { el: '#tabs', title: 'Code, Tokens, History, Audit', text: 'See the raw code, tune design tokens live, revert to any earlier version, or score accessibility and SEO.', side: 'left' },
  { el: '#skillsBtn', title: 'Skills', text: 'Toggle expert modules (SEO, design, copywriting, and more). The model applies that expertise automatically. Stack them, or write your own.', side: 'bottom' },
  { el: '#styleBtn', title: 'Signature Style', text: 'Upload screenshots of your past work. A vision model extracts your design DNA so every new build carries your signature look. Store it in your own server.', side: 'bottom' },
  { el: '#healToggle', title: 'Self-healing', text: 'When on, CoWeb catches render errors and asks the model to fix them automatically. If it does not render, it is not done.', side: 'top' },
  { el: '#themeBtn', title: 'Light or dark', text: 'Switch themes anytime. That is the whole tour. Press Help to see it again. Now go build something.', side: 'bottom' },
];
let tourIdx = 0;

function openHelp() { $('helpOverlay').classList.add('show'); }
function closeHelp() { $('helpOverlay').classList.remove('show'); }
$('helpBtn').onclick = openHelp;
$('closeHelp').onclick = closeHelp;
$('helpDocsBtn').onclick = () => window.open('docs/USAGE.md', '_blank');
$('startTourBtn').onclick = () => { closeHelp(); startTour(); };

function startTour() {
  tourIdx = 0;
  $('tourBackdrop').classList.add('show');
  $('tourDots').innerHTML = TOUR_STEPS.map(() => '<i></i>').join('');
  showTourStep();
  window.addEventListener('resize', positionTour);
}
function endTour() {
  $('tourBackdrop').classList.remove('show');
  localStorage.setItem(LS_TOUR, '1');
  window.removeEventListener('resize', positionTour);
}
function showTourStep() {
  const step = TOUR_STEPS[tourIdx];
  $('tourNum').textContent = tourIdx + 1;
  $('tourTitle').textContent = step.title;
  $('tourText').textContent = step.text;
  els('#tourDots i').forEach((d, i) => d.classList.toggle('on', i === tourIdx));
  $('tourPrev').style.visibility = tourIdx === 0 ? 'hidden' : 'visible';
  $('tourNext').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Done' : 'Next';
  positionTour();
}
function positionTour() {
  const step = TOUR_STEPS[tourIdx];
  const target = $(step.el.slice(1)) || document.querySelector(step.el);
  if (!target) { nextTour(); return; }
  const r = target.getBoundingClientRect();
  const pad = 6;
  const hole = $('tourHole');
  hole.style.left = (r.left - pad) + 'px';
  hole.style.top = (r.top - pad) + 'px';
  hole.style.width = (r.width + pad * 2) + 'px';
  hole.style.height = (r.height + pad * 2) + 'px';
  // place the popover on the requested side, clamped to viewport
  const pop = $('tourPop');
  const pw = 300, ph = pop.offsetHeight || 150, gap = 16;
  let left, top;
  if (step.side === 'bottom') { left = r.left; top = r.bottom + gap; }
  else if (step.side === 'top') { left = r.left; top = r.top - ph - gap; }
  else if (step.side === 'left') { left = r.left - pw - gap; top = r.top; }
  else { left = r.right + gap; top = r.top; }
  left = Math.max(12, Math.min(left, window.innerWidth - pw - 12));
  top = Math.max(12, Math.min(top, window.innerHeight - ph - 12));
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}
function nextTour() { if (tourIdx >= TOUR_STEPS.length - 1) { endTour(); } else { tourIdx++; showTourStep(); } }
function prevTour() { if (tourIdx > 0) { tourIdx--; showTourStep(); } }
$('tourNext').onclick = nextTour;
$('tourPrev').onclick = prevTour;
$('tourSkip').onclick = endTour;

/* ----------------------------------------------------------------------------
   Boot — auto-detect a local Ollama so first run "just works"
---------------------------------------------------------------------------- */
(async function boot() {
  renderCheckpoints();
  renderAssets();
  renderSkillChips();
  if (typeof initStyleUI === 'function') initStyleUI();
  // If we're returning from an OpenRouter OAuth redirect, finish that first.
  if (handleOAuthCallback()) return;
  addMsg('system', 'Welcome to CoWeb. Detecting a local model…');
  try {
    await loadModels();
    setConnected(true);
    saveConfig();
    addMsg('system', `Connected to ${providerLabel()}. Describe a website to build it. Try: "a neon cyberpunk landing page for a coffee shop".`);
  } catch (e) {
    setConnected(false);
    addMsg('system', 'No model connected yet. Open Settings to connect Ollama (local, no key) or paste an OpenRouter key.');
  }
  // First-time visitors get the tour automatically; afterwards it's on the Help button.
  if (!localStorage.getItem(LS_TOUR)) {
    setTimeout(startTour, 700);
  }
})();
