import test from 'node:test';
import assert from 'node:assert/strict';
import { published, collect, markdown } from '../content.mjs';
test('only an explicit public decision includes content', () => {
  assert.equal(published({ draft: false }), true);
  assert.equal(published({ draft: true }), false);
  for (const draft of ['false', 1, undefined]) assert.throws(() => published({ draft }));
});
test('readers pair translations and never expose a draft', () => {
  const data = collect();
  assert.equal(data.notes.length, 2);
  assert.deepEqual(
    data.notes.map((n) => n.id),
    ['how-i-use-openmaus/openmaus-explained', 'me/the-joy-of-malleable-products'],
  );
  for (const n of data.notes) {
    assert.ok(n.en.html && n.vi.html);
    assert.notEqual(n.en.title, n.vi.title);
  }
  assert.equal(data.work.length, 1);
  assert.equal(data.side.length, 2);
});
test('content conversion never evaluates expressions', () => {
  assert.match(markdown('# Test'), /<h1 id="test">Test/);
  assert.throws(() => markdown('{1+1}'));
  assert.throws(() => markdown('<script>alert(1)</script>'));
});
test('preserve editorial punctuation and reject active links', () => {
  assert.equal(markdown("I'm Son."), '<p>I’m Son.</p>');
  assert.throws(() => markdown('<a href="javascript:void(0)">bad</a>'));
});
