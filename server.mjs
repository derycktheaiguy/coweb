#!/usr/bin/env node
/**
 * CoWeb local control plane - zero runtime dependencies, cross-platform.
 *
 * Why this exists:
 *   - durable multi-file project storage and safe file APIs
 *   - Docker-backed static, PHP, Node, and framework runtimes
 *   - localhost preview proxying, instrumentation, logs, and WebSockets
 *   - optional explicitly enabled local Codex and Claude Code CLI access
 *
 * Usage:
 *   node server.mjs            # serves ./ on http://localhost:4321 and opens it
 *   PORT=8080 node server.mjs  # custom port
 *   NO_OPEN=1 node server.mjs  # do not auto-open the browser
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, resolve, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { connect as netConnect } from 'node:net';
import { ProjectStore } from './src/server/project-store.mjs';
import { DockerRuntimeManager } from './src/server/docker-runtime.mjs';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = Number(process.env.PORT) || 4321;
const HOST = process.env.HOST || '127.0.0.1';
const PROJECTS_ROOT = resolve(process.env.COWEB_PROJECTS_DIR || join(homedir(), '.coweb', 'projects'));
const projectStore = new ProjectStore(PROJECTS_ROOT);
const runtimeManager = new DockerRuntimeManager(projectStore);
await projectStore.init();
const RUNTIME_BRIDGE = await readFile(join(ROOT, 'runtime-bridge.js'), 'utf8');
const previewTargets = new Map();
// The CLI bridge lets CoWeb use agent CLIs you already logged into (Codex, Claude)
// so builds run on YOUR existing subscription — no API key, no extra cost.
// It is off by default because it can modify project files. Enable explicitly.
const CLI_ENABLED = process.env.COWEB_CLI === '1';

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

/* ----------------------------------------------------------------------------
   CLI bridge — run agent CLIs the user already logged into (their subscription).
   Strict allowlist. Prompt is passed via stdin (never interpolated into a shell),
   so there is no command injection surface.
---------------------------------------------------------------------------- */
const CLI_AGENTS = {
  // codex exec: non-interactive, uses the user's `codex login` (ChatGPT plan).
  codex: {
    label: 'Codex (ChatGPT subscription)',
    cmd: 'codex',
    args: ['exec', '--skip-git-repo-check'],
    stdinPrompt: true,
    parse: parseCodexOutput,
  },
  // claude -p: headless print mode, uses the user's Claude login.
  claude: {
    label: 'Claude Code (subscription)',
    cmd: 'claude',
    args: ['-p'],
    stdinPrompt: true,
    parse: (out) => out.trim(),
  },
};

// Codex prints a header, hook lines, a `codex` marker, then the answer, then
// `tokens used`. Extract just the assistant's final message.
function parseCodexOutput(raw) {
  const lines = raw.split(/\r?\n/);
  // Find the last standalone "codex" marker line; answer follows it.
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === 'codex') start = i;
  }
  let body;
  if (start >= 0) {
    body = lines.slice(start + 1);
    // stop at the trailing "tokens used" / hook footer
    const stop = body.findIndex((l) => /^tokens used\b/i.test(l.trim()) || /^hook:\s/i.test(l.trim()));
    if (stop >= 0) body = body.slice(0, stop);
  } else {
    body = lines;
  }
  return body.join('\n').trim();
}

function runCli(agentKey, prompt, cwd) {
  return new Promise((resolve) => {
    const agent = CLI_AGENTS[agentKey];
    if (!agent) return resolve({ ok: false, error: 'unknown agent' });
    // Windows: npm-installed CLIs are .ps1/.cmd shims, so run through the shell
    // resolver. We never put the prompt on the command line — it goes via stdin.
    const isWin = process.platform === 'win32';
    // Filter secrets from the environment before passing to agent CLIs.
    // The agent runs with the user's permissions and could read these anyway,
    // but this avoids accidentally leaking them in verbose logs or error output.
    const SECRET_ENV_KEYS = /^(API_KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|AUTH|PRIVATE_KEY|ACCESS_KEY)/i;
    const safeEnv = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !SECRET_ENV_KEYS.test(key))
    );
    const requestedCwd = resolve(cwd || ROOT);
    const projectRoot = resolve(PROJECTS_ROOT);
    const allowedCwd = requestedCwd === ROOT || requestedCwd === projectRoot || requestedCwd.startsWith(projectRoot + sep)
      ? requestedCwd
      : ROOT;
    const child = spawn(agent.cmd, agent.args, {
      cwd: allowedCwd,
      shell: isWin,          // resolve .cmd/.ps1 shims on Windows
      env: { ...safeEnv, NO_COLOR: '1' },
      windowsHide: true,
    });
    let out = '', err = '';
    const timeout = setTimeout(() => { child.kill(); resolve({ ok: false, error: 'CLI timed out (180s)' }); }, 180000);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', (e) => { clearTimeout(timeout); resolve({ ok: false, error: 'spawn failed: ' + e.message }); });
    child.on('close', (code) => {
      clearTimeout(timeout);
      const text = agent.parse(out);
      if (!text && code !== 0) return resolve({ ok: false, error: (err || 'exit ' + code).slice(0, 500) });
      resolve({ ok: true, content: text, raw: out.slice(0, 200000) });
    });
    if (agent.stdinPrompt) { child.stdin.write(prompt); child.stdin.end(); }
  });
}

