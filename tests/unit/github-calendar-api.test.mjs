import test from 'node:test';
import assert from 'node:assert/strict';
import snapshot from '../../src/data/github-contributions.json' with { type: 'json' };
import { createCalendarService, calendarResponse, projectGithubCalendar } from '../../src/lib/github-calendar-api.mjs';

// Synthetic transport fixture only; it is never used as live-provider evidence.
const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const fixture = () => ({ data: { user: { contributionsCollection: { contributionCalendar: { totalContributions: 2165, weeks: Array.from({ length: Math.ceil(snapshot.days.length / 7) }, (_, index) => ({ contributionDays: snapshot.days.slice(index * 7, index * 7 + 7).map(d => ({ date: d.date, contributionCount: d.count, contributionLevel: levels[d.level] })) })) } } } } });
const clock = Date.parse('2026-11-15T08:00:00Z');
const token = 'unit-test-only-not-a-real-credential';

test('real projection preserves UTC levels/counts and rejects malformed or private-field payloads', () => {
  const projected = projectGithubCalendar(fixture(), clock);
  assert.deepEqual(projected.days, snapshot.days); assert.equal(projected.total, 2165);
  for (const mutate of [x => { x.errors = [{ message: 'untrusted upstream text' }]; }, x => { x.data.user.contributionsCollection.contributionCalendar.totalContributions++; }, x => { x.data.user.contributionsCollection.contributionCalendar.weeks[0].contributionDays[0].contributionLevel = 'UNKNOWN'; }, x => { x.data.user.contributionsCollection.contributionCalendar.weeks[0].contributionDays[0].date = '2025-02-30'; }, x => { x.data.user.contributionsCollection.contributionCalendar.weeks[0].contributionDays[0].repository = 'private-detail'; }]) {
    const input = fixture(); mutate(input); assert.throws(() => projectGithubCalendar(input, clock));
  }
});

test('cache/coalescing/TTL use actual provider wrapper and fixed read-only query', async () => {
  let now = clock; const calls = [];
  const service = createCalendarService({ token, now: () => now, fetchImpl: async (url, options) => { calls.push({ url, options }); await new Promise(r => setTimeout(r, 2)); return Response.json(fixture()); } });
  const [one, two] = await Promise.all([service.read(), service.read()]);
  assert.equal(one.meta.mode, 'fresh'); assert.deepEqual(one, two); assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.github.com/graphql');
  const sent = JSON.parse(calls[0].options.body); assert.match(sent.query, /user\(login: "sonlndv"\)/); assert.doesNotMatch(sent.query, /mutation|repository|commitContributions|read:user/);
  assert.equal((await service.read()).meta.mode, 'cache'); assert.equal(calls.length, 1);
  now += 15 * 60 * 1000 + 1; assert.equal((await service.read()).meta.mode, 'fresh'); assert.equal(calls.length, 2);
  assert.ok(!JSON.stringify(one).includes(token));
});

test('a provider response crossing UTC midnight stays fresh and caches the requested window', async () => {
  const started = '2026-11-15T23:59:59.000Z';
  let now = Date.parse(started);
  const queries = [];
  const service = createCalendarService({
    token,
    now: () => now,
    fetchImpl: async (_, options) => {
      queries.push(JSON.parse(options.body).variables);
      now = Date.parse('2026-11-16T00:00:01Z');
      return Response.json(fixture());
    },
  });

  const fresh = await service.read();
  assert.equal(fresh.meta.mode, 'fresh');
  assert.equal(fresh.meta.fetchedAt, started);
  assert.equal(fresh.calendar.retrievedAt, started);
  assert.equal(fresh.calendar.through, '2026-11-15');
  assert.deepEqual(fresh.calendar.days, snapshot.days);

  const cached = await service.read();
  assert.equal(cached.meta.mode, 'cache');
  assert.deepEqual(cached.calendar, fresh.calendar);
  assert.deepEqual(queries, [{ from: '2025-11-16T00:00:00Z', to: '2026-11-15T23:59:59Z' }]);
});

