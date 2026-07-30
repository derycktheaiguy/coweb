import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { detectProjectRuntime } from './project-store.mjs';

const MANAGED_LABEL = 'io.coweb.managed';
const PROJECT_LABEL = 'io.coweb.project';
const INTERNAL_NETWORK = 'coweb-runtime-internal';

const RUNTIMES = {
  static: {
    image: 'busybox:1.36',
    port: 8080,
    readOnlyWorkspace: true,
    command: ['httpd', '-f', '-p', '8080', '-h', '/workspace'],
  },
  php: {
    image: 'php:8.3-cli-alpine',
    port: 8080,
    readOnlyWorkspace: true,
    command: ['php', '-S', '0.0.0.0:8080', '-t', '/workspace'],
  },
  node: {
    image: 'node:22-alpine',
    port: 3000,
    readOnlyWorkspace: true,
    command: ['sh', '-lc', `
if node -e "const p=require('./package.json');process.exit(p.scripts&&p.scripts.dev?0:1)"; then
  exec npm run dev -- --host 0.0.0.0
elif node -e "const p=require('./package.json');process.exit(p.scripts&&p.scripts.start?0:1)"; then
  exec npm start
elif [ -f server.js ]; then
  exec node server.js
elif [ -f index.js ]; then
  exec node index.js
else
  echo "No dev/start script, server.js, or index.js was found." >&2
  exit 1
fi
`.trim()],
  },
};

export function containerName(projectId) {
  return `coweb-${String(projectId).toLowerCase().replace(/[^a-z0-9_.-]/g, '-').slice(0, 90)}`;
}

export function parsePublishedPort(value) {
  const match = String(value || '').trim().match(/:(\d+)\s*$/m);
  return match ? Number(match[1]) : null;
}

export function securityArgs() {
  return [
    '--init',
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges:true',
    '--pids-limit', '256',
    '--memory', '1g',
    '--cpus', '1.5',
    '--read-only',
    '--tmpfs', '/tmp:rw,noexec,nosuid,size=64m',
  ];
}

function mountArg(source, target, readOnly = false) {
  return `type=bind,source=${source},target=${target}${readOnly ? ',readonly' : ''}`;
}

function volumeArg(source, target) {
  return `type=volume,source=${source},target=${target}`;
}

export function buildDockerRunArgs({ project, runtime, workspace }) {
  const spec = RUNTIMES[runtime];
  if (!spec) throw new Error(`unsupported runtime: ${runtime}`);
  const port = Number(project.runtimePort) || spec.port;
  const name = containerName(project.id);
  const args = [
    'run', '-d',
    '--name', name,
    '--label', `${MANAGED_LABEL}=true`,
    '--label', `${PROJECT_LABEL}=${project.id}`,
    ...securityArgs(),
    '--workdir', '/workspace',
    '--mount', mountArg(workspace, '/workspace', spec.readOnlyWorkspace),
    '--publish', `127.0.0.1::${port}`,
    '--env', `PORT=${port}`,
    '--env', 'HOST=0.0.0.0',
    '--network', project.network === 'outbound' ? 'bridge' : INTERNAL_NETWORK,
  ];

  if (runtime === 'node') {
    args.push(
      '--mount', volumeArg(`${name}-node-modules`, '/workspace/node_modules'),
      '--mount', volumeArg(`${name}-npm-cache`, '/root/.npm'),
      '--mount', volumeArg(`${name}-next-cache`, '/workspace/.next'),
      '--mount', volumeArg(`${name}-svelte-cache`, '/workspace/.svelte-kit'),
      '--mount', volumeArg(`${name}-nuxt-cache`, '/workspace/.nuxt'),
    );
  }

  args.push(spec.image, ...spec.command);
  return { args, internalPort: port, image: spec.image };
}

function friendlyDockerError(error) {
  const text = String(error?.message || error || 'Docker command failed');
  if (/cannot connect|failed to connect|docker daemon|pipe\/docker|is the docker daemon running/i.test(text)) {
    return new Error('Docker is installed but not running. Start Docker Desktop (or the Docker daemon), then try Run again.');
  }
  if (/not recognized|ENOENT|spawn docker/i.test(text)) {
    return new Error('Docker was not found. Install Docker Desktop or Docker Engine, then restart CoWeb.');
  }
  return new Error(text.replace(/^docker:\s*/i, '').slice(0, 1200));
}

