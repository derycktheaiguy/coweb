#!/usr/bin/env node
/**
 * CoWeb Creative Library MCP Server
 *
 * A zero-dependency, local-first Model Context Protocol server for the design
 * knowledge that makes a developer's work recognizable: signature styles,
 * reference sites, brand kits, animation recipes, and reusable patterns.
 *
 * It exposes the MCP 2025-06-18 Streamable HTTP endpoint at /mcp and keeps the
 * original /profiles REST API so existing CoWeb Signature Style installs remain
 * compatible.
 */
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MCP_PROTOCOL_VERSION = '2025-06-18';
export const SUPPORTED_PROTOCOL_VERSIONS = new Set([MCP_PROTOCOL_VERSION, '2025-03-26']);
export const LIBRARY_TYPES = new Set([
  'style-profile',
  'reference-site',
  'brand-kit',
  'animation-recipe',
  'design-pattern',
  'component',
  'copy-voice',
  'other',
]);

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const DEFAULT_DATA_DIR = join(ROOT, 'data');
const MAX_BODY_BYTES = 25 * 1024 * 1024;
const MAX_TEXT_LENGTH = 100_000;
const MAX_DATA_BYTES = 1_000_000;
const MAX_IMAGES = 12;
const MAX_ITEMS = 2_000;
const TOOL_WINDOW_MS = 60_000;
const TOOL_WINDOW_LIMIT = 180;

function cleanString(value, max = MAX_TEXT_LENGTH) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cloneJson(value) {
  if (value === undefined) return {};
  const encoded = JSON.stringify(value);
  if (encoded.length > MAX_DATA_BYTES) throw new Error('item data is too large');
  return JSON.parse(encoded);
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return [...new Set(tags.map((tag) => cleanString(tag, 50)).filter(Boolean))].slice(0, 30);
}

function normalizeImages(images) {
  if (!Array.isArray(images)) return [];
  const result = images.slice(0, MAX_IMAGES).map((image) => cleanString(image, MAX_BODY_BYTES));
  let bytes = 0;
  for (const image of result) {
    if (!/^data:image\/[a-z0-9.+-]+;base64,/i.test(image)) {
      throw new Error('images must be base64 data URLs');
    }
    bytes += image.length;
  }
  if (bytes > MAX_BODY_BYTES - 1024) throw new Error('combined images are too large');
  return result;
}

function normalizeSourceUrl(value) {
  const sourceUrl = cleanString(value, 2048);
  if (!sourceUrl) return '';
  let parsed;
  try { parsed = new URL(sourceUrl); } catch { throw new Error('sourceUrl must be a valid URL'); }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('sourceUrl must use http or https');
  return parsed.href;
}

function makeId(type) {
  const prefix = {
    'style-profile': 'style',
    'reference-site': 'ref',
    'brand-kit': 'brand',
    'animation-recipe': 'motion',
    'design-pattern': 'pattern',
    component: 'component',
    'copy-voice': 'voice',
    other: 'item',
  }[type] || 'item';
  return `${prefix}-${randomUUID().slice(0, 12)}`;
}

function normalizeId(value, type) {
  const id = cleanString(value, 80);
  if (!id) return makeId(type);
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(id)) throw new Error('id contains unsupported characters');
  return id;
}

export function normalizeLibraryItem(input = {}, previous = null) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('item must be an object');
  const type = cleanString(input.type || previous?.type || 'other', 40);
  if (!LIBRARY_TYPES.has(type)) throw new Error(`unsupported library type: ${type}`);
  const name = cleanString(input.name || previous?.name, 120);
  if (!name) throw new Error('name is required');
  const now = new Date().toISOString();
  return {
    id: normalizeId(input.id || previous?.id, type),
    type,
    name,
    description: cleanString(input.description ?? input.notes ?? previous?.description, 20_000),
    content: cleanString(input.content ?? input.spec ?? previous?.content),
    sourceUrl: normalizeSourceUrl(input.sourceUrl ?? previous?.sourceUrl),
    tags: normalizeTags(input.tags ?? previous?.tags),
    images: normalizeImages(input.images ?? previous?.images),
    data: cloneJson(input.data ?? previous?.data ?? {}),
    source: 'server',
    createdAt: previous?.createdAt || cleanString(input.createdAt, 40) || now,
    updatedAt: now,
  };
}

function profileToItem(profile) {
  return normalizeLibraryItem({
    id: profile.id,
    type: 'style-profile',
    name: profile.name,
    description: profile.notes || '',
    content: profile.spec || '',
    images: profile.images || [],
    data: profile.data || {},
    createdAt: profile.createdAt,
  });
}