test('provider errors retain validated last-good and cooldown; missing credential never fetches', async () => {
  let now = clock; let fail = false; let calls = 0;
  const service = createCalendarService({ token, now: () => now, fetchImpl: async () => { calls++; return fail ? new Response('never expose upstream body', { status: 401 }) : Response.json(fixture()); } });
  await service.read(); now += 15 * 60 * 1000 + 1; fail = true;
  const stale = await service.read(); assert.equal(stale.meta.mode, 'stale'); assert.equal(stale.meta.stale, true); assert.deepEqual(stale.calendar.days, snapshot.days);
  await service.read(); assert.equal(calls, 2); assert.ok(!JSON.stringify(stale).includes('never expose'));
  const absent = createCalendarService({ now: () => clock, fetchImpl: () => { throw Error('must not fetch'); } });
  assert.equal((await absent.read()).meta.mode, 'snapshot');
});

for (const kind of ['401', '403', '429', 'timeout', 'graphql', 'invalid', 'oversize', 'network']) test(`real error path ${kind} returns truthful safe snapshot`, async () => {
  const fetchImpl = async () => {
    if (/^\d+$/.test(kind)) return new Response('secret upstream text', { status: Number(kind) });
    if (kind === 'timeout') return new Promise(() => {});
    if (kind === 'network') throw Error('secret transport detail');
    if (kind === 'graphql') return Response.json({ errors: [{ message: 'secret upstream text' }] });
    if (kind === 'oversize') return new Response('x'.repeat(129 * 1024));
    return Response.json({ data: { user: null } });
  };
  const result = await createCalendarService({ token, now: () => clock, fetchImpl, timeoutMs: 5 }).read();
  assert.equal(result.meta.mode, 'snapshot'); assert.equal(result.meta.stale, true); assert.deepEqual(result.calendar, snapshot);
  assert.ok(!JSON.stringify(result).includes('secret')); assert.ok(!JSON.stringify(result).includes(token));
});

test('upstream body-stall timeout aborts transport and oversized chunked body is cancelled', async () => {
  let aborted = false; let cancelled = false;
  const stalled = createCalendarService({ token, now: () => clock, timeoutMs: 5, fetchImpl: async (_url, options) => new Response(new ReadableStream({ start(controller) {
    controller.enqueue(new TextEncoder().encode('{'));
    options.signal.addEventListener('abort', () => { aborted = true; controller.error(new Error('synthetic body aborted')); });
  } })) });
  assert.equal((await stalled.read()).meta.mode, 'snapshot'); assert.equal(aborted, true);
  const oversized = createCalendarService({ token, now: () => clock, fetchImpl: async () => new Response(new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(128 * 1024 + 1)); }, cancel() { cancelled = true; } })) });
  assert.equal((await oversized.read()).meta.mode, 'snapshot'); assert.equal(cancelled, true);
});

// Reads at `wait - 1` must stay cooled down; reads at `wait` must reach the provider again.
async function assertRetryAfter(status, headers, wait) {
  let now = clock; let calls = 0;
  const service = createCalendarService({ token, now: () => now, warn: () => {}, fetchImpl: async () => { calls++; return new Response(null, { status, headers }); } });
  await service.read(); assert.equal(calls, 1);
  now = clock + wait - 1; await service.read(); assert.equal(calls, 1, 'retried too early');
  now = clock + wait; await service.read(); assert.equal(calls, 2, 'retried too late');
}
const HOUR = 3_600_000;
const resetIn = ms => String((clock + ms) / 1000);

