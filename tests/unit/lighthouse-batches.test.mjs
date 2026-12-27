import assert from 'node:assert/strict';
import test from 'node:test';
import { lighthouseBatches } from '../../scripts/lighthouse-batches.mjs';

function config(routes) {
  return {
    collect: { url: routes, numberOfRuns: 3, settings: { formFactor: 'mobile' } },
    assert: { assertMatrix: routes.map((url, i) => ({ matchingUrlPattern: `^${url}$`, assertions: { seo: i } })) },
    upload: { target: 'filesystem' },
  };
}

test('two workers cover every route once with its own policy and all three runs', () => {
  const input = config(['/a', '/b', '/draft', '/d', '/e']);
  const before = structuredClone(input);
  const batches = lighthouseBatches(input);
  assert.deepEqual(batches.map(b => b.collect.url), [['/a', '/draft', '/e'], ['/b', '/d']]);
  for (const batch of batches) {
    assert.equal(batch.collect.numberOfRuns, 3);
    assert.deepEqual(batch.collect.settings, before.collect.settings);
    assert.deepEqual(batch.upload, before.upload);
    assert.deepEqual(batch.assert.assertMatrix, batch.collect.url.map(url => before.assert.assertMatrix[before.collect.url.indexOf(url)]));
  }
  assert.deepEqual(input, before);
});

test('one page starts one worker; an empty build or mismatched policy fails closed', () => {
  assert.deepEqual(lighthouseBatches(config(['/'])), [config(['/'])]);
  assert.throws(() => lighthouseBatches(config([])), /no pages/i);
  const broken = config(['/a', '/b']);
  broken.assert.assertMatrix.reverse();
  assert.throws(() => lighthouseBatches(broken), /policy/i);
  broken.assert.assertMatrix.pop();
  assert.throws(() => lighthouseBatches(broken), /policy/i);
});
