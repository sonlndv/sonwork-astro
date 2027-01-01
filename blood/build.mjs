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
  readlinkSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';
import { releaseCompiler } from './compiler.mjs';
import { publicationScope } from '../scripts/publication-scope.mjs';
import { buildSha } from '../scripts/build-release.mjs';
import { renderRedirects } from '../scripts/redirects-file.mjs';
export function cleanupStages(cache, prototypeLink, keep = []) {
  const protectedStages = new Set(keep.map((path) => resolve(path)));
  const link = lstatSync(prototypeLink, { throwIfNoEntry: false });
  if (link?.isSymbolicLink()) {
    const target = resolve(dirname(prototypeLink), readlinkSync(prototypeLink));
    const stage = resolve(cache, relative(resolve(cache), target).split('/')[0]);
    protectedStages.add(stage);
  }
  for (const name of readdirSync(cache)) {
    const path = join(cache, name);
    if (name.startsWith('site-') && !protectedStages.has(resolve(path)) && lstatSync(path).isDirectory())
      rmSync(path, { recursive: true });
  }
}

// The lock records its owner so a build that was interrupted (Ctrl-C, a killed CI step)
// cannot block every later build: a lock whose process is gone is taken over.
export function acquireLock(lock, pid = process.pid, alive = isAlive) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      mkdirSync(lock);
      writeFileSync(join(lock, 'pid'), String(pid));
      return;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      let owner = NaN;
      try { owner = Number(readFileSync(join(lock, 'pid'), 'utf8')); } catch {}
      if (Number.isInteger(owner) && owner > 0 && alive(owner)) throw Error(`Another build (pid ${owner}) holds ${lock}`);
      rmSync(lock, { recursive: true, force: true });
    }
  }
  throw Error(`Could not acquire ${lock}`);
}

function isAlive(pid) {
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
}

export function swapOutput(dest, output, previous, rename = renameSync) {
  const prior = lstatSync(output, { throwIfNoEntry: false });
  if (prior && !prior.isDirectory()) throw Error('Expected a regular dist directory');
  if (prior) rename(output, previous);
  try {
    rename(dest, output);
  } catch (error) {
    if (prior) {
      try { rename(previous, output); } catch (restoreError) { error.restoreError = restoreError; }
    }
    throw error;
  }
}

async function main() {
await import('../scripts/assert-release-env.mjs');
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const production = process.argv.includes('--production');
if (production) publicationScope();
mkdirSync('blood/.cache', { recursive: true });
// An exclusive directory lock prevents overlapping builds from deleting each other's stages.
const lock = 'blood/.cache/build.lock';
acquireLock(lock);
let stage;
let preserveStage = false;
try {
const compiler = production ? releaseCompiler() : 'blood';
const version = execFileSync(compiler, ['--version'], { encoding: 'utf8' });
if (!version.startsWith('blood 0.0.25 ')) throw Error('This port targets Blood 0.0.25');
stage = mkdtempSync('blood/.cache/site-');
const dest = stage + '/dist';
async function prepare() {
  const [{ collect }, { bundle }] = await Promise.all([import('./content.mjs'), import('./assets.mjs')]);
  return { data: collect(), assets: await bundle(dest) };
}

const args = ['build', '--release', '-o', relative('blood/site', stage + '/render')];
const results = await Promise.allSettled([
  prepare(),
  promisify(execFile)(compiler, args, { cwd: 'blood/site' }),
]);
for (const result of results) if (result.status === 'rejected') throw result.reason;
const { data, assets } = results[0].value;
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
  try {
    swapOutput(dest, 'dist', stage + '/previous');
  } catch (error) {
    // Preserve the only remaining copy if restoration itself failed.
    if (error.restoreError) preserveStage = true;
    throw error;
  }
  preserveStage = true;
  cleanupStages('blood/.cache', 'blood/dist', [stage]);
} else {
  const link = stage.slice('blood/'.length) + '/dist';
  symlinkSync(link, stage + '/published', 'dir');
  renameSync(stage + '/published', 'blood/dist');
  preserveStage = true;
}
console.log(`Blood rendered ${html.length} HTML files in ${production ? 'dist' : 'blood/dist'}`);

} finally {
  if (stage && !preserveStage) rmSync(stage, { recursive: true, force: true });
  rmSync(lock, { recursive: true, force: true });
}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
