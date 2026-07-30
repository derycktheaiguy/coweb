#!/usr/bin/env node
/**
 * CoWeb Style Server — your signature style, housed on a machine you own.
 *
 * A tiny, zero-dependency service that stores design "style profiles" (the DNA
 * a vision model extracted from your past work) plus the source screenshots.
 * CoWeb connects to it to pull your signature style into any build, and to push
 * new profiles up. Runs great in Docker so it stays yours and isolated.
 *
 * Storage: a single JSON file (profiles.json) in ./data. Simple on purpose.
 *
 * Endpoints:
 *   GET  /health            -> { ok: true }
 *   GET  /profiles          -> [ profile, ... ]
 *   GET  /profiles/:id      -> profile
 *   POST /profiles          -> upsert a profile (body = profile JSON), returns it
 *   DELETE /profiles/:id    -> { ok: true }
 *
 * A profile is: { id, name, notes, spec, images: [dataUrl...], source }
 *
 * Env:
 *   PORT        default 4400
 *   DATA_DIR    default ./data
 *   CORS_ORIGIN default * (so the browser app can reach it)
 */
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 4400;
const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const DATA_DIR = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(ROOT, 'data');
const DB_FILE = join(DATA_DIR, 'profiles.json');
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

async function ensureDb() {
  if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true });
  if (!existsSync(DB_FILE)) await writeFile(DB_FILE, '[]', 'utf8');
}
async function readDb() {
  try { return JSON.parse(await readFile(DB_FILE, 'utf8')); } catch { return []; }
}
async function writeDb(list) { await writeFile(DB_FILE, JSON.stringify(list, null, 2), 'utf8'); }

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function json(res, code, body) {
  cors(res);
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 25 * 1024 * 1024) reject(new Error('payload too large')); });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') { cors(res); res.writeHead(204).end(); return; }
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const parts = url.pathname.split('/').filter(Boolean);

    if (url.pathname === '/health') return json(res, 200, { ok: true, service: 'coweb-style-server' });

    if (parts[0] === 'profiles') {
      const list = await readDb();
      const id = parts[1];

      if (req.method === 'GET' && !id) return json(res, 200, list);
      if (req.method === 'GET' && id) {
        const p = list.find((x) => x.id === id);
        return p ? json(res, 200, p) : json(res, 404, { error: 'not found' });
      }
      if (req.method === 'POST' && !id) {
        const body = JSON.parse(await readBody(req));
        if (!body || !body.id || !body.name) return json(res, 400, { error: 'id and name required' });
        body.source = 'server';
        const idx = list.findIndex((x) => x.id === body.id);
        if (idx >= 0) list[idx] = body; else list.push(body);
        await writeDb(list);
        return json(res, 200, body);
      }
      if (req.method === 'DELETE' && id) {
        const next = list.filter((x) => x.id !== id);
        await writeDb(next);
        return json(res, 200, { ok: true, removed: list.length - next.length });
      }
    }

    json(res, 404, { error: 'unknown route' });
  } catch (err) {
    json(res, 500, { error: err.message });
  }
});

await ensureDb();
server.listen(PORT, () => {
  console.log(`\n  CoWeb Style Server`);
  console.log(`  http://localhost:${PORT}`);
  console.log(`  data: ${DB_FILE}`);
  console.log(`  CORS: ${CORS_ORIGIN}`);
  console.log(`\n  In CoWeb: Style -> Style Server URL -> http://localhost:${PORT}\n`);
});
