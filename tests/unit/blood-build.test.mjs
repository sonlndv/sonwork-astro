import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync, readFileSync, existsSync, rmSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanupStages, swapOutput } from '../../blood/build.mjs';

test('cleanup removes only unprotected real stage directories', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'blood-build-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cache = join(root, 'cache'); mkdirSync(cache);
  for (const name of ['site-old', 'site-keep', 'site-prototype', 'compiler-safe', 'download-safe', 'reference']) mkdirSync(join(cache, name));
  symlinkSync(join(cache, 'compiler-safe'), join(cache, 'site-link'));
  writeFileSync(join(cache, 'site-file'), 'safe');
  const link = join(root, 'dist'); symlinkSync(join(cache, 'site-prototype', 'dist'), link);
  cleanupStages(cache, link, [join(cache, 'site-keep')]);
  assert.equal(existsSync(join(cache, 'site-old')), false);
  for (const name of ['site-keep', 'site-prototype', 'site-link', 'site-file', 'compiler-safe', 'download-safe', 'reference']) assert.equal(existsSync(join(cache, name)), true, name);
});

test('failed swap restores prior output and rethrows original error', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'blood-swap-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const output = join(root, 'dist'), dest = join(root, 'new'), previous = join(root, 'previous');
  mkdirSync(output); mkdirSync(dest); writeFileSync(join(output, 'index'), 'old');
  const failure = Error('injected failure');
  assert.throws(() => swapOutput(dest, output, previous, (from, to) => {
    if (from === dest) throw failure;
    renameSync(from, to);
  }), (error) => error === failure);
  assert.equal(readFileSync(join(output, 'index'), 'utf8'), 'old');
  assert.equal(existsSync(previous), false);
});
