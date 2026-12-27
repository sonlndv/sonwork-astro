import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

async function fixture(t, executable) {
  const cwd = await mkdtemp(join(tmpdir(), 'sonwork-lh-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await mkdir(join(cwd, 'dist'));
  await mkdir(join(cwd, 'node_modules/.bin'), { recursive: true });
  const gitSHA = 'a'.repeat(40);
  await writeFile(join(cwd, 'dist/release.json'), JSON.stringify({ gitSHA }));
  for (const page of ['index', 'about']) await writeFile(join(cwd, `dist/${page}.html`), '<h1>Example</h1>');
  await writeFile(join(cwd, 'node_modules/.bin/lhci'), `#!/usr/bin/env node\n${executable}`, { mode: 0o755 });
  return spawn(process.execPath, [resolve('scripts/run-local-check.mjs'), 'lh', '--parallel'], {
    cwd, env: { ...process.env, GITHUB_SHA: gitSHA }, stdio: ['ignore', 'pipe', 'inherit'],
  });
}

test('a failing Lighthouse worker fails the command after both workers finish', { skip: process.platform === 'win32' }, async t => {
  const child = await fixture(t, `
    const url = new URL(require(process.cwd() + '/lighthouserc.json').ci.collect.url[0]);
    console.log(url.pathname);
    if (url.pathname === '/') process.exitCode = 17;
  `);
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  assert.deepEqual(await once(child, 'close'), [17, null]);
  assert.deepEqual(output.trim().split('\n').sort(), ['/', '/about']);
});

test('a graceful worker exit cannot turn cancellation into success', { skip: process.platform === 'win32' }, async t => {
  const child = await fixture(t, `
    process.on('SIGTERM', () => process.exit(0));
    console.log('ready');
    setTimeout(() => process.exit(2), 5000);
  `);
  const closed = once(child, 'close');
  let output = '';
  for await (const chunk of child.stdout) {
    output += chunk;
    if (output.trim().split('\n').length === 2) child.kill('SIGTERM');
  }
  assert.deepEqual(await closed, [143, null]);
});
