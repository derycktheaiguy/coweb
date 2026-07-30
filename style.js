/* ============================================================================
   CoWeb Style Profiles — a designer's "signature look" as a reusable asset.
   Upload screenshots of past work; a vision model extracts the design DNA
   (palette, type, spacing, mood); that becomes a named profile you can turn on
   so every new build carries your signature style.
   Profiles live in localStorage and/or a Style Server (see style-server/).
   ========================================================================== */
'use strict';

const LS_STYLE = 'coweb.styleProfiles.v1';

let styleProfiles = loadStyleProfiles();   // [{id,name,notes,images:[dataUrl],spec,source}]
let activeProfileId = localStorage.getItem('coweb.activeProfile') || '';

function loadStyleProfiles() {
  try { const raw = localStorage.getItem(LS_STYLE); if (raw) return JSON.parse(raw); } catch {}
  return [];
}
function saveStyleProfiles() {
  localStorage.setItem(LS_STYLE, JSON.stringify(styleProfiles));
  localStorage.setItem('coweb.activeProfile', activeProfileId || '');
}
function activeProfile() { return styleProfiles.find(p => p.id === activeProfileId) || null; }

/* The instruction fragment injected into a build when a profile is active. */
function styleProfilePrompt() {
  const p = activeProfile();
  if (!p || !p.spec) return '';
  return `SIGNATURE STYLE — this build must match the designer's signature look. Apply this design DNA precisely (palette, typography, spacing, components, mood):\n${p.spec}${p.notes ? `\nDesigner notes: ${p.notes}` : ''}`;
}

