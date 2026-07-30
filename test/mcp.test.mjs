import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  CreativeLibraryStore,
  MCP_PROTOCOL_VERSION,
  createCreativeLibraryServer,
  normalizeLibraryItem,
} from '../style-server/server.mjs';

async function withTempDir(run) {
  const dir = await mkdtemp(join(tmpdir(), 'coweb-mcp-test-'));
  try { await run(dir); }
  finally { await rm(dir, { recursive: true, force: true }); }
}

async function withServer(run) {
  await withTempDir(async (dataDir) => {
    const server = createCreativeLibraryServer({ dataDir });
    await server.store.init();
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;
    try { await run({ baseUrl, server, dataDir }); }
    finally { await new Promise((resolve) => server.close(resolve)); }
  });
}

function mcpHeaders(extra = {}) {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Origin: 'http://localhost:4321',
    ...extra,
  };
}

async function rpc(baseUrl, id, method, params, extraHeaders = {}) {
  const message = { jsonrpc: '2.0', id, method };
  if (params !== undefined) message.params = params;
  const response = await fetch(`${baseUrl}/mcp`, {
    method: 'POST',
    headers: mcpHeaders(extraHeaders),
    body: JSON.stringify(message),
  });
  const body = await response.json();
  return { response, body };
}

test('migrates legacy style profiles and persists the expanded creative library format', async () => {
  await withTempDir(async (dataDir) => {
    await writeFile(join(dataDir, 'profiles.json'), JSON.stringify([
      { id: 'sp-legacy', name: 'Legacy Studio', notes: 'quiet', spec: 'Palette: #111', images: [] },
    ]), 'utf8');
    const store = new CreativeLibraryStore(dataDir);
    const profiles = await store.list({ type: 'style-profile' });
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].content, 'Palette: #111');

    const brand = await store.upsert({
      type: 'brand-kit',
      name: 'Acme Brand',
      description: 'Primary identity',
      content: 'Use cobalt and warm white.',
      tags: ['brand', 'cobalt'],
      data: { colors: ['#175CFF', '#FFF8E8'] },
    });
    assert.match(brand.id, /^brand-/);
    assert.equal((await store.list({ query: 'cobalt' })).length, 1);

    const saved = JSON.parse(await readFile(join(dataDir, 'profiles.json'), 'utf8'));
    assert.equal(saved.version, 2);
    assert.equal(saved.items.length, 2);
  });
});

test('validates library item URLs, types, image payloads, and identifiers', () => {
  assert.throws(() => normalizeLibraryItem({ type: 'unknown', name: 'Bad' }), /unsupported library type/);
  assert.throws(() => normalizeLibraryItem({ type: 'reference-site', name: 'Bad URL', sourceUrl: 'file:///secret' }), /http or https/);
  assert.throws(() => normalizeLibraryItem({ id: '../escape', type: 'brand-kit', name: 'Bad ID' }), /unsupported characters/);
  assert.throws(() => normalizeLibraryItem({ type: 'brand-kit', name: 'Bad Image', images: ['https://example.com/logo.png'] }), /base64 data URLs/);
  const item = normalizeLibraryItem({ type: 'animation-recipe', name: 'Float', content: '@keyframes float {}' });
  assert.equal(item.type, 'animation-recipe');
  assert.match(item.id, /^motion-/);
});

test('serves MCP initialization, tools, resources, writes, reads, and binary images', async () => {
  await withServer(async ({ baseUrl }) => {
    const init = await rpc(baseUrl, 1, 'initialize', {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' },
    });
    assert.equal(init.response.status, 200);
    assert.equal(init.body.result.protocolVersion, MCP_PROTOCOL_VERSION);
    assert.ok(init.body.result.capabilities.tools);
    assert.ok(init.body.result.capabilities.resources);

    const initialized = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: mcpHeaders({ 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION }),
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    });
    assert.equal(initialized.status, 202);
    assert.equal(await initialized.text(), '');

    const tools = await rpc(baseUrl, 2, 'tools/list', {}, { 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION });
    assert.deepEqual(tools.body.result.tools.map((tool) => tool.name), [
      'library_search', 'library_get', 'library_upsert', 'library_remove',
    ]);

    const saved = await rpc(baseUrl, 3, 'tools/call', {
      name: 'library_upsert',
      arguments: {
        type: 'reference-site',
        name: 'Editorial Reference',
        description: 'Strong typography and generous whitespace',
        sourceUrl: 'https://example.com/inspiration',
        tags: ['editorial', 'motion'],
        content: 'Use staggered reveals with reduced-motion fallbacks.',
        images: ['data:image/png;base64,AA=='],
      },
    }, { 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION });
    assert.equal(saved.body.result.isError, false);
    const item = saved.body.result.structuredContent;
    assert.equal(item.type, 'reference-site');
    assert.equal(item.images.length, 1);
    assert.match(item.images[0], /^coweb:\/\/library\//);

    const resources = await rpc(baseUrl, 4, 'resources/list', {}, { 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION });
    assert.equal(resources.body.result.resources.length, 1);
    const uri = resources.body.result.resources[0].uri;

    const read = await rpc(baseUrl, 5, 'resources/read', { uri }, { 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION });
    const resourceItem = JSON.parse(read.body.result.contents[0].text);
    assert.equal(resourceItem.name, 'Editorial Reference');
    assert.equal(resourceItem.images[0], `${uri}/image/0`);

    const image = await rpc(baseUrl, 6, 'resources/read', { uri: `${uri}/image/0` }, { 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION });
    assert.equal(image.body.result.contents[0].mimeType, 'image/png');
    assert.equal(image.body.result.contents[0].blob, 'AA==');

    const search = await rpc(baseUrl, 7, 'tools/call', {
      name: 'library_search',
      arguments: { query: 'whitespace', tags: ['editorial'] },
    }, { 'MCP-Protocol-Version': MCP_PROTOCOL_VERSION });
    assert.equal(search.body.result.structuredContent.count, 1);
  });
});

test('keeps the legacy profile REST API and enforces local-origin transport safeguards', async () => {
  await withServer(async ({ baseUrl }) => {
    const profile = { id: 'sp-compatible', name: 'Compatible Style', notes: 'soft borders', spec: 'Radius: 12px', images: [] };
    const created = await fetch(`${baseUrl}/profiles`, {
      method: 'POST',
      headers: mcpHeaders(),
      body: JSON.stringify(profile),
    });
    assert.equal(created.status, 200);
    assert.equal((await created.json()).spec, 'Radius: 12px');

    const profiles = await fetch(`${baseUrl}/profiles`, { headers: { Origin: 'http://127.0.0.1:4391' } });
    assert.equal(profiles.status, 200);
    assert.equal((await profiles.json()).length, 1);

    const hostile = await fetch(`${baseUrl}/health`, { headers: { Origin: 'https://attacker.example' } });
    assert.equal(hostile.status, 403);

    const getMcp = await fetch(`${baseUrl}/mcp`, { headers: { Origin: 'http://localhost:4321', Accept: 'text/event-stream' } });
    assert.equal(getMcp.status, 405);
    assert.equal(getMcp.headers.get('allow'), 'POST');

    const unsupported = await rpc(baseUrl, 10, 'ping', {}, { 'MCP-Protocol-Version': '1900-01-01' });
    assert.equal(unsupported.response.status, 400);
    assert.match(unsupported.body.error, /unsupported MCP protocol version/);
  });
});
