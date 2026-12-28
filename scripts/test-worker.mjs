import './assert-release-env.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { buildSha } from './build-release.mjs';
import assert from 'node:assert/strict';
import { verifyRelease } from './verify-release.mjs';
import { createArtifact, verifyArtifact } from './release-artifact.mjs';
import { publicationScope, PRIVATE_PREVIEW_ROUTES } from './publication-scope.mjs';

const fromPreview = process.argv.includes('--from-preview');
const usePreview = process.argv.includes('--use-preview');
assert.ok(!usePreview || fromPreview, '--use-preview requires --from-preview');
const outputIndex = process.argv.indexOf('--artifact-output');
const artifactDirectory = outputIndex < 0 ? undefined : resolve(process.argv[outputIndex + 1] ?? assert.fail('--artifact-output requires a directory'));
const openMausPath = '/series/how-i-use-openmaus';
const openMausSlug = 'openmaus-explained';
if (fromPreview) {
  if (!usePreview) {
    const preview = spawn('npm', ['run', 'build:preview'], { stdio: 'inherit' });
    const [code] = await once(preview, 'exit');
    assert.equal(code, 0, 'preview fixture build must succeed');
  }
  assert.ok(existsSync('dist/writing/a-keyboard-plugin-is-done-when-it-types.html'));
  assert.ok(existsSync('dist/series/me/the-joy-of-malleable-products.html'));
  assert.ok(existsSync(`dist${openMausPath}/${openMausSlug}.html`), 'preview must include the one bilingual OpenMaus note page');
  const scope = publicationScope();
  for (const path of PRIVATE_PREVIEW_ROUTES) {
    assert.equal(existsSync(`dist${path}.html`), !scope.isPublicProjection, 'Private preview preserves draft routes; public source excludes them');
  }
  const previewFeed = readFileSync('dist/rss.xml', 'utf8');
  assert.equal((previewFeed.match(/<item>/g) ?? []).length, 5, 'preview RSS must carry three original draft posts, the Me note and one logical OpenMaus note');
  assert.ok(previewFeed.includes(`${openMausPath}/${openMausSlug}`), 'preview RSS must include the OpenMaus note');
  for (const privatePath of PRIVATE_PREVIEW_ROUTES) assert.ok(!previewFeed.includes(privatePath), 'private Series/Notes must not enter preview RSS');
  console.log('Preview fixture: three draft posts, Me and one logical OpenMaus note present in RSS before Wrangler starts');
}

