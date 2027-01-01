import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { releaseCompiler } from '../compiler.mjs';
import { buildSha } from '../../scripts/build-release.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.chdir(root);
await import('../../scripts/assert-release-env.mjs');
const screenshots = process.argv.includes('--screenshots');
const sharp = screenshots ? (await import('sharp')).default : undefined;
const workspace = mkdtempSync(join(tmpdir(), 'sonwork-parity-'));

function buildSite() {
  // Copy build inputs from the worktree so local edits are tested without sharing generated files.
  const inputs = execFileSync('git', [
    'ls-files', '-z', '--', '.public-source.json', 'astro.config.mjs', 'package.json',
    'tsconfig.json', 'blood', 'library', 'public', 'scripts', 'src',
  ], { encoding: 'utf8' }).split('\0').filter(Boolean);
  for (const file of inputs) {
    if (!lstatSync(file, { throwIfNoEntry: false })) continue;
    const target = join(workspace, file);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(file, target, { verbatimSymlinks: true });
  }
  symlinkSync(join(root, 'node_modules'), join(workspace, 'node_modules'), 'junction');
  writeFileSync(join(workspace, 'parity.astro.config.mjs'), [
    "import config from './astro.config.mjs';",
    "export default { ...config, cacheDir: './.astro/cache' };",
  ].join('\n'));

  const options = { cwd: workspace, env: { ...process.env, GITHUB_SHA: buildSha() }, stdio: 'inherit' };
  const astro = join(root, 'node_modules/astro/bin/astro.mjs');
  execFileSync(process.execPath, [astro, 'build', '--config', 'parity.astro.config.mjs', '--outDir', 'astro-dist'], options);

  mkdirSync('blood/.cache', { recursive: true });
  const compiler = releaseCompiler();
  if (isAbsolute(compiler)) {
    const cache = join(workspace, 'blood/.cache');
    mkdirSync(cache);
    const toolchain = dirname(compiler);
    symlinkSync(toolchain, join(cache, basename(toolchain)), 'dir');
  }
  execFileSync(process.execPath, ['blood/build.mjs', '--production'], options);
}

const htmlFiles = (dir) => readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('.html')).sort();

async function pixels(a, b) {
  const decode = (buf) => sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [x, y] = await Promise.all([decode(a), decode(b)]);
  if (x.info.height !== y.info.height || x.info.width !== y.info.width)
    return `dimensions ${x.info.width}x${x.info.height} vs ${y.info.width}x${y.info.height}`;
  let changed = 0;
  for (let i = 0; i < x.data.length; i += 4) if (x.data.readUInt32LE(i) !== y.data.readUInt32LE(i)) changed++;
  return changed;
}

async function collect(preview, browser, directory, states, failures) {
  const server = await preview(directory);
  const pages = new Map();
  try {
    for (const width of [390, 1280]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 850 },
        reducedMotion: 'reduce',
        isMobile: width === 390,
        hasTouch: width === 390,
      });
      try {
        page.on('pageerror', (error) => failures.push(`${directory}: ${error.message}`));
        page.on('response', (response) => {
          if (response.status() >= 400 && new URL(response.url()).pathname !== '/not-a-real-route')
            failures.push(`${directory}: ${response.status()} ${response.url()}`);
        });
        await page.clock.setFixedTime(new Date('2026-12-14T06:00:00Z'));
        await page.route('**/*', (request) => {
          const url = request.request().url();
          return url.startsWith(server.url + '/') ? request.continue() : request.abort();
        });
        await page.goto(server.url + '/robots.txt');
        for (const [file, theme, language] of states) {
          const route = file === 'index.html' ? '/' : file === '404.html' ? '/not-a-real-route' : '/' + file.slice(0, -5);
          const key = [route, width, theme, language].join(' ');
          const label = `${directory} ${key}`;
          await page.evaluate(([mode, lang]) => {
            localStorage.setItem('theme', mode);
            localStorage.setItem('lang', lang);
          }, [theme, language]);
          const response = await page.goto(server.url + route, { waitUntil: 'load' });
          assert.equal(response.status(), file === '404.html' ? 404 : 200, label);
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].map((image) => {
              image.loading = 'eager';
              return image.decode();
            }));
          });
          await page.waitForTimeout(250);
          const shape = await page.evaluate(() => ({
            lang: document.documentElement.lang,
            title: document.title,
            theme: document.documentElement.dataset.theme,
            canonical: document.querySelector('link[rel=canonical]')?.href,
            description: document.querySelector('meta[name=description]')?.content,
            robots: document.querySelector('meta[name=robots]')?.content,
            text: document.body.innerText.replace(/\s+/g, ' ').trim(),
            links: [...document.links].map((link) => link.getAttribute('href')),
            forms: document.forms.length,
            overflow: document.documentElement.scrollWidth - innerWidth,
          }));
          assert.equal(shape.lang, language, label);
          assert.equal(shape.theme, theme, label);
          assert.equal(shape.forms, 0, label);
          assert.equal(shape.overflow, 0, label);
          const image = screenshots ? await page.screenshot({ fullPage: true, animations: 'disabled' }) : undefined;
          pages.set(key, { shape, image });
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    server.close();
  }
  return pages;
}

try {
  buildSite();
  const astro = join(workspace, 'astro-dist');
  const blood = join(workspace, 'dist');
  const files = htmlFiles(astro);
  assert.deepEqual(htmlFiles(blood), files, 'Blood HTML routes differ from Astro');
  for (const file of ['rss.xml', '_redirects', '_headers'])
    assert.ok(readFileSync(join(blood, file)).equals(readFileSync(join(astro, file))), `Blood ${file} differs from Astro`);

  const states = files.map((file) => [file, 'dark', 'en']);
  for (const file of [
    'index.html', 'profile.html', 'series.html', 'work.html',
    'series/me/the-joy-of-malleable-products.html',
    'series/how-i-use-openmaus/openmaus-explained.html',
    'work/trivia-hub.html',
  ]) states.push([file, 'light', file === 'index.html' ? 'en' : 'vi']);

  const { preview } = await import(pathToFileURL(join(workspace, 'blood/serve.mjs')));
  const browser = await chromium.launch();
  const failures = [];
  try {
    const reference = await collect(preview, browser, astro, states, failures);
    const actual = await collect(preview, browser, blood, states, failures);
    for (const [key, expected] of reference) {
      const { shape, image } = actual.get(key);
      const fields = Object.keys(expected.shape).filter(
        (field) => JSON.stringify(expected.shape[field]) !== JSON.stringify(shape[field]),
      );
      if (fields.length) failures.push(`${key}: Blood differs from Astro in ${fields.join(', ')}`);
      if (screenshots) {
        const diff = await pixels(expected.image, image);
        if (diff) failures.push(`${key}: Blood screenshot differs from Astro (${diff}${typeof diff === 'number' ? ' pixels' : ''})`);
      }
    }
  } finally {
    await browser.close();
  }
  assert.equal(failures.length, 0, failures.join('\n'));
  console.log(`Matched ${files.length} routes and ${states.length * 2} browser states${screenshots ? ' including screenshots' : ''}.`);
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