export function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: { ...process.env, ...(options.env || {}) },
      shell: false,
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(value);
    };
    const timer = setTimeout(() => {
      child.kill();
      finish(reject, new Error(`${command} timed out after ${options.timeoutMs || 120000}ms`));
    }, options.timeoutMs || 120000);
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => finish(reject, error));
    child.on('close', (code) => {
      const result = { code, stdout: stdout.trim(), stderr: stderr.trim() };
      if (code === 0 || options.allowFailure) finish(resolve, result);
      else finish(reject, new Error((stderr || stdout || `${command} exited with ${code}`).trim()));
    });
    if (options.input !== undefined) child.stdin.end(String(options.input));
  });
}

export class DockerRuntimeManager {
  constructor(store, options = {}) {
    this.store = store;
    this.run = options.run || runCommand;
  }

  async dockerInfo() {
    try {
      const result = await this.run('docker', ['version', '--format', '{{json .Server}}'], { timeoutMs: 15000 });
      const info = JSON.parse(result.stdout || '{}');
      return { available: true, version: info.Version || '', os: info.Os || '', arch: info.Arch || '' };
    } catch (error) {
      const friendly = friendlyDockerError(error);
      return { available: false, error: friendly.message };
    }
  }

  async requireDocker() {
    const info = await this.dockerInfo();
    if (!info.available) throw new Error(info.error);
    return info;
  }

  async ensureInternalNetwork() {
    const inspect = await this.run('docker', ['network', 'inspect', INTERNAL_NETWORK], { allowFailure: true, timeoutMs: 15000 });
    if (inspect.code === 0) return;
    try {
      await this.run('docker', ['network', 'create', '--internal', '--label', `${MANAGED_LABEL}=true`, INTERNAL_NETWORK], { timeoutMs: 30000 });
    } catch (error) {
      if (!/already exists/i.test(error.message)) throw error;
    }
  }

