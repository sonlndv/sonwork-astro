import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { mdxToHast } from 'satteri';
import { toHtml } from 'hast-util-to-html';
import Slugger from 'github-slugger';
import { languageOf, topicOf } from '../src/lib/i18n-policy.mjs';
import { notesForSeries } from '../src/lib/series-policy.mjs';
import { validateCalendar, calendarSummary } from '../src/lib/contribution-calendar.mjs';
import tools from '../src/data/tools.json' with { type: 'json' };
import retained from '../src/data/retained-series-slugs.json' with { type: 'json' };
import profile from '../src/data/github-contributions.json' with { type: 'json' };
import home from '../src/data/horizon-calendar.json' with { type: 'json' };

export function published(data) {
  if (typeof data.draft !== 'boolean') throw Error('Expected draft boolean');
  return !data.draft;
}
const cleanId = (id) => {
  if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(id)) throw Error(`Invalid content id ${id}`);
  return id;
};
const text = (node) => node.value ?? node.children.map(text).join('');
function attribute({ name, value }) {
  if (!name || /^on/i.test(name)) throw Error('Unsupported JSX attribute');
  if (typeof value === 'string') return [name, value];
  if (name !== 'style' || !value?.value) throw Error('Only literal styles supported');
  const styles = parse(value.value);
  return [
    name,
    Object.entries(styles)
      .map(([key, val]) => {
        if (!/^(margin|maxWidth|height|display)$/.test(key) || typeof val !== 'string')
          throw Error('Unsupported style');
        return key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()) + ':' + val;
      })
      .join(';'),
  ];
}
export function markdown(source) {
  const tree = mdxToHast(source, { features: { smartPunctuation: true }, position: false });
  const slugger = new Slugger();
  function visit(node) {
    if (node.type === 'text') return;
    if (['mdxJsxFlowElement', 'mdxJsxTextElement'].includes(node.type)) {
      if (
        ![
          'a',
          'img',
          'source',
          'picture',
          'figure',
          'figcaption',
          'div',
          'span',
          'p',
          'br',
          'strong',
          'code',
          'ul',
          'li',
        ].includes(node.name)
      )
        throw Error(`Unsupported element ${node.name}`);
      node.type = 'element';
      node.tagName = node.name;
      node.properties = Object.fromEntries(node.attributes.map(attribute));
    }
    if (!['root', 'element'].includes(node.type)) throw Error(`Unsupported MDX ${node.type}`);
    for (const attr of ['href', 'src']) {
      const url = node.properties?.[attr];
      if (url && !['https:', 'mailto:'].includes(new URL(url, 'https://sonwork.org').protocol))
        throw Error('Unsupported URL scheme');
    }
    for (const child of node.children) visit(child);
    if (/^h[1-6]$/.test(node.tagName)) node.properties.id = slugger.slug(text(node));
  }
  visit(tree);
  return toHtml(tree);
}
function entries(kind) {
  const root = fileURLToPath(new URL(`../src/content/${kind}/`, import.meta.url));
  return readdirSync(root, { recursive: true })
    .filter((f) => f.endsWith('.mdx'))
    .sort()
    .map((f) => {
      const id = cleanId(f.slice(0, -4));
      const source = readFileSync(`${root}/${f}`, 'utf8');
      const [_, header, body] = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/) ?? [];
      if (!header) throw Error(`Missing metadata in ${f}`);
      const data = parse(header);
      if (published(data) && /\{\{\w+\}\}/.test(source)) throw Error(`Reserved template marker in ${f}`);
      for (const link of [data.url, data.repo])
        if (link && new URL(link).protocol !== 'https:') throw Error(`Expected HTTPS in ${f}`);
      if (kind === 'side-projects' && !['listed', 'public', 'building', 'pre-alpha'].includes(data.status))
        throw Error(`Unknown project status in ${f}`);
      return { id, data, html: published(data) ? markdown(body) : '' };
    });
}
const visible = (entry) => published(entry.data);
const byOrder = (a, b) => a.data.order - b.data.order;
const byDate = (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
const translation = (entry) =>
  entry ? { ...entry.data, html: entry.html } : { title: '', description: '', lede: '', html: '' };
const flatten = (entry) => ({ ...translation(entry), id: entry.id });
function iso(date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date)
    throw Error('Invalid date');
  return date;
}
export function collect() {
  const parents = entries('series'),
    sources = entries('notes');
  const series = parents.filter(visible).map(flatten).sort(byDate);
  const notes = [];
  for (const parent of series) {
    iso(parent.date);
    const topics = new Map();
    for (const entry of notesForSeries(parent.id, parents, sources, visible)) {
      const id = cleanId(topicOf(entry.id)),
        lang = languageOf(entry.id);
      const pair = topics.get(id) ?? {};
      if (pair[lang]) throw Error(`Duplicate ${id} ${lang}`);
      pair[lang] = entry;
      topics.set(id, pair);
    }
    for (const [id, pair] of topics) {
      const main = pair.en ?? pair.vi;
      const date = iso(main.data.date);
      notes.push({
        id,
        parent: parent.id,
        date,
        rfc: new Date(date).toUTCString(),
        order: main.data.order,
        en: translation(pair.en),
        vi: translation(pair.vi),
      });
    }
  }
  const about = entries('pages').find((e) => e.id === 'about' && visible(e));
  if (!about || entries('posts').some(visible))
    throw Error('Public page set changed: review the production routes');
  const work = entries('work')
    .filter(visible)
    .sort(byOrder)
    .map((e) => ({ ...flatten(e), host: new URL(e.data.url).host, started: iso(e.data.started) }));
  const side = entries('side-projects')
    .filter(visible)
    .sort(byOrder)
    .map((e) => ({ url: '', repo: '', ...flatten(e) }));
  const reserved = retained.map(cleanId).filter((id) => !parents.some((p) => p.id === id));
  return {
    series,
    notes: notes.sort(byDate),
    reserved,
    about: flatten(about),
    work,
    side,
    tools,
    profile: profileData(profile),
    home: validateCalendar(home),
  };
}
function profileData(s) {
  const date = (value, lang) =>
    new Intl.DateTimeFormat(lang, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(value));
  function labels(locale, lang) {
    return {
      ...calendarSummary(s, lang),
      start: date(s.from, locale),
      end: date(s.through, locale),
      capture: date(s.retrievedAt, locale),
    };
  }
  return {
    calendar: validateCalendar(s),
    offset: new Date(s.from).getUTCDay(),
    captured: s.retrievedAt,
    source: s.source,
    en: labels('en-GB', 'en'),
    vi: labels('vi-VN', 'vi'),
  };
}
