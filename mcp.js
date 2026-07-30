/* ============================================================================
   CoWeb MCP client — secure local Streamable HTTP discovery and creative context.

   This v0.2 client intentionally accepts loopback servers only. It discovers MCP
   tools/resources, lets the user explicitly choose trusted tools and context,
   and injects only selected text resources into builds. Model-driven arbitrary
   tool execution remains off until a visible confirmation loop ships.
   ========================================================================== */
'use strict';

const LS_MCP = 'coweb.mcpServers.v1';
const MCP_VERSION = '2025-06-18';
const DEFAULT_MCP_SERVER = {
  id: 'creative-library',
  name: 'Creative Library',
  url: 'http://localhost:4400/mcp',
  enabled: true,
  enabledTools: ['library_search', 'library_get'],
  selectedResources: [],
};

let mcpServers = loadMcpServers();
let mcpRequestId = 1;
let mcpDraftImages = [];
const mcpRuntime = new Map();
const mcpResourceCache = new Map();

function normalizeMcpServer(input, index = 0) {
  const id = String(input?.id || `mcp-${Date.now().toString(36)}-${index}`).replace(/[^a-z0-9_-]/gi, '-').slice(0, 80);
  return {
    id,
    name: String(input?.name || 'Local MCP Server').trim().slice(0, 100),
    url: String(input?.url || '').trim().replace(/\/+$/, ''),
    enabled: input?.enabled !== false,
    enabledTools: Array.isArray(input?.enabledTools) ? [...new Set(input.enabledTools.map(String))] : [],
    selectedResources: Array.isArray(input?.selectedResources) ? [...new Set(input.selectedResources.map(String))] : [],
  };
}

function loadMcpServers() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LS_MCP) || '[]');
    if (Array.isArray(parsed) && parsed.length) return parsed.map(normalizeMcpServer);
  } catch {}
  return [structuredClone(DEFAULT_MCP_SERVER)];
}

function saveMcpServers() {
  localStorage.setItem(LS_MCP, JSON.stringify(mcpServers));
  renderMcpBadge();
}

function mcpServerById(id) {
  return mcpServers.find((server) => server.id === id);
}

function isLoopbackMcpUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol)
      && ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname);
  } catch {
    return false;
  }
}

function mcpStatus(text, kind = '') {
  const status = $('mcpStatus');
  if (!status) return;
  status.style.display = 'block';
  status.className = 'status-line' + (kind ? ` ${kind}` : '');
  status.textContent = text;
}

function decodeMcpResponseText(text, contentType, requestId) {
  if (!text) return null;
  if (!String(contentType).includes('text/event-stream')) return JSON.parse(text);
  const events = [];
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block.split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('\n');
    if (!data) continue;
    try { events.push(JSON.parse(data)); } catch {}
  }
  return events.find((message) => message.id === requestId) || events.at(-1) || null;
}

