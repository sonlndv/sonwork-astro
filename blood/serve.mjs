import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { redirectRules } from '../scripts/redirects-file.mjs';
import worker from '../src/worker/index.mjs';
import { validateCalendar } from '../src/lib/contribution-calendar.mjs';
import snapshot from '../src/data/horizon-calendar.json' with { type: 'json' };

export const base = fileURLToPath(new URL('../', import.meta.url));
const mime = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.xml': 'application/rss+xml; charset=utf-8',
  '.txt': 'text/plain',
};
function binding(root) {
  const redirects = new Map(redirectRules().map((r) => [r.from, r.to]));
  return {
    fetch(req) {
      const url = new URL(req.url);
      const path = url.pathname;
      const redirect = redirects.get(path);
      if (redirect) {
        const target = new URL(redirect, url);
        if (!target.search) target.search = url.search;
        return Response.redirect(target, 301);
      }
      const filename = resolve(root, '.' + (path === '/' ? '/index' : path));
      if (!filename.startsWith(root + sep)) return new Response(null, { status: 404 });
      for (const name of [filename, filename + '.html']) {
        const type = mime[extname(name)];
        if (type && statSync(name, { throwIfNoEntry: false })?.isFile())
          return new Response(readFileSync(name), { headers: { 'content-type': type } });
      }
      return new Response(null, { status: 404 });
    },
  };
}
export async function preview(dir, port = 0, calendar = snapshot) {
  const assets = binding(resolve(base, dir));
  validateCalendar(calendar);
  const server = createServer(async (req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.writeHead(405).end();
        return;
      }
      const url = new URL(req.url, `http://127.0.0.1:${server.address().port}`);
      const request = new Request(url, { method: req.method });
      const response =
        url.pathname === '/api/github-calendar'
          ? Response.json({ calendar, meta: { mode: 'cache', source: 'github-graphql' } })
          : await worker.fetch(request, { ASSETS: assets });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      res.writeHead(500).end();
    }
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ref = process.argv.includes('--astro');
  const folder = ref ? 'dist' : 'blood/dist';
  const { url } = await preview(folder, ref ? 4880 : 4881);
  console.log(`${folder} on ${url}`);
}