function itemToProfile(item) {
  return {
    id: item.id,
    name: item.name,
    notes: item.description || '',
    spec: item.content || '',
    images: item.images || [],
    source: 'server',
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export class CreativeLibraryStore {
  constructor(dataDir = DEFAULT_DATA_DIR) {
    this.dataDir = resolve(dataDir);
    this.dbFile = join(this.dataDir, 'profiles.json');
    this.writeChain = Promise.resolve();
  }

  async init() {
    await mkdir(this.dataDir, { recursive: true });
    if (!existsSync(this.dbFile)) {
      await writeFile(this.dbFile, JSON.stringify({ version: 2, items: [] }, null, 2), 'utf8');
    }
  }

  async readState() {
    await this.init();
    try {
      const parsed = JSON.parse(await readFile(this.dbFile, 'utf8'));
      if (Array.isArray(parsed)) {
        return { version: 2, items: parsed.map(profileToItem) };
      }
      if (!parsed || !Array.isArray(parsed.items)) return { version: 2, items: [] };
      return { version: 2, items: parsed.items };
    } catch {
      return { version: 2, items: [] };
    }
  }

  async writeState(state) {
    await writeFile(this.dbFile, JSON.stringify({ version: 2, items: state.items }, null, 2), 'utf8');
  }

  async list({ type = '', query = '', tags = [], limit = 200 } = {}) {
    const state = await this.readState();
    const wantedTags = normalizeTags(tags).map((tag) => tag.toLowerCase());
    const needle = cleanString(query, 200).toLowerCase();
    const wantedType = cleanString(type, 40);
    return state.items
      .filter((item) => !wantedType || item.type === wantedType)
      .filter((item) => !wantedTags.length || wantedTags.every((tag) => (item.tags || []).some((candidate) => candidate.toLowerCase() === tag)))
      .filter((item) => {
        if (!needle) return true;
        return [item.name, item.description, item.content, item.sourceUrl, ...(item.tags || []), JSON.stringify(item.data || {})]
          .join('\n').toLowerCase().includes(needle);
      })
      .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
      .slice(0, Math.max(1, Math.min(Number(limit) || 200, 500)));
  }

  async get(id) {
    const cleanId = normalizeId(id, 'other');
    const state = await this.readState();
    return state.items.find((item) => item.id === cleanId) || null;
  }

  async upsert(input) {
    const operation = this.writeChain.then(async () => {
      const state = await this.readState();
      const requestedId = cleanString(input?.id, 80);
      const index = requestedId ? state.items.findIndex((item) => item.id === requestedId) : -1;
      const item = normalizeLibraryItem(input, index >= 0 ? state.items[index] : null);
      if (index >= 0) state.items[index] = item;
      else {
        if (state.items.length >= MAX_ITEMS) throw new Error(`library limit of ${MAX_ITEMS} items reached`);
        state.items.push(item);
      }
      await this.writeState(state);
      return item;
    });
    this.writeChain = operation.catch(() => {});
    return operation;
  }

  async remove(id) {
    const operation = this.writeChain.then(async () => {
      const cleanId = normalizeId(id, 'other');
      const state = await this.readState();
      const before = state.items.length;
      state.items = state.items.filter((item) => item.id !== cleanId);
      await this.writeState(state);
      return before - state.items.length;
    });
    this.writeChain = operation.catch(() => {});
    return operation;
  }
}

const TOOL_DEFINITIONS = [
  {
    name: 'library_search',
    title: 'Search Creative Library',
    description: 'Search local reference sites, brand kits, signature styles, animation recipes, components, and other creative memory.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words or phrases to find across names, tags, notes, and content.' },
        type: { type: 'string', enum: [...LIBRARY_TYPES], description: 'Optional creative item type.' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Only return items containing every tag.' },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'library_get',
    title: 'Read Creative Library Item',
    description: 'Read one local creative library item by its ID.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'library_upsert',
    title: 'Save Creative Library Item',
    description: 'Create or update a local creative reference, brand kit, style profile, animation recipe, pattern, component, or copy voice.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Optional existing item ID. Omit to create an item.' },
        type: { type: 'string', enum: [...LIBRARY_TYPES] },
        name: { type: 'string' },
        description: { type: 'string' },
        content: { type: 'string', description: 'Style rules, brand guidance, CSS/keyframes, component instructions, or other reusable context.' },
        sourceUrl: { type: 'string', description: 'Optional http(s) reference URL.' },
        tags: { type: 'array', items: { type: 'string' } },
        images: { type: 'array', items: { type: 'string' }, description: 'Optional base64 image data URLs.' },
        data: { type: 'object', description: 'Optional structured tokens or metadata.' },
      },
      required: ['type', 'name'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'library_remove',
    title: 'Remove Creative Library Item',
    description: 'Permanently remove one local creative library item.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  },
];

function itemResourceUri(id) {
  return `coweb://library/${encodeURIComponent(id)}`;
}

function imageResourceUri(id, index) {
  return `${itemResourceUri(id)}/image/${index}`;
}

function itemWithoutImagePayloads(item) {
  return {
    ...item,
    images: (item.images || []).map((_, index) => imageResourceUri(item.id, index)),
  };
}

function resourceForItem(item) {
  return {
    uri: itemResourceUri(item.id),
    name: item.name,
    title: `${item.name} · ${item.type}`,
    description: item.description || `${item.type} in the local CoWeb Creative Library`,
    mimeType: 'application/json',
    annotations: {
      audience: ['user', 'assistant'],
      priority: item.type === 'brand-kit' || item.type === 'style-profile' ? 0.9 : 0.7,
      lastModified: item.updatedAt,
    },
  };
}

function parseResourceUri(uri) {
  let parsed;
  try { parsed = new URL(uri); } catch { return null; }
  if (parsed.protocol !== 'coweb:' || parsed.hostname !== 'library') return null;
  const parts = parsed.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (!parts[0]) return null;
  if (parts.length === 1) return { id: parts[0], image: null };
  if (parts.length === 3 && parts[1] === 'image' && /^\d+$/.test(parts[2])) {
    return { id: parts[0], image: Number(parts[2]) };
  }
  return null;
}

function parseImageDataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl || '');
  if (!match) return null;
  return { mimeType: match[1], blob: match[2] };
}