async function mcpRequest(server, method, params = {}, { notification = false, timeoutMs = 12000 } = {}) {
  if (!isLoopbackMcpUrl(server.url)) throw new Error('This preview only connects to localhost MCP servers.');
  let runtime = mcpRuntime.get(server.id);
  if (!runtime) {
    runtime = { status: 'idle', protocolVersion: MCP_VERSION, sessionId: '', tools: [], resources: [], error: '' };
    mcpRuntime.set(server.id, runtime);
  }
  const id = notification ? undefined : mcpRequestId++;
  const message = { jsonrpc: '2.0', method };
  if (!notification) message.id = id;
  if (params && Object.keys(params).length) message.params = params;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (method !== 'initialize') headers['MCP-Protocol-Version'] = runtime.protocolVersion || MCP_VERSION;
  if (runtime.sessionId) headers['Mcp-Session-Id'] = runtime.sessionId;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(server.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(message),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw new Error(`MCP request timed out after ${Math.round(timeoutMs / 1000)} seconds`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
  const sessionId = response.headers.get('mcp-session-id');
  if (sessionId) runtime.sessionId = sessionId;
  if (notification && response.status === 202) return null;
  const text = await response.text();
  if (!response.ok) throw new Error((text && text.slice(0, 300)) || `MCP server returned ${response.status}`);
  if (!text) return null;
  const payload = decodeMcpResponseText(text, response.headers.get('content-type'), id);
  if (payload?.error) throw new Error(payload.error.message || 'MCP protocol error');
  return payload?.result;
}

async function connectMcpServer(server, { silent = false } = {}) {
  let runtime = mcpRuntime.get(server.id);
  if (!runtime) {
    runtime = { status: 'idle', protocolVersion: MCP_VERSION, sessionId: '', tools: [], resources: [], error: '' };
    mcpRuntime.set(server.id, runtime);
  }
  runtime.status = 'connecting';
  runtime.error = '';
  renderMcpServers();
  try {
    const initialized = await mcpRequest(server, 'initialize', {
      protocolVersion: MCP_VERSION,
      capabilities: {},
      clientInfo: { name: 'coweb', title: 'CoWeb', version: '0.2.0' },
    });
    runtime.protocolVersion = initialized?.protocolVersion || MCP_VERSION;
    runtime.serverInfo = initialized?.serverInfo || {};
    await mcpRequest(server, 'notifications/initialized', {}, { notification: true });
    const [toolResult, resourceResult] = await Promise.all([
      mcpRequest(server, 'tools/list'),
      mcpRequest(server, 'resources/list'),
    ]);
    runtime.tools = Array.isArray(toolResult?.tools) ? toolResult.tools : [];
    runtime.resources = Array.isArray(resourceResult?.resources) ? resourceResult.resources : [];
    runtime.status = 'ready';
    await loadSelectedMcpResources(server);
    if (!silent) mcpStatus(`Connected to ${server.name}: ${runtime.tools.length} tool(s), ${runtime.resources.length} resource(s).`, 'ok');
    renderMcpServers();
    renderMcpBadge();
    return runtime;
  } catch (error) {
    runtime.status = 'error';
    runtime.error = error.message;
    if (!silent) mcpStatus(`${server.name}: ${error.message}`, 'bad');
    renderMcpServers();
    renderMcpBadge();
    throw error;
  }
}

async function readMcpResource(server, uri) {
  const result = await mcpRequest(server, 'resources/read', { uri });
  const text = (result?.contents || [])
    .filter((content) => typeof content.text === 'string')
    .map((content) => content.text)
    .join('\n\n')
    .slice(0, 20_000);
  mcpResourceCache.set(`${server.id}|${uri}`, text);
  return text;
}

async function loadSelectedMcpResources(server) {
  const runtime = mcpRuntime.get(server.id);
  if (!runtime || runtime.status !== 'ready') return;
  const available = new Set(runtime.resources.map((resource) => resource.uri));
  server.selectedResources = server.selectedResources.filter((uri) => available.has(uri));
  await Promise.all(server.selectedResources.map(async (uri) => {
    try { await readMcpResource(server, uri); } catch { mcpResourceCache.delete(`${server.id}|${uri}`); }
  }));
  saveMcpServers();
}

function mcpContextPrompt() {
  const parts = [];
  let total = 0;
  for (const server of mcpServers.filter((entry) => entry.enabled)) {
    const runtime = mcpRuntime.get(server.id);
    for (const uri of server.selectedResources) {
      const text = mcpResourceCache.get(`${server.id}|${uri}`);
      if (!text) continue;
      const resource = runtime?.resources?.find((entry) => entry.uri === uri);
      const block = `### ${resource?.title || resource?.name || uri}\nSource: ${server.name}\n${text}`;
      if (total + block.length > 32_000) break;
      parts.push(block);
      total += block.length;
    }
  }
  if (!parts.length) return '';
  return `MCP CREATIVE CONTEXT — the user explicitly selected these private local resources. Use them as design and brand guidance. Do not invent facts not present in them.\n\n${parts.join('\n\n')}`;
}

function renderMcpBadge() {
  const button = $('mcpBtn');
  if (!button) return;
  const selected = mcpServers.reduce((count, server) => count + (server.enabled ? server.selectedResources.length : 0), 0);
  const connected = mcpServers.some((server) => mcpRuntime.get(server.id)?.status === 'ready');
  button.textContent = selected ? `MCP: ${selected}` : 'MCP';
  button.classList.toggle('active', selected > 0 || connected);
}

function mcpRuntimeLabel(runtime) {
  if (!runtime || runtime.status === 'idle') return 'not connected';
  if (runtime.status === 'connecting') return 'connecting…';
  if (runtime.status === 'ready') return `${runtime.tools.length} tools · ${runtime.resources.length} resources`;
  return runtime.error || 'connection failed';
}

function renderMcpServers() {
  const root = $('mcpServerList');
  if (!root) return;
  root.innerHTML = '';
  for (const server of mcpServers) {
    const runtime = mcpRuntime.get(server.id);
    const card = document.createElement('div');
    card.className = 'mcp-card' + (runtime?.status === 'ready' ? ' on' : '');
    const canRemove = server.id !== 'creative-library';
    card.innerHTML = `
      <div class="mcp-card-head">
        <div class="info"><b>${escapeHtml(server.name)}</b><span>${escapeHtml(server.url)}</span><span class="${runtime?.status === 'error' ? 'fail' : ''}">${escapeHtml(mcpRuntimeLabel(runtime))}</span></div>
        <button class="btn connect" style="padding:5px 9px;">Connect</button>
        <button class="toggle enabled ${server.enabled ? 'on' : ''}" title="Enable this MCP server"></button>
        ${canRemove ? '<button class="del remove" title="Remove server">&times;</button>' : ''}
      </div>
      <div class="mcp-discovery"></div>`;
    card.querySelector('.connect').onclick = () => connectMcpServer(server).catch(() => {});
    card.querySelector('.enabled').onclick = () => {
      server.enabled = !server.enabled;
      saveMcpServers();
      renderMcpServers();
      if (server.enabled) connectMcpServer(server).catch(() => {});
    };
    const remove = card.querySelector('.remove');
    if (remove) remove.onclick = () => {
      mcpServers = mcpServers.filter((entry) => entry.id !== server.id);
      mcpRuntime.delete(server.id);
      for (const key of [...mcpResourceCache.keys()]) if (key.startsWith(`${server.id}|`)) mcpResourceCache.delete(key);
      saveMcpServers();
      renderMcpServers();
    };

    const discovery = card.querySelector('.mcp-discovery');
    if (runtime?.status === 'ready') {
      const tools = runtime.tools.map((tool) => {
        const checked = server.enabledTools.includes(tool.name) ? 'checked' : '';
        return `<label class="mcp-choice" title="${escapeAttr(tool.description || '')}"><input type="checkbox" data-tool="${escapeAttr(tool.name)}" ${checked}> ${escapeHtml(tool.title || tool.name)}</label>`;
      }).join('');
      const resources = runtime.resources.length
        ? runtime.resources.map((resource) => {
          const checked = server.selectedResources.includes(resource.uri) ? 'checked' : '';
          return `<label class="mcp-choice"><input type="checkbox" data-resource="${escapeAttr(resource.uri)}" ${checked}> <span><b>${escapeHtml(resource.title || resource.name || resource.uri)}</b><small>${escapeHtml(resource.description || resource.uri)}</small></span></label>`;
        }).join('')
        : '<div class="hint">No resources stored yet.</div>';
      discovery.innerHTML = `
        <div class="mcp-section"><b>Trusted tools</b><div class="hint">Choose tools you trust. Automatic model-driven calls stay off in this preview; library saving below uses an explicit user action.</div><div class="mcp-grid">${tools || '<span class="hint">No tools advertised.</span>'}</div></div>
        <div class="mcp-section"><b>Use these resources in builds</b><div class="hint">Only checked text resources are placed in the model context.</div><div class="mcp-resource-list">${resources}</div></div>`;
      discovery.querySelectorAll('[data-tool]').forEach((input) => input.onchange = () => {
        const set = new Set(server.enabledTools);
        if (input.checked) set.add(input.dataset.tool); else set.delete(input.dataset.tool);
        server.enabledTools = [...set];
        saveMcpServers();
      });
      discovery.querySelectorAll('[data-resource]').forEach((input) => input.onchange = async () => {
        const set = new Set(server.selectedResources);
        if (input.checked) set.add(input.dataset.resource); else set.delete(input.dataset.resource);
        server.selectedResources = [...set];
        if (input.checked) {
          try { await readMcpResource(server, input.dataset.resource); }
          catch (error) { input.checked = false; set.delete(input.dataset.resource); server.selectedResources = [...set]; mcpStatus(error.message, 'bad'); }
        } else {
          mcpResourceCache.delete(`${server.id}|${input.dataset.resource}`);
        }
        saveMcpServers();
        renderMcpBadge();
      });
    } else if (runtime?.status === 'error') {
      discovery.innerHTML = `<div class="status-line bad">${escapeHtml(runtime.error)}</div>`;
    }
    root.appendChild(card);
  }
}

function renderMcpDraftImages() {
  const root = $('mcpDraftImages');
  if (!root) return;
  root.innerHTML = mcpDraftImages.map((image, index) => `<div class="asset"><img src="${image}" alt=""><button class="x" data-index="${index}">×</button></div>`).join('');
  root.querySelectorAll('.x').forEach((button) => button.onclick = () => {
    mcpDraftImages.splice(Number(button.dataset.index), 1);
    renderMcpDraftImages();
  });
}

async function saveCreativeLibraryItem() {
  const server = mcpServerById('creative-library') || mcpServers.find((entry) => mcpRuntime.get(entry.id)?.tools.some((tool) => tool.name === 'library_upsert'));
  if (!server) return mcpStatus('Add or restore a Creative Library MCP server first.', 'bad');
  let runtime = mcpRuntime.get(server.id);
  if (runtime?.status !== 'ready') {
    try { runtime = await connectMcpServer(server, { silent: true }); }
    catch (error) { return mcpStatus(`Start the Creative Library first: ${error.message}`, 'bad'); }
  }
  if (!server.enabledTools.includes('library_upsert')) {
    server.enabledTools.push('library_upsert');
    saveMcpServers();
  }
  const name = $('mcpItemName').value.trim();
  if (!name) return mcpStatus('Name the creative library item.', 'bad');
  const args = {
    type: $('mcpItemType').value,
    name,
    description: $('mcpItemDescription').value.trim(),
    content: $('mcpItemContent').value.trim(),
    sourceUrl: $('mcpItemUrl').value.trim(),
    tags: $('mcpItemTags').value.split(',').map((tag) => tag.trim()).filter(Boolean),
    images: [...mcpDraftImages],
  };
  mcpStatus(`Saving “${name}” to your local Creative Library…`);
  try {
    const result = await mcpRequest(server, 'tools/call', { name: 'library_upsert', arguments: args });
    if (result?.isError) throw new Error(result.content?.[0]?.text || 'Creative Library rejected the item');
    const item = result?.structuredContent;
    $('mcpItemName').value = '';
    $('mcpItemDescription').value = '';
    $('mcpItemContent').value = '';
    $('mcpItemUrl').value = '';
    $('mcpItemTags').value = '';
    mcpDraftImages = [];
    renderMcpDraftImages();
    await connectMcpServer(server, { silent: true });
    const uri = item?.id ? `coweb://library/${encodeURIComponent(item.id)}` : '';
    if (uri && runtime.resources.some((resource) => resource.uri === uri)) {
      server.selectedResources = [...new Set([...server.selectedResources, uri])];
      await readMcpResource(server, uri);
      saveMcpServers();
    }
    renderMcpServers();
    mcpStatus(`Saved “${name}” locally and selected it for builds.`, 'ok');
  } catch (error) {
    mcpStatus(`Save failed: ${error.message}`, 'bad');
  }
}

function addMcpServer() {
  const name = $('newMcpName').value.trim();
  const url = $('newMcpUrl').value.trim().replace(/\/+$/, '');
  if (!name || !url) return mcpStatus('Server name and MCP endpoint URL are required.', 'bad');
  if (!isLoopbackMcpUrl(url)) return mcpStatus('For safety, CoWeb v0.2 accepts localhost MCP URLs only.', 'bad');
  if (mcpServers.some((server) => server.url === url)) return mcpStatus('That MCP endpoint is already configured.', 'bad');
  const server = normalizeMcpServer({ name, url, enabled: true }, mcpServers.length);
  mcpServers.push(server);
  $('newMcpName').value = '';
  $('newMcpUrl').value = '';
  saveMcpServers();
  renderMcpServers();
  connectMcpServer(server).catch(() => {});
}

function openMcp() {
  renderMcpServers();
  renderMcpDraftImages();
  $('mcpOverlay').classList.add('show');
}

function closeMcp() {
  $('mcpOverlay').classList.remove('show');
}

function exportMcpConfig() {
  const safe = mcpServers.map(({ id, name, url, enabled, enabledTools, selectedResources }) => ({ id, name, url, enabled, enabledTools, selectedResources }));
  downloadBlob(new Blob([JSON.stringify({ version: 1, servers: safe }, null, 2)], { type: 'application/json' }), 'coweb-mcp.json');
}

async function importMcpConfig(file) {
  const parsed = JSON.parse(await file.text());
  if (!parsed || !Array.isArray(parsed.servers)) throw new Error('No MCP servers found in this file');
  const imported = parsed.servers.map(normalizeMcpServer);
  if (imported.some((server) => !isLoopbackMcpUrl(server.url))) throw new Error('Imported MCP servers must use localhost URLs in this preview');
  mcpServers = imported.length ? imported : [structuredClone(DEFAULT_MCP_SERVER)];
  mcpRuntime.clear();
  mcpResourceCache.clear();
  saveMcpServers();
  renderMcpServers();
  await Promise.allSettled(mcpServers.filter((server) => server.enabled).map((server) => connectMcpServer(server, { silent: true })));
}

function initMcpUI() {
  $('mcpBtn').onclick = openMcp;
  $('closeMcp').onclick = closeMcp;
  $('closeMcp2').onclick = closeMcp;
  $('addMcpServer').onclick = addMcpServer;
  $('saveMcpItem').onclick = saveCreativeLibraryItem;
  $('mcpImageBtn').onclick = () => $('mcpImageFile').click();
  $('mcpImageFile').onchange = (event) => {
    [...event.target.files].slice(0, 12 - mcpDraftImages.length).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => { mcpDraftImages.push(reader.result); renderMcpDraftImages(); };
      reader.readAsDataURL(file);
    });
    event.target.value = '';
  };
  $('exportMcp').onclick = exportMcpConfig;
  $('importMcp').onclick = () => $('importMcpFile').click();
  $('importMcpFile').onchange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try { await importMcpConfig(file); mcpStatus('MCP configuration imported.', 'ok'); }
    catch (error) { mcpStatus(`Import failed: ${error.message}`, 'bad'); }
    event.target.value = '';
  };

  const styleServer = localStorage.getItem('coweb.styleServer');
  const creative = mcpServerById('creative-library');
  if (styleServer && creative && creative.url === DEFAULT_MCP_SERVER.url) {
    creative.url = styleServer.replace(/\/+$/, '') + '/mcp';
    saveMcpServers();
  }
  renderMcpServers();
  renderMcpBadge();
  setTimeout(() => {
    for (const server of mcpServers.filter((entry) => entry.enabled)) {
      connectMcpServer(server, { silent: true }).catch(() => {});
    }
  }, 500);
}