/* ----------------------------------------------------------------------------
   Vision extraction — send a screenshot to the configured vision model.
   Requires apiUrl/apiHeaders from app.js and a vision-capable model.
---------------------------------------------------------------------------- */
async function extractDesignFromImage(dataUrl) {
  const visionModel = (config.layers.vision && config.layers.vision.model)
    || config.layers.reasoning.model || (availableModels[0] && availableModels[0].id);
  if (!visionModel) throw new Error('No model configured for vision.');
  const body = {
    model: visionModel,
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text:
`You are a senior brand designer. Study this website screenshot and extract its DESIGN DNA so another designer could reproduce the same signature look on a different site. Report, concisely:
- Palette: the main colors as hex (background, text, primary, accent).
- Typography: serif vs sans, weight, letter-spacing, heading style.
- Components: button shape/corners, spacing rhythm, borders, shadows.
- Layout: alignment, density, use of whitespace.
- Mood: 3-5 adjectives.
Output as short labeled lines, no preamble.` },
        { type: 'image_url', image_url: { url: dataUrl } },
      ],
    }],
    stream: false,
    max_tokens: 500,
    temperature: 0.2,
  };
  const res = await fetch(apiUrl('/chat/completions'), {
    method: 'POST', headers: apiHeaders(), body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('Vision model error ' + res.status + '. Is the model vision-capable?');
  const json = await res.json();
  return (json.choices?.[0]?.message?.content || '').trim();
}

/* Merge multiple per-image specs into one coherent signature via a text model. */
async function synthesizeProfileSpec(name, perImageSpecs) {
  if (perImageSpecs.length === 1) return perImageSpecs[0];
  const model = config.layers.reasoning.model || (availableModels[0] && availableModels[0].id);
  const body = {
    model,
    messages: [
      { role: 'system', content: 'You distill multiple design analyses into ONE consistent signature style spec. Keep concrete values (hex, fonts, spacing). Resolve conflicts toward the most common choice. Output short labeled lines only.' },
      { role: 'user', content: `These are design analyses of several sites by the same designer "${name}". Distill their consistent signature into one spec:\n\n${perImageSpecs.map((s, i) => `--- Sample ${i + 1} ---\n${s}`).join('\n\n')}` },
    ],
    stream: false, max_tokens: 500, temperature: 0.3,
  };
  const res = await fetch(apiUrl('/chat/completions'), { method: 'POST', headers: apiHeaders(), body: JSON.stringify(body) });
  if (!res.ok) return perImageSpecs.join('\n\n');
  const json = await res.json();
  return (json.choices?.[0]?.message?.content || perImageSpecs.join('\n\n')).trim();
}

/* ----------------------------------------------------------------------------
   UI
---------------------------------------------------------------------------- */
let draftImages = [];   // dataUrls staged for a new/edited profile

function openStyle() { renderProfileList(); $('styleOverlay').classList.add('show'); }
function closeStyle() { $('styleOverlay').classList.remove('show'); }

function renderProfileList() {
  const list = $('profileList');
  if (!styleProfiles.length) {
    list.innerHTML = '<div class="hint">No style profiles yet. Create one below from screenshots of your past work.</div>';
  } else {
    list.innerHTML = '';
    for (const p of styleProfiles) {
      const active = p.id === activeProfileId;
      const card = document.createElement('div');
      card.className = 'profile-card' + (active ? ' on' : '');
      card.innerHTML = `
        <div class="thumbs">${(p.images || []).slice(0, 4).map(u => `<img src="${u}" alt="">`).join('')}</div>
        <div class="info"><b>${escapeHtml(p.name)}</b><span>${(p.images || []).length} sample(s)${p.source === 'server' ? ' · from server' : ''}</span></div>
        <button class="btn view" title="View / edit design DNA">Spec</button>
        <button class="toggle ${active ? 'on' : ''}" title="Activate this signature style"></button>
        <button class="del" title="Delete profile">&times;</button>`;
      card.querySelector('.toggle').onclick = () => {
        activeProfileId = active ? '' : p.id; saveStyleProfiles(); renderProfileList(); renderStyleBadge();
        toast(active ? 'Signature style off' : `Signature: ${p.name}`, 'good');
      };
      card.querySelector('.view').onclick = () => showSpec(p);
      card.querySelector('.del').onclick = () => {
        styleProfiles = styleProfiles.filter(x => x.id !== p.id);
        if (activeProfileId === p.id) activeProfileId = '';
        saveStyleProfiles(); renderProfileList(); renderStyleBadge();
      };
      list.appendChild(card);
    }
  }
}

function showSpec(p) {
  $('specTitle').textContent = p.name;
  $('specText').value = p.spec || '';
  $('specNotes').value = p.notes || '';
  $('specModal').dataset.id = p.id;
  $('specOverlay').classList.add('show');
}
function saveSpecEdits() {
  const id = $('specModal').dataset.id;
  const p = styleProfiles.find(x => x.id === id);
  if (p) { p.spec = $('specText').value.trim(); p.notes = $('specNotes').value.trim(); saveStyleProfiles(); toast('Style spec updated', 'good'); }
  $('specOverlay').classList.remove('show');
}

function renderDraftThumbs() {
  const wrap = $('draftThumbs');
  wrap.innerHTML = draftImages.map((u, i) => `<div class="asset"><img src="${u}" alt=""><button class="x" data-i="${i}">×</button></div>`).join('');
  els('#draftThumbs .x').forEach(b => b.onclick = () => { draftImages.splice(+b.dataset.i, 1); renderDraftThumbs(); });
}

async function createProfileFromDraft() {
  const name = $('profileName').value.trim();
  if (!name) { toast('Name your style profile', 'bad'); return; }
  if (!draftImages.length) { toast('Add at least one screenshot', 'bad'); return; }
  const status = $('styleStatus'); status.style.display = 'block'; status.className = 'status-line';
  try {
    const specs = [];
    for (let i = 0; i < draftImages.length; i++) {
      status.innerHTML = `<span class="spin"></span> Vision analyzing sample ${i + 1}/${draftImages.length}…`;
      specs.push(await extractDesignFromImage(draftImages[i]));
    }
    status.innerHTML = '<span class="spin"></span> Distilling signature style…';
    const spec = await synthesizeProfileSpec(name, specs);
    const profile = { id: 'sp-' + Date.now().toString(36), name, notes: '', images: [...draftImages], spec, source: 'local' };
    styleProfiles.push(profile);
    activeProfileId = profile.id;
    saveStyleProfiles();
    draftImages = []; $('profileName').value = ''; renderDraftThumbs(); renderProfileList(); renderStyleBadge();
    status.className = 'status-line ok'; status.textContent = `Created "${name}" and set as active signature.`;
    toast('Signature style ready: ' + name, 'good');
  } catch (e) {
    status.className = 'status-line bad'; status.textContent = 'Failed: ' + e.message;
  }
}

/* A small badge in the topbar shows the active signature. */
function renderStyleBadge() {
  const b = $('styleBtn');
  const p = activeProfile();
  b.textContent = p ? `Style: ${p.name}` : 'Style';
  b.classList.toggle('active', !!p);
}

/* ----------------------------------------------------------------------------
   Optional Style Server (Docker) — pull/push profiles from a local service.
---------------------------------------------------------------------------- */
async function syncFromServer() {
  const url = ($('styleServerUrl').value || '').trim().replace(/\/+$/, '');
  if (!url) { toast('Enter your Style Server URL', 'bad'); return; }
  localStorage.setItem('coweb.styleServer', url);
  const status = $('styleStatus'); status.style.display = 'block'; status.className = 'status-line';
  status.innerHTML = '<span class="spin"></span> Fetching profiles from ' + url + '…';
  try {
    const res = await fetch(url + '/profiles');
    if (!res.ok) throw new Error('server ' + res.status);
    const remote = await res.json();
    let added = 0;
    for (const rp of remote) {
      rp.source = 'server';
      const idx = styleProfiles.findIndex(x => x.id === rp.id);
      if (idx >= 0) styleProfiles[idx] = rp; else { styleProfiles.push(rp); added++; }
    }
    saveStyleProfiles(); renderProfileList();
    status.className = 'status-line ok'; status.textContent = `Synced ${remote.length} profile(s) from server (${added} new).`;
  } catch (e) {
    status.className = 'status-line bad'; status.textContent = 'Style Server unreachable: ' + e.message;
  }
}
async function pushToServer() {
  const url = ($('styleServerUrl').value || '').trim().replace(/\/+$/, '');
  if (!url) { toast('Enter your Style Server URL', 'bad'); return; }
  const p = activeProfile();
  if (!p) { toast('Activate a profile to push', 'bad'); return; }
  const status = $('styleStatus'); status.style.display = 'block'; status.className = 'status-line';
  status.innerHTML = '<span class="spin"></span> Pushing "' + p.name + '" to server…';
  try {
    const res = await fetch(url + '/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
    if (!res.ok) throw new Error('server ' + res.status);
    status.className = 'status-line ok'; status.textContent = 'Pushed to Style Server.';
  } catch (e) {
    status.className = 'status-line bad'; status.textContent = 'Push failed: ' + e.message;
  }
}

/* Wiring (deferred until DOM ready via app.js boot calling initStyleUI). */
function initStyleUI() {
  $('styleBtn').onclick = openStyle;
  $('closeStyle').onclick = closeStyle;
  $('styleUploadBtn').onclick = () => $('styleFile').click();
  $('styleFile').onchange = (e) => {
    [...e.target.files].forEach(f => {
      if (!f.type.startsWith('image/')) return;
      const r = new FileReader(); r.onload = () => { draftImages.push(r.result); renderDraftThumbs(); }; r.readAsDataURL(f);
    });
    e.target.value = '';
  };
  $('createProfile').onclick = createProfileFromDraft;
  $('saveSpec').onclick = saveSpecEdits;
  $('closeSpec').onclick = () => $('specOverlay').classList.remove('show');
  $('syncServer').onclick = syncFromServer;
  $('pushServer').onclick = pushToServer;
  $('exportProfiles').onclick = () => downloadBlob(new Blob([JSON.stringify(styleProfiles, null, 2)], { type: 'application/json' }), 'coweb-style-profiles.json');
  $('importProfilesBtn').onclick = () => $('importProfilesFile').click();
  $('importProfilesFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const data = JSON.parse(await f.text()); if (Array.isArray(data)) { styleProfiles = data; saveStyleProfiles(); renderProfileList(); toast('Profiles imported', 'good'); } }
    catch { toast('Invalid profiles JSON', 'bad'); }
    e.target.value = '';
  };
  const savedUrl = localStorage.getItem('coweb.styleServer'); if (savedUrl) $('styleServerUrl').value = savedUrl;
  renderStyleBadge();
}
