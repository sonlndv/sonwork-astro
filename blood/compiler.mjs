import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdtempSync, readFileSync, readdirSync, renameSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';

const archive = 'https://github.com/anomalyco/blood/releases/download/v0.0.25/blood-0.0.25-linux-x86_64.tar.gz';
const digest = '0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84';
const treeDigest = '877a0ed7fcce1b0014e0d26daef6777a551e99bc4c9d71dfad8e161cba181356';
const entries = ['blood', 'std-store', 'share', 'LICENSE', 'THIRD-PARTY-NOTICES.md'];

// Pin the extracted toolchain too, including the compiler's runtime and standard library.
function verifyTree(directory) {
  const hash = createHash('sha256');
  function visit(path) {
    const file = join(directory, path);
    const stat = lstatSync(file);
    if (stat.isDirectory()) {
      hash.update(JSON.stringify(['directory', path]));
      for (const name of readdirSync(file).sort()) visit(path + '/' + name);
    } else if (stat.isFile()) {
      const checksum = createHash('sha256').update(readFileSync(file)).digest('hex');
      hash.update(JSON.stringify(['file', path, stat.mode & 0o111, checksum]));
    } else {
      throw Error(`Unexpected file type in Blood compiler cache: ${path}`);
    }
  }
  for (const path of readdirSync(directory).sort()) {
    // Older local caches also contain the archive, which is never executed or extracted on a hit.
    if (path !== 'blood.tar.gz') visit(path);
  }
  if (hash.digest('hex') !== treeDigest) throw Error('Blood 0.0.25 extracted toolchain SHA-256 mismatch');
}

export function releaseCompiler() {
  if (process.platform !== 'linux' || process.arch !== 'x64') return 'blood';
  const directory = resolve('blood/.cache/compiler-' + digest);
  const binary = directory + '/blood';
  if (lstatSync(directory, { throwIfNoEntry: false })) {
    verifyTree(directory);
    return binary;
  }
  const stage = mkdtempSync('blood/.cache/download-');
  const file = stage + '/blood.tar.gz';
  execFileSync('curl', ['-q', '-fsSL', '--proto', '=https', '--max-time', '180', '--retry', '2', '-o', file, archive]);
  if (createHash('sha256').update(readFileSync(file)).digest('hex') !== digest)
    throw Error('Blood 0.0.25 archive SHA-256 mismatch');
  execFileSync('tar', ['-xzf', file, '-C', stage, ...entries]);
  verifyTree(stage);
  unlinkSync(file);
  renameSync(stage, directory);
  return binary;
}
