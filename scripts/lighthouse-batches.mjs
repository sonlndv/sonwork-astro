import assert from 'node:assert/strict';

// Keep all three measurements and the draft/public policy for a URL in one LHCI process.
export function lighthouseBatches(ci) {
  const { url } = ci.collect;
  const { assertMatrix } = ci.assert;
  assert.ok(url.length, 'No pages to audit');
  assert.equal(assertMatrix.length, url.length, 'Missing Lighthouse policy');
  url.forEach((page, i) => {
    assert.match(page, new RegExp(assertMatrix[i].matchingUrlPattern), 'Lighthouse policy mismatch');
  });
  return [0, 1].slice(0, url.length).map(lane => {
    const inLane = (_, i) => i % 2 === lane;
    return {
      ...ci,
      collect: { ...ci.collect, url: url.filter(inLane) },
      assert: { ...ci.assert, assertMatrix: assertMatrix.filter(inLane) },
    };
  });
}
