import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import {
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  renameSync,
  symlinkSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';
import '../scripts/assert-release-env.mjs';
import { releaseCompiler } from './compiler.mjs';
import { publicationScope } from '../scripts/publication-scope.mjs';
import { buildSha } from '../scripts/build-release.mjs';
import { renderRedirects } from '../scripts/redirects-file.mjs';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const production = process.argv.includes('--production');
if (production) publicationScope();
mkdirSync('blood/.cache', { recursive: true });
const compiler = production ? releaseCompiler() : 'blood';
const version = execFileSync(compiler, ['--version'], { encoding: 'utf8' });
if (!version.startsWith('blood 0.0.25 ')) throw Error('This port targets Blood 0.0.25');
const stage = mkdtempSync('blood/.cache/site-');
const dest = stage + '/dist';
async function prepare() {
  const [{ collect }, { bundle }] = await Promise.all([import('./content.mjs'), import('./assets.mjs')]);
  return { data: collect(), assets: await bundle(dest) };
}

const args = ['build', '--release', '-o', relative('blood/site', stage + '/render')];
const [{ data, assets }] = await Promise.all([
  prepare(),
  promisify(execFile)(compiler, args, { cwd: 'blood/site' }),
]);
for (const path of ['work', 'series', ...data.series.map((s) => 'series/' + s.id)])
  mkdirSync(dest + '/' + path, { recursive: true });
for (const entry of readdirSync('public')) {
  if (!['release.json', '_redirects'].includes(entry))
    cpSync('public/' + entry, dest + '/' + entry, { recursive: true });
}
writeFileSync(dest + '/_redirects', renderRedirects());
const release = production ? { gitSHA: buildSha(), renderer: 'blood' } : { gitSHA: buildSha({}), localPrototype: true };
writeFileSync(dest + '/release.json', JSON.stringify(release) + '\n');
writeFileSync(stage + '/input.json', JSON.stringify({ ...data, assets }));
cpSync('blood/templates', stage + '/templates', { recursive: true });
execFileSync('./render', [], { cwd: stage, stdio: 'inherit' });
const html = readdirSync(dest, { recursive: true }).filter((x) => x.endsWith('.html'));
const expected = 10 + data.series.length + data.notes.length + data.reserved.length + data.work.length;
if (html.length !== expected) throw Error(`Expected ${expected} documents, found ${html.length}`);
for (const name of html) {
  const text = readFileSync(dest + '/' + name, 'utf8');
  if (/\{\{\w+\}\}|<form\b/i.test(text) || !text.startsWith('<!doctype html>'))
    throw Error(`Unresolved or unsafe output: ${name}`);
}
if (production) {
  const prior = lstatSync('dist', { throwIfNoEntry: false });
  if (prior && !prior.isDirectory()) throw Error('Expected a regular dist directory');
  if (prior) renameSync('dist', stage + '/previous');
  renameSync(dest, 'dist');
} else {
  const link = stage.slice('blood/'.length) + '/dist';
  symlinkSync(link, stage + '/published', 'dir');
  renameSync(stage + '/published', 'blood/dist');
}
console.log(`Blood rendered ${html.length} HTML files in ${production ? 'dist' : 'blood/dist'}`);