for (const [name, status, headers, wait] of [
  ['502 ignores a distant reset', 502, { 'x-ratelimit-reset': resetIn(HOUR), 'x-ratelimit-remaining': '0' }, 60_000],
  ['403 with quota left ignores reset', 403, { 'x-ratelimit-reset': resetIn(HOUR), 'x-ratelimit-remaining': '42' }, 60_000],
  ['403 without a remaining count ignores reset', 403, { 'x-ratelimit-reset': resetIn(HOUR) }, 60_000],
  ['429 waits until reset', 429, { 'x-ratelimit-reset': resetIn(HOUR) }, HOUR],
  ['403 with no quota waits until reset', 403, { 'x-ratelimit-reset': resetIn(HOUR), 'x-ratelimit-remaining': '0' }, HOUR],
  ['reset is capped at one day', 429, { 'x-ratelimit-reset': resetIn(72 * HOUR) }, 24 * HOUR],
  ['a past reset keeps the floor', 429, { 'x-ratelimit-reset': resetIn(-HOUR) }, 60_000],
  ['larger retry-after beats reset', 429, { 'retry-after': '7200', 'x-ratelimit-reset': resetIn(HOUR) }, 2 * HOUR],
  ['larger reset beats retry-after', 429, { 'retry-after': '120', 'x-ratelimit-reset': resetIn(HOUR) }, HOUR],
  ['retry-after applies to any failure', 502, { 'retry-after': '120', 'x-ratelimit-reset': resetIn(HOUR) }, 120_000],
  ['403 retry-after with quota left', 403, { 'retry-after': '120', 'x-ratelimit-reset': resetIn(HOUR), 'x-ratelimit-remaining': '42' }, 120_000],
  ['retry-after is capped at one day', 429, { 'retry-after': '999999' }, 24 * HOUR],
  ['a short retry-after keeps the floor', 429, { 'retry-after': '1' }, 60_000],
]) test(`back-off: ${name}`, () => assertRetryAfter(status, headers, wait));

test('a failed refresh warns once per cooldown with the status and nothing from the exchange', async () => {
  let now = clock; const lines = [];
  const service = createCalendarService({ token, now: () => now, warn: (...args) => lines.push(args), fetchImpl: async () => new Response('body-sentinel', { status: 401, headers: { 'x-sentinel': 'header-sentinel' } }) });
  await Promise.all([service.read(), service.read()]); await service.read();
  assert.deepEqual(lines, [['[github-calendar] refresh failed: 401']]);
  now += 60_000; await service.read(); assert.equal(lines.length, 2);
});

for (const [name, fetchImpl, reason] of [
  ['timeout', () => new Promise(() => {}), 'Provider timeout'],
  ['transport error', async () => { throw new TypeError(`${token} header-sentinel`); }, 'TypeError'],
  ['unrecognised error name', async () => { throw Object.assign(new Error(token), { name: token }); }, 'Error'],
  ['non-error rejection', async () => { throw token; }, 'Error'],
  ['invalid JSON', async () => new Response(`${token} body-sentinel`), 'SyntaxError'],
  ['GraphQL error', async () => Response.json({ errors: [{ message: token }] }), 'Invalid provider result'],
  ['oversized body', async () => new Response('x'.repeat(129 * 1024)), 'Provider response too large'],
]) test(`warning for ${name} is a fixed safe line`, async () => {
  const lines = [];
  await createCalendarService({ token, now: () => clock, timeoutMs: 5, fetchImpl, warn: line => lines.push(line) }).read();
  assert.deepEqual(lines, [`[github-calendar] refresh failed: ${reason}`]);
});

test('success and a missing credential never warn; the default logger is console.warn', async t => {
  const spy = t.mock.method(console, 'warn', () => {});
  await createCalendarService({ token, now: () => clock, fetchImpl: async () => Response.json(fixture()) }).read();
  await createCalendarService({ now: () => clock }).read();
  assert.equal(spy.mock.callCount(), 0);
  await createCalendarService({ token, now: () => clock, fetchImpl: async () => new Response(null, { status: 502 }) }).read();
  assert.deepEqual(spy.mock.calls.map(call => call.arguments), [['[github-calendar] refresh failed: 502']]);
});

test('HTTP contract rejects method/query before provider and HEAD has no body', async () => {
  const service = createCalendarService();
  for (const [method, query, status] of [['POST', '', 405], ['GET', '?login=someone-else', 400], ['GET', '?upstream=https://example.invalid', 400]]) {
    const response = await calendarResponse(new Request('https://example.invalid/api/github-calendar' + query, { method }), service);
    assert.equal(response.status, status); assert.deepEqual(Object.keys(await response.json()), ['error']);
  }
  const head = await calendarResponse(new Request('https://example.invalid/api/github-calendar', { method: 'HEAD' }), service);
  assert.equal(head.status, 200); assert.equal(await head.text(), '');
});
