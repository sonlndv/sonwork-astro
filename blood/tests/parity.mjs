import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { base, preview } from '../serve.mjs';

process.chdir(base);
const capture = process.argv.includes('--capture');
const folder = capture ? 'dist' : 'blood/dist';
const files = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((n) => n.endsWith('.html'))
    .sort();
const reference = files('dist');
assert.deepEqual(files(folder), reference);
for (const file of ['rss.xml', '_redirects', '_headers'])
  assert.deepEqual(readFileSync(`${folder}/${file}`), readFileSync('dist/' + file));
const out = 'blood/.cache/reference';
mkdirSync(out, { recursive: true });
const server = await preview(folder);
const browser = await chromium.launch();
const failures = [],
  results = [];
const states = reference.map((file) => [file, 'dark', 'en']);
for (const file of [
  'index.html',
  'profile.html',
  'series.html',
  'work.html',
  'series/me/the-joy-of-malleable-products.html',
  'series/how-i-use-openmaus/openmaus-explained.html',
  'work/trivia-hub.html',
])
  states.push([file, 'light', file === 'index.html' ? 'en' : 'vi']);
async function pixels(a, b) {
  const decode = (buf) => sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [x, y] = await Promise.all([decode(a), decode(b)]);
  if (x.info.height !== y.info.height || x.info.width !== y.info.width)
    return `dimensions ${x.info.width}x${x.info.height} vs ${y.info.width}x${y.info.height}`;
  let changed = 0;
  for (let i = 0; i < x.data.length; i += 4) if (x.data.readUInt32LE(i) !== y.data.readUInt32LE(i)) changed++;
  return changed;
}
try {
  for (const width of [390, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 850 },
      reducedMotion: 'reduce',
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    p.on('pageerror', (e) => failures.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400 && new URL(r.url()).pathname !== '/not-a-real-route')
        failures.push(`${r.status()} ${r.url()}`);
    });
    await p.clock.setFixedTime(new Date('2026-12-14T06:00:00Z'));
    await p.route('**/*', (r) => {
      const url = r.request().url();
      return url.startsWith(server.url + '/') ? r.continue() : r.abort();
    });
    await p.goto(server.url + '/robots.txt');
    for (const [file, theme, language] of states) {
      const route =
        file === 'index.html' ? '/' : file === '404.html' ? '/not-a-real-route' : '/' + file.slice(0, -5);
      const key = [file.replaceAll('/', '_'), width, theme, language].join('-');
      await p.evaluate(
        ([mode, lang]) => {
          localStorage.setItem('theme', mode);
          localStorage.setItem('lang', lang);
        },
        [theme, language],
      );
      const response = await p.goto(server.url + route, { waitUntil: 'load' });
      assert.equal(response.status(), file === '404.html' ? 404 : 200, key);
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((img) => {
            img.loading = 'eager';
            return img.decode();
          }),
        );
      });
      await p.waitForTimeout(250);
      const shape = await p.evaluate(() => ({
        lang: document.documentElement.lang,
        title: document.title,
        theme: document.documentElement.dataset.theme,
        canonical: document.querySelector('link[rel=canonical]')?.href,
        description: document.querySelector('meta[name=description]')?.content,
        robots: document.querySelector('meta[name=robots]')?.content,
        text: document.body.innerText.replace(/\s+/g, ' ').trim(),
        links: [...document.links].map((a) => a.getAttribute('href')),
        forms: document.forms.length,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.equal(shape.lang, language, key);
      assert.equal(shape.theme, theme, key);
      assert.equal(shape.forms, 0, key);
      assert.equal(shape.overflow, 0, key);
      const image = await p.screenshot({ fullPage: true, animations: 'disabled' });
      const loc = `${out}/${key}`;
      if (capture) {
        writeFileSync(loc + '.png', image, { flag: 'wx' });
        writeFileSync(loc + '.json', JSON.stringify(shape), { flag: 'wx' });
        continue;
      }
      const original = JSON.parse(readFileSync(loc + '.json'));
      const discrepancies = Object.keys({ ...original, ...shape }).filter(
        (k) => JSON.stringify(original[k]) !== JSON.stringify(shape[k]),
      );
      const diff = await pixels(readFileSync(loc + '.png'), image);
      results.push({ key, diff, discrepancies });
      if (diff || discrepancies.length) {
        failures.push({ key, diff, discrepancies });
        writeFileSync(`blood/.cache/${key}.png`, image);
        writeFileSync(`blood/.cache/${key}.json`, JSON.stringify(shape));
      }
    }
    await p.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log({ capture, states: states.length * 2, failures });
if (!capture) writeFileSync('blood/.cache/results.json', JSON.stringify({ results, failures }, null, 2));
assert.equal(failures.length, 0);
