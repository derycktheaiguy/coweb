import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const projectsDir = await mkdtemp(join(tmpdir(), 'coweb-docker-e2e-'));
const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const created = [];
let serverOutput = '';

const server = spawn(process.execPath, ['server.mjs'], {
  cwd: root,
  shell: false,
  windowsHide: true,
  env: {
    ...process.env,
    PORT: String(port),
    HOST: '127.0.0.1',
    NO_OPEN: '1',
    COWEB_PROJECTS_DIR: projectsDir,
    COWEB_CLI: '0',
  },
});
server.stdout.on('data', (chunk) => { serverOutput += chunk; });
server.stderr.on('data', (chunk) => { serverOutput += chunk; });

async function freePort() {
  return new Promise((resolvePort, reject) => {
    const listener = net.createServer();
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', () => {
      const selected = listener.address().port;
      listener.close(() => resolvePort(selected));
    });
  });
}

async function waitForServer() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`CoWeb server exited early.\n${serverOutput}`);
    try {
      const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(2000) });
      const health = await response.json();
      if (response.ok && health.ok && health.docker?.available) return;
    } catch { /* retry */ }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
  throw new Error(`CoWeb server or Docker did not become ready.\n${serverOutput}`);
}

async function api(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    signal: options.signal || AbortSignal.timeout(120000),
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(`${options.method || 'GET'} ${path}: ${response.status} ${text}`);
  return body;
}

function requestWithHost(path, host) {
  return new Promise((resolveRequest, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, headers: { Host: host } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolveRequest({ status: res.statusCode, body }));
    });
    req.setTimeout(10000, () => req.destroy(new Error('preview request timed out')));
    req.on('error', reject);
    req.end();
  });
}

function run(command, args) {
  return new Promise((resolveRun) => {
    const child = spawn(command, args, { shell: false, windowsHide: true });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', () => resolveRun({ code: -1, output }));
    child.on('close', (code) => resolveRun({ code, output }));
  });
}

const cases = [
  ['static', 'Your project is running.'],
  ['php', 'Real PHP runtime'],
  ['node', 'Real Node.js runtime'],
];

try {
  await waitForServer();
  for (let index = 0; index < cases.length; index++) {
    const [runtime, marker] = cases[index];
    console.log(`${index + 1}/${cases.length} Starting ${runtime}`);
    const createdResponse = await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name: `${runtime} e2e`, template: runtime, runtime: 'auto' }),
    });
    const project = createdResponse.project;
    created.push(project.id);

    const startedResponse = await api(`/api/projects/${project.id}/runtime/start`, {
      method: 'POST',
      body: JSON.stringify({ runtime: 'auto' }),
      signal: AbortSignal.timeout(12 * 60 * 1000),
    });
    const started = startedResponse.runtime;
    if (started.status !== 'running' || !started.directPreviewUrl) throw new Error(`${runtime} did not report running`);

    const direct = await fetch(started.directPreviewUrl, { signal: AbortSignal.timeout(10000) });
    const directHtml = await direct.text();
    if (!direct.ok || !directHtml.includes(marker)) throw new Error(`${runtime} direct preview did not contain ${marker}`);

    const proxied = await requestWithHost('/', `${project.id}.localhost:${port}`);
    if (proxied.status !== 200 || !proxied.body.includes(marker)) throw new Error(`${runtime} CoWeb preview proxy failed`);
    if (!proxied.body.includes('/__coweb/bridge.js')) throw new Error(`${runtime} preview bridge was not injected`);

    const metadata = await fetch(new URL('/.coweb/project.json', started.directPreviewUrl), { signal: AbortSignal.timeout(10000) });
    if (metadata.status !== 404) throw new Error(`${runtime} exposed reserved CoWeb metadata (${metadata.status})`);

    const statusResponse = await api(`/api/projects/${project.id}/runtime/status`);
    const status = statusResponse.runtime;
    if (status.status !== 'running' || status.ready !== true) throw new Error(`${runtime} readiness status failed`);
    console.log(`${index + 1}/${cases.length} ${runtime} passed`);
  }
  console.log('All Docker runtime end-to-end checks passed.');
} finally {
  for (const id of created) {
    try { await api(`/api/projects/${id}/runtime/stop`, { method: 'POST', body: '{}' }); } catch { /* best effort */ }
    const prefix = `coweb-${id}`;
    const volumes = ['node-modules', 'npm-cache', 'next-cache', 'svelte-cache', 'nuxt-cache'].map((suffix) => `${prefix}-${suffix}`);
    await run('docker', ['volume', 'rm', ...volumes]);
  }
  server.kill();
  await new Promise((resolveWait) => setTimeout(resolveWait, 200));
  await rm(projectsDir, { recursive: true, force: true });
}
