import { randomBytes } from 'node:crypto';
import { mkdir, readFile, readdir, rm, rmdir, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const META_DIR = '.coweb';
const META_FILE = 'project.json';
const MAX_TEXT_FILE_BYTES = 2 * 1024 * 1024;
const MAX_PROJECT_FILES = 1000;

const TEXT_EXTENSIONS = new Set([
  '.astro', '.cjs', '.css', '.csv', '.env.example', '.gitignore', '.htm', '.html',
  '.ini', '.java', '.js', '.json', '.jsx', '.md', '.mjs', '.php', '.properties',
  '.py', '.rb', '.scss', '.sh', '.sql', '.svelte', '.toml', '.ts', '.tsx', '.txt',
  '.vue', '.xml', '.yaml', '.yml',
]);

const TEMPLATES = {
  static: {
    runtime: 'static',
    files: {
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CoWeb Project</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main>
    <p class="eyebrow">CoWeb workspace</p>
    <h1>Your project is running.</h1>
    <p>Edit these files yourself or ask an AI model to build the application.</p>
    <button id="hello">Test JavaScript</button>
  </main>
  <script src="app.js"></script>
</body>
</html>
`,
      'styles.css': `:root { color-scheme: dark; font-family: Inter, system-ui, sans-serif; }
* { box-sizing: border-box; }
body { min-height: 100vh; margin: 0; display: grid; place-items: center; background: #0d1017; color: #edf1f7; }
main { width: min(680px, calc(100% - 40px)); padding: 48px; border: 1px solid #3a4456; border-radius: 20px; background: #181e28; }
.eyebrow { color: #7ca7ff; text-transform: uppercase; letter-spacing: .12em; font-size: .75rem; }
h1 { font-size: clamp(2.3rem, 8vw, 5rem); line-height: .95; margin: 12px 0 20px; }
p { color: #b7c1cf; line-height: 1.6; }
button { border: 0; border-radius: 10px; padding: 12px 18px; background: #5b93ff; color: white; font: inherit; cursor: pointer; }
`,
      'app.js': `document.querySelector('#hello').addEventListener('click', () => {
  document.querySelector('#hello').textContent = 'JavaScript works';
});
`,
    },
  },
  php: {
    runtime: 'php',
    files: {
      'index.php': `<?php
$now = new DateTimeImmutable('now');
$visitor = htmlspecialchars($_GET['name'] ?? 'builder', ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CoWeb PHP Project</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main>
    <p class="eyebrow">Real PHP runtime</p>
    <h1>Hello, <?= $visitor ?>.</h1>
    <p>This response was rendered by PHP at <?= $now->format('H:i:s') ?>.</p>
    <form method="get"><input name="name" placeholder="Your name"><button>Render again</button></form>
  </main>
</body>
</html>
`,
      'styles.css': `:root { color-scheme: dark; font-family: Inter, system-ui, sans-serif; }
* { box-sizing: border-box; }
body { min-height: 100vh; margin: 0; display: grid; place-items: center; background: #11131a; color: #f4f6fb; }
main { width: min(700px, calc(100% - 40px)); padding: 48px; border: 1px solid #3c465a; border-radius: 20px; background: #1b202b; }
.eyebrow { color: #a58bff; text-transform: uppercase; letter-spacing: .12em; font-size: .75rem; }
h1 { font-size: clamp(2.5rem, 8vw, 5rem); margin: 12px 0; }
p { color: #bcc5d4; line-height: 1.6; }
form { display: flex; gap: 8px; margin-top: 24px; }
input, button { border-radius: 10px; padding: 12px 14px; font: inherit; }
input { flex: 1; border: 1px solid #4a556b; background: #11151d; color: inherit; }
button { border: 0; background: #765cff; color: white; cursor: pointer; }
`,
    },
  },
  node: {
    runtime: 'node',
    runtimePort: 3000,
    files: {
      'package.json': `{
  "name": "coweb-node-project",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "node server.js"
  }
}
`,
      'server.js': `import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 3000;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

http.createServer(async (req, res) => {
  const clean = normalize(decodeURIComponent((req.url || '/').split('?')[0])).replace(/^(\\.\\.[/\\\\])+/, '');
  const target = join(root, clean === '/' ? 'index.html' : clean);
  if (!target.startsWith(root)) return res.writeHead(403).end('Forbidden');
  try {
    const body = await readFile(target);
    res.writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '0.0.0.0', () => console.log('Node project listening on ' + port));
`,
      'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CoWeb Node Project</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <main>
    <p class="eyebrow">Real Node.js runtime</p>
    <h1 id="title">Your Node project is live.</h1>
    <p>The server, HTML, CSS, and browser JavaScript are separate files.</p>
    <button id="change">Run client JavaScript</button>
  </main>
  <script src="app.js"></script>
</body>
</html>
`,
      'styles.css': `:root { color-scheme: dark; font-family: Inter, system-ui, sans-serif; }
* { box-sizing: border-box; }
body { min-height: 100vh; margin: 0; display: grid; place-items: center; background: #0b1514; color: #effbf8; }
main { width: min(720px, calc(100% - 40px)); padding: 48px; border: 1px solid #27534c; border-radius: 20px; background: #11241f; }
.eyebrow { color: #55d6b2; text-transform: uppercase; letter-spacing: .12em; font-size: .75rem; }
h1 { font-size: clamp(2.4rem, 8vw, 5rem); line-height: 1; margin: 12px 0 18px; }
p { color: #b4cec7; line-height: 1.6; }
button { border: 0; border-radius: 10px; padding: 12px 18px; background: #28a982; color: #07110f; font: inherit; font-weight: 700; cursor: pointer; }
`,
      'app.js': `document.querySelector('#change').addEventListener('click', () => {
  document.querySelector('#title').textContent = 'Client JavaScript works too.';
});
`,
    },
  },
};

function slugify(value) {
  return String(value || 'project')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'project';
}

function fileExtension(path) {
  const name = basename(path).toLowerCase();
  if (name === '.gitignore' || name === '.env.example') return name;
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index) : '';
}

function isTextFile(path) {
  return TEXT_EXTENSIONS.has(fileExtension(path));
}

export function normalizeRuntime(value) {
  return ['auto', 'static', 'php', 'node'].includes(value) ? value : 'auto';
}

export class ProjectStore {
  constructor(root) {
    this.root = resolve(root);
  }

  async init() {
    await mkdir(this.root, { recursive: true });
    await mkdir(join(this.root, META_DIR, 'projects'), { recursive: true });
    await mkdir(join(this.root, META_DIR, 'runtime'), { recursive: true });
  }

  metadataPath(id) {
    this.projectDir(id);
    return join(this.root, META_DIR, 'projects', `${id}.json`);
  }

  runtimeConfigPath(id, filename = 'gateway.conf') {
    this.projectDir(id);
    const clean = basename(String(filename || 'gateway.conf'));
    return join(this.root, META_DIR, 'runtime', `${id}-${clean}`);
  }

  projectDir(id) {
    if (!/^[a-z0-9][a-z0-9-]{2,80}$/i.test(id)) throw new Error('invalid project id');
    const dir = resolve(this.root, id);
    if (dir !== this.root && !dir.startsWith(this.root + sep)) throw new Error('invalid project path');
    return dir;
  }

  safeFilePath(id, filePath) {
    const project = this.projectDir(id);
    const clean = String(filePath || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!clean || clean.includes('\0')) throw new Error('invalid file path');
    if (clean === META_DIR || clean.startsWith(META_DIR + '/')) throw new Error('reserved file path');
    const target = resolve(project, clean);
    if (target !== project && !target.startsWith(project + sep)) throw new Error('file path leaves project');
    return target;
  }

  async createProject(input = {}) {
    await this.init();
    const name = String(input.name || 'Untitled project').trim().slice(0, 100) || 'Untitled project';
    const templateKey = TEMPLATES[input.template] ? input.template : (TEMPLATES[input.runtime] ? input.runtime : 'static');
    const template = TEMPLATES[templateKey];
    const id = `${slugify(name)}-${randomBytes(4).toString('hex')}`;
    const project = this.projectDir(id);
    const now = new Date().toISOString();
    const metadata = {
      id,
      name,
      runtime: normalizeRuntime(input.runtime || template.runtime),
      runtimePort: Number(input.runtimePort || template.runtimePort) || null,
      network: input.network === 'outbound' ? 'outbound' : 'isolated',
      createdAt: now,
      updatedAt: now,
    };

    await mkdir(project, { recursive: true });
    for (const [path, content] of Object.entries(template.files)) {
      const target = this.safeFilePath(id, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content, 'utf8');
    }
    await this.writeMetadata(metadata);
    return metadata;
  }

  async writeMetadata(metadata) {
    await this.init();
    await writeFile(this.metadataPath(metadata.id), JSON.stringify(metadata, null, 2) + '\n', 'utf8');
  }

  async getProject(id) {
    try {
      return JSON.parse(await readFile(this.metadataPath(id), 'utf8'));
    } catch (error) {
      const legacyDir = join(this.projectDir(id), META_DIR);
      try {
        const metadata = JSON.parse(await readFile(join(legacyDir, META_FILE), 'utf8'));
        await this.writeMetadata(metadata);
        await rm(join(legacyDir, META_FILE), { force: true });
        await rmdir(legacyDir).catch(() => {});
        return metadata;
      } catch {
        throw error;
      }
    }
  }

  async updateProject(id, patch = {}) {
    const current = await this.getProject(id);
    const next = {
      ...current,
      name: patch.name === undefined ? current.name : (String(patch.name).trim().slice(0, 100) || current.name),
      runtime: patch.runtime === undefined ? current.runtime : normalizeRuntime(patch.runtime),
      runtimePort: patch.runtimePort === undefined ? current.runtimePort : (Number(patch.runtimePort) || null),
      network: patch.network === undefined ? current.network : (patch.network === 'outbound' ? 'outbound' : 'isolated'),
      updatedAt: new Date().toISOString(),
    };
    await this.writeMetadata(next);
    return next;
  }

  async touch(id) {
    return this.updateProject(id, {});
  }

  async listProjects() {
    await this.init();
    const entries = await readdir(this.root, { withFileTypes: true });
    const projects = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      try { projects.push(await this.getProject(entry.name)); } catch { /* ignore incomplete folders */ }
    }
    return projects.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  async listFiles(id) {
    const root = this.projectDir(id);
    const files = [];
    const walk = async (dir) => {
      if (files.length >= MAX_PROJECT_FILES) return;
      const entries = await readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (files.length >= MAX_PROJECT_FILES) break;
        if ([META_DIR, 'node_modules', '.next', '.svelte-kit', '.nuxt', '.git'].includes(entry.name)) continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) await walk(full);
        else if (entry.isFile()) {
          const info = await stat(full);
          const path = relative(root, full).split(sep).join('/');
          files.push({ path, size: info.size, modifiedAt: info.mtime.toISOString(), text: isTextFile(path) });
        }
      }
    };
    await walk(root);
    return files.sort((a, b) => a.path.localeCompare(b.path));
  }

  async readTextFile(id, path) {
    const target = this.safeFilePath(id, path);
    const info = await stat(target);
    if (!info.isFile()) throw new Error('not a file');
    if (info.size > MAX_TEXT_FILE_BYTES) throw new Error('file is too large to edit');
    if (!isTextFile(path)) throw new Error('binary files cannot be edited as text');
    return readFile(target, 'utf8');
  }

  async writeTextFile(id, path, content) {
    if (!isTextFile(path)) throw new Error('unsupported text file type');
    const text = String(content ?? '');
    if (Buffer.byteLength(text, 'utf8') > MAX_TEXT_FILE_BYTES) throw new Error('file is too large');
    const target = this.safeFilePath(id, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, text, 'utf8');
    await this.touch(id);
    return { path: String(path).replace(/\\/g, '/'), size: Buffer.byteLength(text, 'utf8') };
  }

  async writeTextFiles(id, files) {
    if (!Array.isArray(files) || !files.length) throw new Error('files are required');
    if (files.length > 100) throw new Error('too many files in one update');
    const written = [];
    for (const file of files) written.push(await this.writeTextFile(id, file.path, file.content));
    return written;
  }
}

export async function detectProjectRuntime(store, id, requested = 'auto') {
  const explicit = normalizeRuntime(requested);
  if (explicit !== 'auto') return explicit;
  const metadata = await store.getProject(id);
  if (metadata.runtime && metadata.runtime !== 'auto') return normalizeRuntime(metadata.runtime);
  const files = await store.listFiles(id);
  const paths = new Set(files.map((file) => file.path.toLowerCase()));
  if (paths.has('package.json')) return 'node';
  if (files.some((file) => file.path.toLowerCase().endsWith('.php'))) return 'php';
  return 'static';
}
