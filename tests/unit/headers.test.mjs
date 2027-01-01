import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Cloudflare Workers Static Assets applies the catch-all security headers and the
// separate asset cache policies together; HTML keeps the platform cache default.
test('public/_headers applies security headers and caches the intended assets', () => {
  const text = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  const rules = {};
  let current = null;
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) { current = line.trim(); rules[current] = []; continue; }
    rules[current].push(line.trim());
  }
  assert.deepEqual(rules, {
    '/*': [
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'Permissions-Policy: camera=(), microphone=(), geolocation=()',
      "Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
    ],
    '/_astro/*': ['Cache-Control: public, max-age=31536000, immutable'],
    '/fonts/*': ['Cache-Control: public, max-age=86400, stale-while-revalidate=604800'],
    '/images/*': ['Cache-Control: public, max-age=86400, stale-while-revalidate=604800'],
    '/horizon/*': ['Cache-Control: public, max-age=86400, stale-while-revalidate=604800'],
  });
  for (const line of text.split('\n')) assert.ok(line.length <= 2000, 'Cloudflare limits each _headers line to 2,000 characters');
  assert.ok(Object.keys(rules).length <= 100, 'Cloudflare limits _headers to 100 rules');
});