const temporary = mkdtempSync(join(tmpdir(), 'sonwork-runtime-'));
let base;
let worker;
async function stopWorker() {
  if (worker && worker.exitCode === null && worker.signalCode === null) {
    const exited = once(worker, 'exit');
    worker.kill('SIGTERM');
    await exited;
  }
}
async function startWorker(extra = []) {
  const reservation = createServer();
  await new Promise((resolve, reject) => { reservation.once('error', reject); reservation.listen(0, '127.0.0.1', resolve); });
  const port = reservation.address().port;
  await new Promise(resolve => reservation.close(resolve));
  base = `http://127.0.0.1:${port}`;
  let ready = false;
  let output = '';
  worker = spawn('node_modules/.bin/wrangler', ['dev', '--local', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', '0', '--persist-to', temporary, ...extra], {
    stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false' },
  });
  worker.stdout.pipe(process.stdout); worker.stderr.pipe(process.stderr);
  worker.stdout.on('data', chunk => { output += chunk; ready = output.includes(`Ready on ${base}`); });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (worker.exitCode !== null || worker.signalCode !== null) throw new Error(`Wrangler exited ${worker.exitCode ?? worker.signalCode}`);
    if (ready) {
      const response = await fetch(`${base}/release.json`);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).gitSHA, buildSha(), 'Worker must serve this checkout release');
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error('Local Wrangler did not start');
}
try {
  // Always exercise the guarded normal command: a preview cannot survive Wrangler's build.
  await startWorker();
  assert.ok(!existsSync('dist/writing/a-keyboard-plugin-is-done-when-it-types.html'), 'Wrangler must rebuild production');
  assert.ok(existsSync('dist/series/me/the-joy-of-malleable-products.html'), 'approved Me note must be in the production build');
  assert.ok(existsSync(`dist${openMausPath}.html`), 'approved OpenMaus collection must be in the production build');
  assert.ok(existsSync(`dist${openMausPath}/${openMausSlug}.html`), 'production must include the one bilingual OpenMaus note page');
  assert.ok(!existsSync(`dist${openMausPath}/${openMausSlug}-en.html`), 'the old English-only URL must give way to its canonical redirect');
  assert.ok(!existsSync(`dist${openMausPath}/${openMausSlug}-vi.html`), 'the old Vietnamese-only URL must give way to its canonical redirect');
  assert.ok(!existsSync('dist/writing/the-joy-of-malleable-products.html'), 'the old article asset must give way to its canonical redirect');
  assert.ok(!existsSync('dist/writing.html'), 'Writing must no longer be a public section');
  for (const slug of ['a-new-default-must-not-break-the-old-one', 'no-answer-leaves-the-server']) {
    assert.ok(!existsSync(`dist/writing/${slug}.html`), `Wrangler must rebuild production without draft ${slug}`);
  }
  assert.ok(!existsSync('dist/series/always-on-agents/available-isnt-always-thinking.html'), 'conceptual note must remain unpublished');
  assert.ok(!existsSync('dist/series/always-on-agents.html'), 'preserved Always-on series must remain a private draft, not a published upcoming-series lesson');
  const productionFeed = readFileSync('dist/rss.xml', 'utf8');
  assert.equal(productionFeed.match(/<item>/g)?.length, 2, 'production RSS must contain exactly one Me item and one logical OpenMaus item');
  assert.ok(productionFeed.includes(`${openMausPath}/${openMausSlug}`), 'production RSS must include the OpenMaus note');
  assert.match(productionFeed, /the-joy-of-malleable-products/);
  assert.doesNotMatch(productionFeed, /a-keyboard-plugin-is-done-when-it-types|a-new-default-must-not-break-the-old-one|no-answer-leaves-the-server/);
  console.log('Wrangler production rebuild: three drafts absent; Me and one logical OpenMaus note present with exactly two RSS items');
  const { gitSHA, renderer } = JSON.parse(readFileSync('dist/release.json', 'utf8'));
  assert.equal(renderer, 'blood', 'Wrangler must package the native Blood release, not an Astro preview');
  if (artifactDirectory) {
    await stopWorker();
    createArtifact(artifactDirectory, gitSHA);
    await startWorker(['--config', join(artifactDirectory, 'wrangler.json'), '--no-bundle']);
  }
  await verifyRelease(base, gitSHA, process.env.WORKER_INVENTORY ?? join(temporary, 'http-inventory.json'));
  // Prove stale releases fail closed.
  await assert.rejects(() => verifyRelease(base, '0'.repeat(40)), /Release identity failed/);
  console.log('Wrong-SHA negative control: rejected');
  if (process.argv.includes('--browser')) {
    const browser = spawn('node_modules/.bin/playwright', ['test', '--config', 'playwright.production.config.ts'], { stdio: 'inherit', env: { ...process.env, PRODUCTION_BASE_URL: base } });
    const [code] = await once(browser, 'exit');
    if (code !== 0) throw new Error(`Production browser tests exited ${code}`);
  }
  await stopWorker();
  if (artifactDirectory) {
    rmSync(join(artifactDirectory, '.wrangler'), { recursive: true, force: true });
    verifyArtifact(artifactDirectory, gitSHA);
    console.log('Verified exact production artifact: HTTP, browser, SHA and file integrity');
  }
} finally {
  await stopWorker();
}
