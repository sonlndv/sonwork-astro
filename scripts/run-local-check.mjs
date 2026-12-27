import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { lighthouseBatches } from './lighthouse-batches.mjs';
import { startServer } from './serve-dist.mjs';
import { buildSha } from './build-release.mjs';

const mode = process.argv[2];
assert.ok(['e2e', 'lh'].includes(mode), 'Expected e2e or lh');
const args = process.argv.slice(3);
const parallel = mode === 'lh' && args[0] === '--parallel';
const active = new Set();
const detached = parallel && process.platform !== 'win32';
let cancelled = 0;
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  cancelled = signal === 'SIGINT' ? 130 : 143;
  for (const child of active) {
    if (!child.pid) continue;
    try {
      if (detached) process.kill(-child.pid, signal);
      else child.kill(signal);
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  }
});

async function run(command, args, base, cwd) {
  if (cancelled) return cancelled;
  const child = spawn(resolve('node_modules/.bin', command), args, {
    cwd, detached, stdio: 'inherit', env: { ...process.env, TEST_BASE_URL: base },
  });
  active.add(child);
  try {
    const [code] = await once(child, 'exit');
    return code ?? 1;
  } finally {
    active.delete(child);
  }
}

const server = await startServer('dist', 0, { compress: mode === 'lh' });

try {
  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(`${base}/release.json`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).gitSHA, buildSha(), 'Build must match this checkout');
  if (parallel) {
    assert.equal(args.length, 1, 'Parallel Lighthouse uses the complete checked-in policy');
    process.env.TEST_BASE_URL = base;
    const { default: config } = await import('../lighthouserc.cjs');
    const batches = lighthouseBatches(config.ci);
    // LHCI clears reports in its working directory before collection. Never share it.
    await mkdir('.lighthouseci', { recursive: true });
    const results = await Promise.allSettled(batches.map(async ci => {
      const cwd = await mkdtemp('.lighthouseci/batch-');
      await writeFile(join(cwd, 'lighthouserc.json'), JSON.stringify({ ci }));
      return run('lhci', ['autorun'], base, cwd);
    }));
    for (const result of results) {
      if (result.status === 'rejected') throw result.reason;
      if (result.value !== 0) process.exitCode = result.value;
    }
  } else {
    const [command, action] = mode === 'e2e' ? ['playwright', 'test'] : ['lhci', 'autorun'];
    process.exitCode = await run(command, [action, ...args], base);
  }
} finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  if (parallel && cancelled) process.exitCode = cancelled;
}
