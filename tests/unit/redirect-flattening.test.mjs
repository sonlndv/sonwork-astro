import test from 'node:test';
import assert from 'node:assert/strict';
import { flattenRedirects } from '../../scripts/redirect-map.mjs';
import { redirectRules, unflattenedRedirectRules } from '../../scripts/redirects-file.mjs';
import { runtimeRoutes, unflattenedRuntimeRoutes } from '../../scripts/runtime-routes.mjs';

// Model the original ordered tables independently of the generator.
function destinations(rules, normalize = x => x) {
  const exact = new Map(rules.filter(r => !r.from.endsWith('*')).map(r => [normalize(r.from), r]));
  const patterns = rules.filter(r => r.from.endsWith('*')).sort((a, b) => b.from.length - a.from.length);
  return new Map(rules.map(rule => {
    let target = rule.to;
    const seen = new Set();
    while (rule.status === 301) {
      const path = normalize(target.split(/[?#]/)[0]);
      const next = exact.get(path) ?? patterns.find(r => path.startsWith(r.from.slice(0, -1)));
      if (!next || next.status !== 301 || (next.from !== next.to && normalize(next.from) === normalize(next.to))) break;
      assert.ok(!seen.has(path), `cycle at ${path}`);
      seen.add(path);
      target = next.to;
    }
    return [rule.from, target];
  }));
}
const workerRules = routes => routes.map(({ path, target, status }) => ({ from: path, to: target, status }));
const normalize = path => path.length > 1 ? path.replace(/\/$/, '') : path;
for (const [name, before, after, norm] of [
  ['assets', unflattenedRedirectRules(), redirectRules(), x => x],
  ['worker', workerRules(unflattenedRuntimeRoutes()), workerRules(runtimeRoutes()), normalize],
]) {
  test(`${name} preserves every destination and only changes targets`, () => {
    assert.deepEqual(destinations(after, norm), destinations(before, norm));
    assert.deepEqual(after.map(({ from, status }) => ({ from, status })), before.map(({ from, status }) => ({ from, status })));
    const sources = new Set(after.filter(r => r.status === 301).map(r => r.from));
    const chains = rules => rules.filter(r => r.status === 301 && sources.has(r.to.split(/[?#]/)[0])).length;
    assert.equal(chains(after), 0);
    assert.ok(chains(before) > 0);
    console.log(`${name} redirect chains: ${chains(before)} -> ${chains(after)}`);
  });
}
test('cycles, excessive depth and unsafe intermediate queries fail loudly', () => {
  assert.throws(() => flattenRedirects([{ from: '/a', to: '/b', status: 301 }, { from: '/b', to: '/a', status: 301 }]), /cycle/i);
  assert.throws(() => flattenRedirects([{ from: '/a', to: '/a', status: 301 }]), /cycle/i);
  assert.throws(() => flattenRedirects([{ from: '/a', to: '/b', status: 301 }, { from: '/b', to: '/c', status: 301 }], { maxDepth: 1 }), /depth/i);
  assert.throws(() => flattenRedirects([{ from: '/a', to: '/b?x=1', status: 301 }, { from: '/b', to: '/c', status: 301 }]), /safely/);
});
