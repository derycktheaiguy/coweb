import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ProjectStore, detectProjectRuntime } from '../src/server/project-store.mjs';
import { buildDockerRunArgs, buildGatewayArgs, buildGatewayConfig, containerName, detectNodePort, gatewayName, parsePublishedPort, securityArgs } from '../src/server/docker-runtime.mjs';

async function withStore(run) {
  const root = await mkdtemp(join(tmpdir(), 'coweb-test-'));
  const store = new ProjectStore(root);
  try {
    await store.init();
    await run(store, root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test('creates durable multi-file projects from each supported template', async () => {
  await withStore(async (store) => {
    for (const template of ['static', 'php', 'node']) {
      const project = await store.createProject({ name: `${template} demo`, template, runtime: 'auto' });
      const files = await store.listFiles(project.id);
      assert.ok(files.length >= 2);
      assert.equal(await detectProjectRuntime(store, project.id), template);
      assert.ok(files.every((file) => !file.path.startsWith('.coweb/')));
      await assert.rejects(() => access(join(store.projectDir(project.id), '.coweb', 'project.json')));
      await access(store.metadataPath(project.id));
    }
  });
});

test('reads and writes project text files while rejecting traversal and metadata access', async () => {
  await withStore(async (store) => {
    const project = await store.createProject({ name: 'safe project', template: 'static' });
    await store.writeTextFile(project.id, 'src/example.js', 'export const value = 42;\n');
    assert.equal(await store.readTextFile(project.id, 'src/example.js'), 'export const value = 42;\n');
    await assert.rejects(() => store.writeTextFile(project.id, '../escape.js', 'bad'), /leaves project/);
    await assert.rejects(() => store.readTextFile(project.id, '.coweb/project.json'), /reserved/);
  });
});

test('migrates legacy in-project metadata without deleting unrelated reserved files', async () => {
  await withStore(async (store) => {
    const project = await store.createProject({ name: 'legacy project', template: 'static' });
    const metadata = await readFile(store.metadataPath(project.id), 'utf8');
    await rm(store.metadataPath(project.id));
    const legacyDir = join(store.projectDir(project.id), '.coweb');
    await mkdir(legacyDir, { recursive: true });
    await writeFile(join(legacyDir, 'project.json'), metadata);
    await writeFile(join(legacyDir, 'keep.txt'), 'preserve me');

    assert.equal((await store.getProject(project.id)).id, project.id);
    await access(store.metadataPath(project.id));
    assert.equal(await readFile(join(legacyDir, 'keep.txt'), 'utf8'), 'preserve me');
    await assert.rejects(() => access(join(legacyDir, 'project.json')));
  });
});

test('runtime detection prioritizes Node manifests, then PHP, then static assets', async () => {
  await withStore(async (store) => {
    const project = await store.createProject({ name: 'detect', template: 'static', runtime: 'auto' });
    assert.equal(await detectProjectRuntime(store, project.id), 'static');
    await store.writeTextFile(project.id, 'feature.php', '<?php echo "ok";');
    assert.equal(await detectProjectRuntime(store, project.id), 'php');
    await store.writeTextFile(project.id, 'package.json', '{"scripts":{"dev":"node server.js"}}');
    assert.equal(await detectProjectRuntime(store, project.id), 'node');
  });
});

test('Docker run arguments keep projects localhost-only and apply container restrictions', () => {
  const project = { id: 'sample-1234', runtimePort: null, network: 'isolated' };
  const result = buildDockerRunArgs({ project, runtime: 'php', workspace: 'C:\\Users\\demo\\.coweb\\projects\\sample-1234' });
  const joined = result.args.join(' ');
  assert.equal(result.internalPort, 8080);
  assert.match(joined, /coweb-runtime-internal/);
  assert.match(joined, /no-new-privileges:true/);
  assert.match(joined, /--cap-drop ALL/);
  assert.match(joined, /target=\/workspace,readonly/);
  assert.doesNotMatch(joined, /docker\.sock/i);
  assert.doesNotMatch(joined, /--publish/);
  assert.equal(containerName(project.id), 'coweb-sample-1234');
  assert.ok(securityArgs().includes('--read-only'));

  const gatewayConfigPath = 'C:\\Users\\demo\\.coweb\\projects\\.coweb\\runtime\\sample-1234-gateway.conf';
  const gateway = buildGatewayArgs(project.id, 8080, gatewayConfigPath).join(' ');
  assert.match(gateway, /127\.0\.0\.1:0:8080/);
  assert.match(gateway, /--network bridge --network coweb-runtime-internal/);
  assert.match(gateway, /nginx:1\.27-alpine/);
  assert.match(gateway, /target=\/etc\/coweb\/nginx\.conf,readonly/);
  assert.equal(gatewayName(project.id), 'coweb-sample-1234-gateway');
  assert.doesNotMatch(gateway, /docker\.sock/i);
  const config = buildGatewayConfig(project.id, 8080);
  assert.match(config, /proxy_pass http:\/\/coweb-sample-1234:8080/);
  assert.match(config, /location \^~ \/\.coweb\//);

  const outbound = buildDockerRunArgs({ project: { ...project, network: 'outbound' }, runtime: 'php', workspace: '/workspace' }).args.join(' ');
  assert.match(outbound, /127\.0\.0\.1:0:8080/);
});

test('Node framework ports and published host ports are detected', async () => {
  const root = await mkdtemp(join(tmpdir(), 'coweb-node-port-'));
  try {
    await writeFile(join(root, 'package.json'), JSON.stringify({ devDependencies: { vite: '^7.0.0' } }));
    assert.equal(await detectNodePort(root), 5173);
    assert.equal(parsePublishedPort('127.0.0.1:49167'), 49167);
    assert.equal(parsePublishedPort('0.0.0.0:32780\n[::]:32780'), 32780);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