  async projectHasDependencies(projectId) {
    try {
      const raw = await this.store.readTextFile(projectId, 'package.json');
      const pkg = JSON.parse(raw);
      return Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}), ...(pkg.optionalDependencies || {}) }).length > 0;
    } catch {
      return false;
    }
  }

  async prepareNodeDependencies(project, workspace) {
    if (!await this.projectHasDependencies(project.id)) return { installed: false };
    const name = containerName(project.id);
    const installScript = `
if [ -f package-lock.json ] || [ -f npm-shrinkwrap.json ]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund --no-package-lock
fi
`.trim();
    const args = [
      'run', '--rm',
      '--name', `${name}-install`,
      '--label', `${MANAGED_LABEL}=true`,
      '--label', `${PROJECT_LABEL}=${project.id}`,
      '--cap-drop', 'ALL',
      '--security-opt', 'no-new-privileges:true',
      '--pids-limit', '256',
      '--memory', '1g',
      '--cpus', '1.5',
      '--workdir', '/workspace',
      '--mount', mountArg(workspace, '/workspace', true),
      '--mount', volumeArg(`${name}-node-modules`, '/workspace/node_modules'),
      '--mount', volumeArg(`${name}-npm-cache`, '/root/.npm'),
      '--network', 'bridge',
      RUNTIMES.node.image,
      'sh', '-lc', installScript,
    ];
    try {
      await this.run('docker', args, { timeoutMs: 10 * 60 * 1000 });
      return { installed: true };
    } catch (error) {
      throw new Error(`Dependency installation failed: ${error.message}`);
    }
  }

  async inspectManagedContainer(projectId) {
    const name = containerName(projectId);
    const result = await this.run('docker', ['inspect', name], { allowFailure: true, timeoutMs: 15000 });
    if (result.code !== 0) return null;
    let data;
    try { data = JSON.parse(result.stdout)?.[0]; } catch { return null; }
    if (data?.Config?.Labels?.[MANAGED_LABEL] !== 'true' || data?.Config?.Labels?.[PROJECT_LABEL] !== projectId) {
      throw new Error(`Refusing to manage container ${name} because its CoWeb ownership labels do not match.`);
    }
    return data;
  }

  async stop(projectId) {
    await this.requireDocker();
    const container = await this.inspectManagedContainer(projectId);
    if (!container) return { stopped: false, status: 'stopped' };
    await this.run('docker', ['rm', '-f', containerName(projectId)], { timeoutMs: 30000 });
    return { stopped: true, status: 'stopped' };
  }

  async start(projectId, requestedRuntime = 'auto') {
    await this.requireDocker();
    const project = await this.store.getProject(projectId);
    const runtime = await detectProjectRuntime(this.store, projectId, requestedRuntime);
    const workspace = this.store.projectDir(projectId);
    const effectiveProject = runtime === 'node' && !project.runtimePort
      ? { ...project, runtimePort: await detectNodePort(workspace) }
      : project;

    const existing = await this.inspectManagedContainer(projectId);
    if (existing) await this.run('docker', ['rm', '-f', containerName(projectId)], { timeoutMs: 30000 });
    if (effectiveProject.network !== 'outbound') await this.ensureInternalNetwork();
    if (runtime === 'node') await this.prepareNodeDependencies(effectiveProject, workspace);

    const spec = buildDockerRunArgs({ project: effectiveProject, runtime, workspace });
    try {
      await this.run('docker', spec.args, { timeoutMs: 5 * 60 * 1000 });
    } catch (error) {
      throw friendlyDockerError(error);
    }

    const port = await this.waitForPort(projectId, spec.internalPort);
    return {
      projectId,
      runtime,
      image: spec.image,
      status: 'running',
      port,
      previewUrl: port ? `http://127.0.0.1:${port}/` : null,
      network: effectiveProject.network,
    };
  }

  async waitForPort(projectId, internalPort) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const result = await this.run('docker', ['port', containerName(projectId), `${internalPort}/tcp`], { allowFailure: true, timeoutMs: 10000 });
      const port = parsePublishedPort(result.stdout);
      if (port) return port;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return null;
  }

  async status(projectId) {
    const info = await this.dockerInfo();
    if (!info.available) return { projectId, status: 'unavailable', docker: info };
    const project = await this.store.getProject(projectId);
    const runtime = await detectProjectRuntime(this.store, projectId, project.runtime);
    const container = await this.inspectManagedContainer(projectId);
    if (!container) return { projectId, runtime, status: 'stopped', docker: info };
    const internalPort = runtime === 'node' && !project.runtimePort
      ? await detectNodePort(this.store.projectDir(projectId))
      : (Number(project.runtimePort) || RUNTIMES[runtime]?.port);
    const port = internalPort ? parsePublishedPort((await this.run('docker', ['port', containerName(projectId), `${internalPort}/tcp`], { allowFailure: true, timeoutMs: 10000 })).stdout) : null;
    return {
      projectId,
      runtime,
      status: container.State?.Running ? 'running' : (container.State?.Status || 'stopped'),
      port,
      previewUrl: port ? `http://127.0.0.1:${port}/` : null,
      network: project.network,
      docker: info,
    };
  }

  async logs(projectId, tail = 200) {
    await this.requireDocker();
    const container = await this.inspectManagedContainer(projectId);
    if (!container) return { logs: '', status: 'stopped' };
    const safeTail = Math.min(Math.max(Number(tail) || 200, 1), 2000);
    const result = await this.run('docker', ['logs', '--tail', String(safeTail), containerName(projectId)], { allowFailure: true, timeoutMs: 30000 });
    return { logs: [result.stdout, result.stderr].filter(Boolean).join('\n'), status: container.State?.Status || 'unknown' };
  }
}

export async function detectNodePort(workspace, fallback = 3000) {
  try {
    const pkg = JSON.parse(await readFile(join(workspace, 'package.json'), 'utf8'));
    const all = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    if (all.vite || all['@vitejs/plugin-react'] || all.svelte || all.vue) return 5173;
    return fallback;
  } catch {
    return fallback;
  }
}