function toolSuccess(data, resourceLink = null) {
  const content = [{ type: 'text', text: JSON.stringify(data, null, 2) }];
  if (resourceLink) content.push({ type: 'resource_link', ...resourceLink });
  return { content, structuredContent: data, isError: false };
}

function toolFailure(error) {
  return { content: [{ type: 'text', text: error.message || String(error) }], isError: true };
}

async function callTool(store, name, args = {}) {
  try {
    if (name === 'library_search') {
      const items = await store.list({ ...args, limit: args.limit || 20 });
      return toolSuccess({ count: items.length, items: items.map(itemWithoutImagePayloads) });
    }
    if (name === 'library_get') {
      const item = await store.get(args.id);
      if (!item) throw new Error('library item not found');
      return toolSuccess(itemWithoutImagePayloads(item), resourceForItem(item));
    }
    if (name === 'library_upsert') {
      const item = await store.upsert(args);
      return toolSuccess(itemWithoutImagePayloads(item), resourceForItem(item));
    }
    if (name === 'library_remove') {
      const removed = await store.remove(args.id);
      return toolSuccess({ ok: true, removed, id: args.id });
    }
    throw new Error(`unknown tool: ${name}`);
  } catch (error) {
    return toolFailure(error);
  }
}

function rpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function rpcError(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  return { jsonrpc: '2.0', id: id ?? null, error };
}

