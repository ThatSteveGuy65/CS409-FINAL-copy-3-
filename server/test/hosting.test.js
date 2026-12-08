import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { createMemoryRepo } from '../src/repositories/memoryRepo.js';

test('production hosting serves React routes without swallowing API or asset errors', async (t) => {
  const clientDir = await mkdtemp(path.join(tmpdir(), 'illinois-hosting-'));
  await mkdir(path.join(clientDir, 'assets'));
  await writeFile(path.join(clientDir, 'index.html'), '<!doctype html><title>Illinois Spaces</title>');
  await writeFile(path.join(clientDir, 'assets', 'app.js'), 'console.log("app");');
  const app = createApp({ repo: createMemoryRepo({ locations: [] }), verifyToken: async () => null, clientDir });
  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(clientDir, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://localhost:${server.address().port}`;
  for (const route of ['/', '/spots/cif', '/login', '/signup', '/forgot-password', '/reset-password', '/me']) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200, route);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(await response.text(), /Illinois Spaces/);
  }
  assert.equal((await fetch(`${base}/assets/app.js`)).status, 200);
  const health = await fetch(`${base}/api/health`);
  assert.equal((await health.json()).ok, true);
  for (const route of ['/api/missing', '/assets/missing.js', '/.env', '/server/.env', '/package.json']) {
    assert.equal((await fetch(base + route)).status, 404, route);
  }
});