// Which allowlisted CLIs are actually installed + reachable?
function detectClis() {
  const isWin = process.platform === 'win32';
  const checks = Object.entries(CLI_AGENTS).map(([key, a]) => new Promise((resolve) => {
    const probe = spawn(a.cmd, ['--version'], { shell: isWin, windowsHide: true, env: { ...process.env, NO_COLOR: '1' } });
    let seen = false;
    const to = setTimeout(() => { if (!seen) { probe.kill(); resolve([key, false]); } }, 8000);
    probe.on('error', () => { seen = true; clearTimeout(to); resolve([key, false]); });
    probe.on('close', (code) => { seen = true; clearTimeout(to); resolve([key, code === 0]); });
  }));
  return Promise.all(checks).then((entries) => Object.fromEntries(entries));
}

function readReqBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        req.destroy();
        reject(new Error('payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(obj));
}

/* ----------------------------------------------------------------------------
   Lightweight in-memory rate limiter for the local API surface.
   Default: 300 requests per 60 s per client, which is generous for a local
   single-user tool but prevents runaway loops from flooding project I/O.
---------------------------------------------------------------------------- */
const API_WINDOW_MS = 60_000;
const API_WINDOW_LIMIT = 300;
const apiRateState = new Map();

function apiRateLimit(req) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const state = apiRateState.get(key);
  if (!state || now - state.started >= API_WINDOW_MS) {
    apiRateState.set(key, { started: now, count: 1 });
    return true;
  }
  state.count++;
  if (state.count > API_WINDOW_LIMIT) return false;
  return true;
}

/* Origin check for mutating API endpoints. The CoWeb UI always runs on a
   loopback origin; browser-originated writes must match that constraint. */
function isLoopbackOrigin(origin) {
  if (!origin || origin === 'null' || origin === 'file://') return true;
  try {
    const url = new URL(origin);
    return ['http:', 'https:'].includes(url.protocol)
      && ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname);
  } catch {
    return false;
  }
}

function checkApiOrigin(req) {
  const origin = req.headers.origin;
  if (!isLoopbackOrigin(origin)) {
    throw Object.assign(new Error('origin not allowed'), { statusCode: 403 });
  }
}

function previewProjectId(hostname) {
  const match = String(hostname || '').toLowerCase().match(/^([a-z0-9][a-z0-9-]{2,80})\.localhost$/);
  return match ? match[1] : null;
}

function decorateRuntime(projectId, runtime) {
  if (!runtime) return runtime;
  if (runtime.status === 'running' && runtime.port) previewTargets.set(projectId, runtime.port);
  if (runtime.status !== 'running') previewTargets.delete(projectId);
  const port = server.address()?.port || PORT;
  return {
    ...runtime,
    directPreviewUrl: runtime.previewUrl || null,
    previewUrl: runtime.status === 'running' && runtime.port
      ? `http://${projectId}.localhost:${port}/`
      : null,
  };
}

async function resolvePreviewTarget(projectId) {
  const cached = previewTargets.get(projectId);
  if (cached) return cached;
  const runtime = await runtimeManager.status(projectId);
  if (runtime.status !== 'running' || !runtime.port) throw new Error('Project runtime is not running.');
  previewTargets.set(projectId, runtime.port);
  return runtime.port;
}

function injectRuntimeBridge(html) {
  const tag = '<script src="/__coweb/bridge.js"></script>';
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, tag + '</body>');
  if (/<\/html>/i.test(html)) return html.replace(/<\/html>/i, tag + '</html>');
  return html + tag;
}

