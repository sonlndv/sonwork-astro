import test from 'node:test';
import assert from 'node:assert/strict';
import { terrainPlatePlacement } from '../../src/lib/horizon-prints.js';

test('the clear terrain margins stay beyond the widest source crop', () => {
  const plateWidth = 3400;
  const w = 320 * 1.5;
  for (const [layer, left, right] of [[0, 100, 360], [1, 180, 450]]) {
    // A deeper scene only stretches the plate and samples less of the source.
    const { width, x } = terrainPlatePlacement(w, 0, layer);
    const sourceStep = plateWidth / width;
    assert.ok(-x * sourceStep >= left + 2 * sourceStep);
    assert.ok((w - x) * sourceStep <= plateWidth - right - 2 * sourceStep);
  }
});