export async function handleMcpMessage(store, message) {
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0' || !message.method) {
    return rpcError(message?.id, -32600, 'Invalid Request');
  }
  const hasId = Object.prototype.hasOwnProperty.call(message, 'id');
  if (!hasId) return null;

  try {
    if (message.method === 'initialize') {
      const requested = cleanString(message.params?.protocolVersion, 40);
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.has(requested) ? requested : MCP_PROTOCOL_VERSION;
      return rpcResult(message.id, {
        protocolVersion,
        capabilities: { resources: {}, tools: {} },
        serverInfo: {
          name: 'coweb-creative-library',
          title: 'CoWeb Creative Library',
          version: '0.2.0',
        },
        instructions: 'A private local library of style profiles, reference sites, brand kits, animation recipes, design patterns, components, and copy voices. Ask the user before removing an item.',
      });
    }
    if (message.method === 'ping') return rpcResult(message.id, {});
    if (message.method === 'tools/list') return rpcResult(message.id, { tools: TOOL_DEFINITIONS });
    if (message.method === 'tools/call') {
      const name = cleanString(message.params?.name, 100);
      if (!TOOL_DEFINITIONS.some((tool) => tool.name === name)) return rpcError(message.id, -32602, `Unknown tool: ${name}`);
      return rpcResult(message.id, await callTool(store, name, message.params?.arguments || {}));
    }
    if (message.method === 'resources/list') {
      const items = await store.list({ limit: 500 });
      return rpcResult(message.id, { resources: items.map(resourceForItem) });
    }
    if (message.method === 'resources/templates/list') {
      return rpcResult(message.id, {
        resourceTemplates: [
          {
            uriTemplate: 'coweb://library/{id}',
            name: 'Creative Library Item',
            title: 'CoWeb Creative Library Item',
            description: 'One structured local creative reference.',
            mimeType: 'application/json',
          },
          {
            uriTemplate: 'coweb://library/{id}/image/{index}',
            name: 'Creative Library Image',
            title: 'CoWeb Creative Reference Image',
            description: 'One screenshot, logo, or visual reference stored with a creative library item.',
            mimeType: 'application/octet-stream',
          },
        ],
      });
    }
    if (message.method === 'resources/read') {
      const uri = cleanString(message.params?.uri, 2048);
      const target = parseResourceUri(uri);
      if (!target) return rpcError(message.id, -32002, 'Resource not found', { uri });
      const item = await store.get(target.id);
      if (!item) return rpcError(message.id, -32002, 'Resource not found', { uri });
      if (target.image === null) {
        return rpcResult(message.id, {
          contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(itemWithoutImagePayloads(item), null, 2) }],
        });
      }
      const image = parseImageDataUrl(item.images?.[target.image]);
      if (!image) return rpcError(message.id, -32002, 'Resource not found', { uri });
      return rpcResult(message.id, { contents: [{ uri, ...image }] });
    }
    return rpcError(message.id, -32601, `Method not found: ${message.method}`);
  } catch (error) {
    return rpcError(message.id, -32603, error.message || 'Internal error');
  }
}

function isLoopbackHostname(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';
}

function allowedOrigin(origin, configuredOrigins) {
  if (!origin || origin === 'null') return true;
  if (configuredOrigins.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    return ['http:', 'https:'].includes(parsed.protocol) && isLoopbackHostname(parsed.hostname);
  } catch {
    return false;
  }
}

function applyCors(req, res, configuredOrigins) {
  const origin = req.headers.origin;
  if (origin && allowedOrigin(origin, configuredOrigins)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id');
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
}

function sendJson(req, res, code, body, configuredOrigins, extraHeaders = {}) {
  applyCors(req, res, configuredOrigins);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(JSON.stringify(body));
}

function sendEmpty(req, res, code, configuredOrigins, extraHeaders = {}) {
  applyCors(req, res, configuredOrigins);
  res.writeHead(code, { 'Cache-Control': 'no-store', ...extraHeaders });
  res.end();
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      data += chunk;
      if (Buffer.byteLength(data, 'utf8') > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('payload too large'), { statusCode: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => resolveBody(data));
    req.on('error', reject);
  });
}

function parseJsonBody(raw) {
  try { return JSON.parse(raw); } catch { throw Object.assign(new Error('invalid JSON body'), { statusCode: 400 }); }
}

function clientKey(req) {
  return req.socket.remoteAddress || 'unknown';
}