async function proxyPreviewRequest(req, res, projectId) {
  if (req.url === '/__coweb/bridge.js') {
    res.writeHead(200, {
      'Content-Type': 'text/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'same-origin',
    });
    res.end(RUNTIME_BRIDGE);
    return;
  }

  let port;
  try { port = await resolvePreviewTarget(projectId); }
  catch (error) {
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(error.message);
    return;
  }

  const headers = { ...req.headers, host: `127.0.0.1:${port}`, 'accept-encoding': 'identity' };
  const upstream = http.request({
    hostname: '127.0.0.1',
    port,
    path: req.url,
    method: req.method,
    headers,
  }, (upstreamRes) => {
    const contentType = String(upstreamRes.headers['content-type'] || '');
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      res.writeHead(upstreamRes.statusCode || 200, upstreamRes.headers);
      upstreamRes.pipe(res);
      return;
    }

    const chunks = [];
    let size = 0;
    upstreamRes.on('data', (chunk) => {
      size += chunk.length;
      if (size <= 8 * 1024 * 1024) chunks.push(chunk);
    });
    upstreamRes.on('end', () => {
      if (size > 8 * 1024 * 1024) {
        res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Preview HTML is too large to instrument.');
        return;
      }
      const responseHeaders = { ...upstreamRes.headers };
      delete responseHeaders['content-length'];
      delete responseHeaders['content-encoding'];
      // Replace upstream security headers with a permissive frame-safe policy.
      // The upstream may send restrictive CSP/X-Frame-Options that would block
      // the CoWeb iframe preview. We inject a minimal CSP that allows the
      // project's own resources while keeping the frame embeddable.
      delete responseHeaders['x-frame-options'];
      if (responseHeaders['content-security-policy']) {
        responseHeaders['content-security-policy'] = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: *; frame-ancestors 'self' http://127.0.0.1:* http://localhost:*;";
      }
      responseHeaders['cache-control'] = 'no-store';
      const body = injectRuntimeBridge(Buffer.concat(chunks).toString('utf8'));
      res.writeHead(upstreamRes.statusCode || 200, responseHeaders);
      res.end(body);
    });
  });
  upstream.on('error', (error) => {
    if (res.headersSent) return res.end();
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Preview proxy error: ' + error.message);
  });
  req.pipe(upstream);
}

async function readJson(req) {
  try {
    return JSON.parse(await readReqBody(req));
  } catch {
    throw new Error('invalid JSON body');
  }
}

function apiErrorCode(error) {
  if (error?.code === 'ENOENT') return 404;
  if (error?.statusCode) return error.statusCode;
  if (/not found|unknown project/i.test(error?.message || '')) return 404;
  if (/Docker is installed but not running|Docker was not found/i.test(error?.message || '')) return 503;
  return 400;
}

async function handleApi(req, res, url) {
  // Origin check for mutating endpoints (GET is safe for read operations).
  if (req.method !== 'GET') checkApiOrigin(req);
  if (!apiRateLimit(req)) return sendJson(res, 429, { ok: false, error: 'too many requests' });

  const path = url.pathname;
  if (path === '/api/health' && req.method === 'GET') {
    const docker = await runtimeManager.dockerInfo();
    return sendJson(res, 200, {
      ok: true,
      docker,
      projectsRoot: PROJECTS_ROOT,
      runtimes: ['static', 'php', 'node'],
      cliEnabled: CLI_ENABLED,
    });
  }

  if (path === '/api/projects' && req.method === 'GET') {
    return sendJson(res, 200, { projects: await projectStore.listProjects() });
  }
  if (path === '/api/projects' && req.method === 'POST') {
    const project = await projectStore.createProject(await readJson(req));
    return sendJson(res, 201, { project, files: await projectStore.listFiles(project.id) });
  }

  const match = path.match(/^\/api\/projects\/([a-z0-9-]+)(?:\/(.*))?$/i);
  if (!match) return sendJson(res, 404, { ok: false, error: 'unknown API route' });
  const projectId = match[1];
  const action = match[2] || '';

  if (!action && req.method === 'GET') {
    const project = await projectStore.getProject(projectId);
    const files = await projectStore.listFiles(projectId);
    const runtime = await runtimeManager.status(projectId);
    return sendJson(res, 200, { project, files, runtime: decorateRuntime(projectId, runtime) });
  }
  if (!action && req.method === 'PATCH') {
    return sendJson(res, 200, { project: await projectStore.updateProject(projectId, await readJson(req)) });
  }
  if (action === 'files' && req.method === 'GET') {
    return sendJson(res, 200, { files: await projectStore.listFiles(projectId) });
  }
  if (action === 'files' && req.method === 'PUT') {
    const body = await readJson(req);
    return sendJson(res, 200, { written: await projectStore.writeTextFiles(projectId, body.files) });
  }
  if (action === 'file' && req.method === 'GET') {
    const filePath = url.searchParams.get('path');
    return sendJson(res, 200, { path: filePath, content: await projectStore.readTextFile(projectId, filePath) });
  }
  if (action === 'file' && req.method === 'PUT') {
    const body = await readJson(req);
    return sendJson(res, 200, { file: await projectStore.writeTextFile(projectId, body.path, body.content) });
  }
  if (action === 'runtime/start' && req.method === 'POST') {
    const body = await readJson(req).catch(() => ({}));
    const runtime = await runtimeManager.start(projectId, body.runtime || 'auto');
    return sendJson(res, 200, { runtime: decorateRuntime(projectId, runtime) });
  }
  if (action === 'runtime/stop' && req.method === 'POST') {
    const runtime = await runtimeManager.stop(projectId);
    previewTargets.delete(projectId);
    return sendJson(res, 200, { runtime });
  }
  if (action === 'runtime/status' && req.method === 'GET') {
    const runtime = await runtimeManager.status(projectId);
    return sendJson(res, 200, { runtime: decorateRuntime(projectId, runtime) });
  }
  if (action === 'runtime/logs' && req.method === 'GET') {
    return sendJson(res, 200, await runtimeManager.logs(projectId, url.searchParams.get('tail')));
  }
  return sendJson(res, 404, { ok: false, error: 'unknown project API route' });
}


