import { build } from 'vite';
import { transform } from '@astrojs/compiler-rs';
import { transform as minifyCss } from 'lightningcss';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';

function clientScripts() {
  const query = '?client.ts';
  return {
    name: 'sonwork-client-scripts',
    enforce: 'pre',
    resolveId(id, importer) {
      if (id.endsWith(query)) return resolve(importer, '..', id);
    },
    load(id) {
      if (!id.endsWith(query)) return;
      const filename = id.slice(0, -query.length);
      const { scripts } = transform(readFileSync(filename, 'utf8'), { filename });
      if (scripts.length !== 1 || scripts[0].type !== 'inline')
        throw Error(`Expected one client script in ${filename}`);
      return scripts[0].code;
    },
  };
}
export async function bundle(outDir) {
  const output = await build({
    configFile: false,
    envFile: false,
    logLevel: 'error',
    plugins: [clientScripts()],
    build: {
      outDir,
      emptyOutDir: false,
      copyPublicDir: false,
      assetsDir: '_astro',
      rolldownOptions: {
        input: { home: 'blood/client.js', profile: 'blood/profile.js', controls: 'blood/controls.js' },
        output: {
          entryFileNames: '_astro/[name].[hash].js',
          chunkFileNames: '_astro/[name].[hash].js',
          assetFileNames: '_astro/[name].[hash][extname]',
        },
      },
    },
  });
  const items = output.output.map((f) => basename(f.fileName));
  const find = (name, ext, delimiter = '.') => {
    const names = items.filter((file) => file.startsWith(name + delimiter) && file.endsWith('.' + ext));
    if (names.length !== 1) throw Error(`Missing or ambiguous ${name} in ${items}`);
    return '/_astro/' + names[0];
  };
  const style = readFileSync(outDir + find('home', 'css'), 'utf8');
  if (/<\/style/i.test(style)) throw Error('Unsafe end tag in homepage stylesheet');
  const portrait = readFileSync('src/assets/son-274.webp');
  const url = '/_astro/son-274.' + createHash('sha256').update(portrait).digest('hex').slice(0, 12) + '.webp';
  writeFileSync(outDir + url, portrait);
  // Every page needs the theme and language toggles, so their small module is embedded like Astro does.
  const controlsFile = outDir + find('controls', 'js');
  const controls = readFileSync(controlsFile, 'utf8').trim();
  if (/<\/script|<!--|\{\{|\b(?:import|export)\b/i.test(controls)) throw Error('Controls script cannot be embedded safely');
  rmSync(controlsFile);
  // Minified one file at a time and joined by a newline, which gives the same bytes as Astro's inline stylesheet.
  const css = ['fonts', 'global']
    .map((name) => {
      const filename = `src/styles/${name}.css`;
      return minifyCss({ filename, code: readFileSync(filename), minify: true }).code.toString();
    })
    .join('\n');
  return {
    home: find('home', 'js'),
    style,
    profile: find('profile', 'js'),
    controls,
    portrait: url,
    phone: find('phone-1', 'webp'),
    summits: find('summits-preview', 'webp'),
    woodland: find('woodland-preview', 'webp'),
    worker: find('horizon-prints.worker', 'js', '-'),
    css,
  };
}
