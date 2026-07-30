#!/usr/bin/env node
/**
 * CoWeb dev/preview server — zero dependencies, cross-platform.
 *
 * Why this exists:
 *   - index.html runs fine by double-clicking (file://), but WebContainers
 *     (React/Next in a later version) require cross-origin isolation, which
 *     needs COOP + COEP response headers that file:// cannot provide.
 *   - Serving over http://localhost with those headers unlocks that path
 *     while keeping the app a static, no-build single file.
 *
 * Usage:
 *   node server.mjs            # serves ./ on http://localhost:4321 and opens it
 *   PORT=8080 node server.mjs  # custom port
 *   NO_OPEN=1 node server.mjs  # do not auto-open the browser
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = Number(process.env.PORT) || 4321;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

function safePath(urlPath) {
  // Strip query/hash, decode, prevent path traversal outside ROOT.
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  const rel = normalize(clean).replace(/^(\.\.[/\\])+/, '');
  const abs = join(ROOT, rel);
  if (!abs.startsWith(ROOT)) return null;
  return abs;
}

const server = http.createServer(async (req, res) => {
  try {
    let abs = safePath(req.url || '/');
    if (!abs) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    let info = await stat(abs).catch(() => null);
    if (info && info.isDirectory()) {
      abs = join(abs, 'index.html');
      info = await stat(abs).catch(() => null);
    }
    if (!info) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    const body = await readFile(abs);
    const type = MIME[extname(abs).toLowerCase()] || 'application/octet-stream';
    // NOTE: Cross-origin isolation (COOP + COEP) is intentionally OFF in V0.1.
    // WebContainers (V0.2) will need it, but enabling COEP:require-corp now
    // would block generated sites from loading CDN scripts (Three.js, Chart.js
    // and friends) that do not send CORP headers. Set COWEB_ISOLATE=1 to opt in.
    const headers = {
      'Content-Type': type,
      'Cache-Control': 'no-cache',
    };
    if (process.env.COWEB_ISOLATE === '1') {
      headers['Cross-Origin-Opener-Policy'] = 'same-origin';
      headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
      headers['Cross-Origin-Resource-Policy'] = 'cross-origin';
    }
    res.writeHead(200, headers);
    res.end(body);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end('Server error: ' + err.message);
  }
});

function openBrowser(url) {
  if (process.env.NO_OPEN === '1') return;
  const platform = process.platform;
  try {
    if (platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
    } else if (platform === 'darwin') {
      spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
    } else {
      spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
    }
  } catch {
    /* opening is best-effort */
  }
}

// Resilient startup: if the port is taken (e.g. CoWeb is already running, or a
// previous run did not exit), fall back to the next free port instead of
// crashing with an unhandled 'error' event. Never dies on EADDRINUSE.
const MAX_PORT_ATTEMPTS = 10;
let portAttempts = 0;

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE' && portAttempts < MAX_PORT_ATTEMPTS) {
    const busy = PORT + portAttempts;
    portAttempts++;
    const next = PORT + portAttempts;
    console.log(`  Port ${busy} is in use (CoWeb may already be running there). Trying ${next} ...`);
    setTimeout(() => server.listen(next), 150);
  } else if (err.code === 'EADDRINUSE') {
    console.error(`\n  No free port in ${PORT}..${PORT + MAX_PORT_ATTEMPTS}.`);
    console.error(`  Another CoWeb server is probably already running — open http://localhost:${PORT}/\n`);
    process.exit(1);
  } else {
    console.error('  Server error: ' + err.message);
    process.exit(1);
  }
});

server.on('listening', () => {
  const port = server.address().port;
  const url = `http://localhost:${port}/`;
  console.log(`\n  CoWeb serving ${ROOT}`);
  console.log(`  ${url}\n`);
  console.log('  Cross-origin isolation: ' + (process.env.COWEB_ISOLATE === '1' ? 'ON (WebContainers-ready)' : 'OFF (set COWEB_ISOLATE=1 for WebContainers)'));
  console.log('  Press Ctrl+C to stop.\n');
  openBrowser(url);
});

server.listen(PORT);