const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const previewId = previewProjectId(url.hostname);
    if (previewId) return await proxyPreviewRequest(req, res, previewId);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(req, res, url);
      } catch (error) {
        return sendJson(res, apiErrorCode(error), { ok: false, error: error.message });
      }
    }

    // --- CLI bridge routes (only when enabled) ---
    if (CLI_ENABLED && url.pathname.startsWith('/cli/')) {
      checkApiOrigin(req);
      const path = url.pathname;
      if (path === '/cli/status' && req.method === 'GET') {
        const clis = await detectClis();
        const agents = Object.fromEntries(Object.entries(CLI_AGENTS).map(([k, a]) => [k, { label: a.label, available: !!clis[k] }]));
        return sendJson(res, 200, { enabled: true, agents });
      }
      if (path === '/cli/run' && req.method === 'POST') {
        let body;
        try { body = await readJson(req); }
        catch { return sendJson(res, 400, { ok: false, error: 'bad json' }); }
        const agent = String(body.agent || '');
        const prompt = String(body.prompt || '');
        if (!CLI_AGENTS[agent]) return sendJson(res, 400, { ok: false, error: 'agent not allowed' });
        if (!prompt.trim()) return sendJson(res, 400, { ok: false, error: 'empty prompt' });
        let cwd = ROOT;
        if (body.projectId) cwd = projectStore.projectDir(String(body.projectId));
        const result = await runCli(agent, prompt, cwd);
        return sendJson(res, result.ok ? 200 : 500, result);
      }
      return sendJson(res, 404, { ok: false, error: 'unknown cli route' });
    }

    let abs = safePath(url.pathname);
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
    // Cross-origin isolation (COOP + COEP) is intentionally off by default.
    // Some future browser runtimes may need it, but enabling COEP:require-corp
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

server.on('upgrade', async (req, socket, head) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const projectId = previewProjectId(url.hostname);
    if (!projectId) return socket.destroy();
    const port = await resolvePreviewTarget(projectId);
    const upstream = netConnect(port, '127.0.0.1');
    upstream.on('connect', () => {
      const lines = [`${req.method || 'GET'} ${req.url || '/'} HTTP/${req.httpVersion}`];
      for (let index = 0; index < req.rawHeaders.length; index += 2) {
        const name = req.rawHeaders[index];
        const lower = name.toLowerCase();
        if (lower === 'host' || lower === 'origin') continue;
        lines.push(`${name}: ${req.rawHeaders[index + 1]}`);
      }
      lines.push(`Host: 127.0.0.1:${port}`);
      lines.push(`Origin: http://127.0.0.1:${port}`);
      upstream.write(lines.join('\r\n') + '\r\n\r\n');
      if (head?.length) upstream.write(head);
      socket.pipe(upstream).pipe(socket);
    });
    upstream.on('error', () => socket.destroy());
    socket.on('error', () => upstream.destroy());
  } catch {
    socket.destroy();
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
    setTimeout(() => server.listen(next, HOST), 150);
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
  console.log(`  Projects: ${PROJECTS_ROOT}`);
  console.log(`  Runtime API: Docker-backed static, PHP, and Node`);
  console.log(`  CLI subscription bridge: ${CLI_ENABLED ? 'ON' : 'OFF (set COWEB_CLI=1 to enable)'}`);
  console.log('  Control-page isolation: ' + (process.env.COWEB_ISOLATE === '1' ? 'ON' : 'OFF (set COWEB_ISOLATE=1 to enable)'));
  console.log('  Press Ctrl+C to stop.\n');
  openBrowser(url);
});

server.listen(PORT, HOST);
