import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceWake, windTime } from '../../src/lib/horizon-flow.js';

test('the wake advances locally rather than jumping when a long cruise changes speed', () => {
  let phase = 0;
  for (let i = 0; i < 18000; i++) {
    const next = advanceWake(phase, 1 / 60, i < 15000 ? 0.25 : 0.85);
    assert.ok(next >= 0 && next < 1);
    const step = (next - phase + 1) % 1;
    assert.ok(step > 0 && step < 1 / 60);
    phase = next;
  }
  assert.equal(advanceWake(phase, 0, 1), phase);
});

test('wind varies smoothly, starts on the same still and never stalls or reverses', () => {
  assert.equal(windTime(0), 0);
  let min = 1, max = 1;
  for (let i = 0; i < 3600; i++) {
    const speed = 60 * (windTime((i + 1) / 60) - windTime(i / 60));
    min = Math.min(min, speed);
    max = Math.max(max, speed);
  }
  assert.ok(min > 0.90 && min < 0.98 && max > 1.02 && max < 1.10);
});
