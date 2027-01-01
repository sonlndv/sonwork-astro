// Reads library/redirect-map.csv (the SNW-2 map of old sonwork.org URLs).
// Columns: old_path,new_path,status,sources,old_live_status,old_title,confidence,note
// status is 301, 410 or none. Rows with `*` are prefix patterns.

import { readFileSync } from 'node:fs';

export const HEADER = [
  'old_path',
  'new_path',
  'status',
  'sources',
  'old_live_status',
  'old_title',
  'confidence',
  'note',
];

export const MAP_FILE = new URL('../library/redirect-map.csv', import.meta.url);

// Preserve historical CSV rows; only the approved rebuilt index supersedes its old redirect.
// Exact paths, not a /series prefix: archived series details must still reach Writing.
export const currentRouteOverride = path => path === '/series' || path === '/series/' ? '/series' : undefined;

// Preserve links to the retired Writing section, the approved note's old URL,
// and the old per-language OpenMaus note URLs now that EN/VI share one page.
export const currentRedirects = [
  ['/writing', '/series'],
  ['/writing/the-joy-of-malleable-products', '/series/me/the-joy-of-malleable-products'],
  ['/series/how-i-use-openmaus/openmaus-explained-en', '/series/how-i-use-openmaus/openmaus-explained'],
  ['/series/how-i-use-openmaus/openmaus-explained-vi', '/series/how-i-use-openmaus/openmaus-explained'],
].flatMap(([from, to]) => [from, `${from}/`, `${from}.html`].map(path => ({ from: path, to })));

// Resolve with the same exact-before-pattern precedence as the generated tables.
// A normalized self-route in the Worker is a canonical asset, not another hop.
export function flattenRedirects(rules, { normalize = path => path, maxDepth = 128 } = {}) {
  const exact = new Map();
  const patterns = [];
  for (const rule of rules) {
    if (rule.from.endsWith('*')) patterns.push(rule);
    else exact.set(normalize(rule.from), rule);
  }
  patterns.sort((a, b) => b.from.length - a.from.length);
  return rules.map(rule => {
    if (rule.status !== 301) return { ...rule };
    let target = rule.to;
    const seen = new Set([normalize(rule.from)]);
    for (let depth = 0; depth < maxDepth; depth++) {
      const url = new URL(target, 'https://redirect.invalid');
      const path = normalize(url.pathname);
      const next = exact.get(path) ?? patterns.find(item => url.pathname.startsWith(item.from.slice(0, -1)));
      if (!next || next.status !== 301) return { ...rule, to: target };
      if (next.from !== next.to && normalize(next.from) === normalize(next.to)) return { ...rule, to: target };
      if (seen.has(path)) throw new Error(`Redirect cycle at ${path} (from ${rule.from})`);
      seen.add(path);
      // Query-bearing intermediate redirects can depend on host-specific query
      // semantics; refuse to silently change their behaviour.
      if (url.search || url.hash || /[?#]/.test(next.to) || next.to.includes(':splat'))
        throw new Error(`Cannot safely flatten redirect ${rule.from} via ${target}`);
      target = next.to;
    }
    throw new Error(`Redirect depth exceeded for ${rule.from}`);
  });
}

// Minimal RFC 4180 parser: quoted fields, doubled quotes, commas and newlines in quotes.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function readRedirectMap(file = MAP_FILE) {
  const [header, ...rows] = parseCsv(readFileSync(file, 'utf8'));
  return {
    header,
    rows: rows.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? '']))),
  };
}

// A concrete path to request for a row: patterns get one sample under their prefix.
export function samplePath(oldPath) {
  return oldPath.endsWith('*') ? `${oldPath.slice(0, -1)}redirect-test-sample` : oldPath;
}
