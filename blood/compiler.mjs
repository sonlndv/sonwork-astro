import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';

const archive = 'https://github.com/anomalyco/blood/releases/download/v0.0.25/blood-0.0.25-linux-x86_64.tar.gz';
const digest = '0c5e90877eda2a174500dbe02f37b35b0c5e771a7e60919b3eb42cb517fd7e84';

export function releaseCompiler() {
  if (process.platform !== 'linux' || process.arch !== 'x64') return 'blood';
  const directory = resolve('blood/.cache/compiler-' + digest);
  const binary = directory + '/blood';
  if (existsSync(binary)) return binary;
  const stage = mkdtempSync('blood/.cache/download-');
  const file = stage + '/blood.tar.gz';
  execFileSync('curl', ['-q', '-fsSL', '--proto', '=https', '--max-time', '180', '--retry', '2', '-o', file, archive]);
  if (createHash('sha256').update(readFileSync(file)).digest('hex') !== digest)
    throw Error('Blood 0.0.25 archive SHA-256 mismatch');
  execFileSync('tar', ['-xzf', file, '-C', stage, 'blood', 'std-store', 'share', 'LICENSE', 'THIRD-PARTY-NOTICES.md']);
  renameSync(stage, directory);
  return binary;
}