export function createCreativeLibraryServer({
  dataDir = process.env.DATA_DIR || DEFAULT_DATA_DIR,
  corsOrigins = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '',
} = {}) {
  const store = new CreativeLibraryStore(dataDir);
  const configuredOrigins = new Set(String(corsOrigins).split(',').map((value) => value.trim()).filter((value) => value && value !== '*'));
  const rateLimits = new Map();

  function permitToolRequest(req) {
    const key = clientKey(req);
    const now = Date.now();
    const current = rateLimits.get(key);
    if (!current || now - current.startedAt >= TOOL_WINDOW_MS) {
      rateLimits.set(key, { startedAt: now, count: 1 });
      return true;
    }
    current.count++;
    return current.count <= TOOL_WINDOW_LIMIT;
  }

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (!allowedOrigin(origin, configuredOrigins)) {
      return sendJson(req, res, 403, { error: 'origin not allowed' }, configuredOrigins);
    }

    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const parts = url.pathname.split('/').filter(Boolean);

      if (req.method === 'OPTIONS') return sendEmpty(req, res, 204, configuredOrigins);

      if (url.pathname === '/health' && req.method === 'GET') {
        const items = await store.list({ limit: 500 });
        return sendJson(req, res, 200, {
          ok: true,
          service: 'coweb-creative-library',
          mcp: '/mcp',
          protocolVersion: MCP_PROTOCOL_VERSION,
          itemCount: items.length,
          types: [...LIBRARY_TYPES],
        }, configuredOrigins);
      }

      if (url.pathname === '/mcp') {
        if (req.method === 'GET' || req.method === 'DELETE') {
          return sendEmpty(req, res, 405, configuredOrigins, { Allow: 'POST' });
        }
        if (req.method !== 'POST') return sendEmpty(req, res, 405, configuredOrigins, { Allow: 'POST' });
        const protocolVersion = req.headers['mcp-protocol-version'];
        if (protocolVersion && !SUPPORTED_PROTOCOL_VERSIONS.has(protocolVersion)) {
          return sendJson(req, res, 400, { error: `unsupported MCP protocol version: ${protocolVersion}` }, configuredOrigins);
        }
        if (!permitToolRequest(req)) return sendJson(req, res, 429, { error: 'MCP request rate limit exceeded' }, configuredOrigins);
        const message = parseJsonBody(await readBody(req));
        const response = await handleMcpMessage(store, message);
        if (response === null) return sendEmpty(req, res, 202, configuredOrigins);
        return sendJson(req, res, 200, response, configuredOrigins);
      }

      if (url.pathname === '/library' && req.method === 'GET') {
        const items = await store.list({
          type: url.searchParams.get('type') || '',
          query: url.searchParams.get('q') || '',
          tags: url.searchParams.getAll('tag'),
          limit: url.searchParams.get('limit') || 200,
        });
        return sendJson(req, res, 200, { items: items.map(itemWithoutImagePayloads), count: items.length }, configuredOrigins);
      }
      if (url.pathname === '/library' && req.method === 'POST') {
        const item = await store.upsert(parseJsonBody(await readBody(req)));
        return sendJson(req, res, 200, itemWithoutImagePayloads(item), configuredOrigins);
      }
      if (parts[0] === 'library' && parts[1]) {
        const id = decodeURIComponent(parts[1]);
        if (req.method === 'GET') {
          const item = await store.get(id);
          return item
            ? sendJson(req, res, 200, itemWithoutImagePayloads(item), configuredOrigins)
            : sendJson(req, res, 404, { error: 'not found' }, configuredOrigins);
        }
        if (req.method === 'DELETE') {
          const removed = await store.remove(id);
          return sendJson(req, res, 200, { ok: true, removed }, configuredOrigins);
        }
      }

      // Backwards-compatible Signature Style REST API.
      if (parts[0] === 'profiles') {
        const id = parts[1] ? decodeURIComponent(parts[1]) : '';
        if (req.method === 'GET' && !id) {
          const items = await store.list({ type: 'style-profile', limit: 500 });
          return sendJson(req, res, 200, items.map(itemToProfile), configuredOrigins);
        }
        if (req.method === 'GET' && id) {
          const item = await store.get(id);
          return item?.type === 'style-profile'
            ? sendJson(req, res, 200, itemToProfile(item), configuredOrigins)
            : sendJson(req, res, 404, { error: 'not found' }, configuredOrigins);
        }
        if (req.method === 'POST' && !id) {
          const item = await store.upsert(profileToItem(parseJsonBody(await readBody(req))));
          return sendJson(req, res, 200, itemToProfile(item), configuredOrigins);
        }
        if (req.method === 'DELETE' && id) {
          const item = await store.get(id);
          const removed = item?.type === 'style-profile' ? await store.remove(id) : 0;
          return sendJson(req, res, 200, { ok: true, removed }, configuredOrigins);
        }
      }

      return sendJson(req, res, 404, { error: 'unknown route' }, configuredOrigins);
    } catch (error) {
      const code = error.statusCode || (/not found/i.test(error.message || '') ? 404 : 400);
      return sendJson(req, res, code, { error: error.message || 'request failed' }, configuredOrigins);
    }
  });

  server.store = store;
  return server;
}

export async function startCreativeLibraryServer({
  port = Number(process.env.PORT) || 4400,
  host = process.env.HOST || '127.0.0.1',
  dataDir = process.env.DATA_DIR || DEFAULT_DATA_DIR,
  corsOrigins = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '',
} = {}) {
  const server = createCreativeLibraryServer({ dataDir, corsOrigins });
  await server.store.init();
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolveListen);
  });
  const address = server.address();
  const actualPort = typeof address === 'object' ? address.port : port;
  console.log('\n  CoWeb Creative Library MCP');
  console.log(`  REST: http://localhost:${actualPort}`);
  console.log(`  MCP:  http://localhost:${actualPort}/mcp`);
  console.log(`  data: ${server.store.dbFile}`);
  console.log(`  bind: ${host} (publish Docker ports on 127.0.0.1 only)`);
  console.log('\n  In CoWeb: MCP -> Creative Library -> Connect\n');
  return server;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  startCreativeLibraryServer().catch((error) => {
    console.error('Creative Library failed to start:', error.message);
    process.exitCode = 1;
  });
}
