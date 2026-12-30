import { createLake, lakeTrim } from './horizon-lake.js';
import { curve } from './horizon-prints.js';
import { contributionYear } from './horizon-year';
import fallback from '../data/horizon-calendar.json';
import shelf from '../data/reading-shelf.json';
let calendar = contributionYear(fallback);
const q = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const paths = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19"/>',
  moon: '<path d="M21 13A9.3 9.3 0 0 1 11 3a9.2 9.2 0 1 0 10 10Z"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16c-.6-.2-1-.7-1-1.6V5a2 2 0 0 1 2-2h9.5c.9 0 1.4.4 1.5 1"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  GitHub:
    '<path d="M9 21v-3.8C6 18.1 5.6 16 4.4 15M15 21v-3.6c0-1-.2-1.7-.7-2.1 2.8-.3 5.7-1.4 5.7-6 0-1.3-.4-2.4-1.3-3.3 0 0 .5-1.4-.1-3.3-1.2-.4-3.7 1.1-3.7 1.1a13 13 0 0 0-5.8 0S6.6 2.3 5.4 2.7C4.8 4.6 5.3 6 5.3 6A4.8 4.8 0 0 0 4 9.3c0 4.6 2.9 5.7 5.7 6-.5.4-.7 1.1-.7 2.1"/>',
  forward: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}
function describe(el, label) {
  el.title = label;
  el.setAttribute('aria-label', label);
}
let light = false,
  current = null,
  originY = 0;
const pages = all('[data-page]').sort((a, b) => Number(a.dataset.page) - Number(b.dataset.page));
const projectOrder = all('.project[data-page]').map((row) => Number(row.dataset.page));
const routes = pages.map((a) => a.hash.slice(1));
const readers = routes.map((slug) => document.getElementById(slug));
for (const article of readers) article.remove();
const notes = readers.slice(4);
const titleFor = (i) => readers[i].querySelector('h2').textContent.trim();
function clock() {
  q('time').textContent = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date());
}
function themeUI() {
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  q('#theme').innerHTML = icon(light ? 'moon' : 'sun');
  describe(q('#theme'), light ? 'Switch to dark mode' : 'Switch to light mode');
}
let { days, offset } = calendar;
const grid = q('.days');
let chosen = days.length - 1,
  active = false;
const dayFormat = (date, year = true) =>
  new Date(date).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
function dayInfo(i) {
  const d = days[i];
  return dayFormat(d.date) + ' · ' + d.count + ' ' + (d.count === 1 ? 'contribution' : 'contributions');
}
function showCount(i) {
  grid.querySelector('.active')?.classList.remove('active');
  if (i !== null) grid.children[i].classList.add('active');
  q('.day-label').textContent =
    i === null ? dayFormat(calendar.from) + ' – ' + dayFormat(calendar.through) : dayInfo(i);
}
function choose(i) {
  chosen = Math.max(0, Math.min(days.length - 1, i));
  grid.setAttribute('aria-valuenow', chosen + 1);
  grid.setAttribute('aria-valuetext', dayInfo(chosen));
  q('#earlier').disabled = chosen === 0;
  q('#later').disabled = chosen === days.length - 1;
  showCount(active ? chosen : null);
}
function renderCalendar() {
  q('#total').textContent =
    calendar.total.toLocaleString('en-US') +
    (calendar.total === 1 ? ' GitHub contribution' : ' GitHub contributions');
  grid.setAttribute('aria-label', 'Contribution date. Left and right move by day, up and down by week.');
  grid.setAttribute('aria-valuemax', days.length);
  grid.style.setProperty('--weeks', calendar.columns);
  grid.innerHTML = days
    .map(
      (d, i) =>
        '<i aria-hidden="true" data-level="' +
        d.level +
        '"' +
        (i === 0 ? ' style="grid-row:' + (offset + 1) + '"' : '') +
        '></i>',
    )
    .join('');
  q('.key').innerHTML =
    'Less' + [0, 1, 2, 3, 4].map((n) => '<i data-level="' + n + '"></i>').join('') + 'More';
  describe(q('#earlier'), 'Previous day');
  describe(q('#later'), 'Next day');
  choose(chosen);
}
function indexAt(e) {
  const r = grid.getBoundingClientRect();
  const column = Math.floor(((e.clientX - r.left) * calendar.columns) / r.width);
  const row = Math.floor(((e.clientY - r.top) * 7) / r.height);
  const index = column * 7 + row - offset;
  return index >= 0 && index < days.length ? index : null;
}
grid.onpointermove = (e) => {
  if (e.pointerType === 'mouse') showCount(indexAt(e));
};
grid.onpointerleave = () => showCount(active ? chosen : null);
grid.onfocus = () => {
  active = true;
  choose(chosen);
};
grid.onclick = (e) => {
  const index = indexAt(e);
  if (index === null) return;
  active = true;
  choose(index);
};
grid.onkeydown = (e) => {
  const shift = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ArrowUp: 7,
    ArrowDown: -7,
    Home: -days.length,
    End: days.length,
  }[e.key];
  if (shift) {
    e.preventDefault();
    active = true;
    choose(chosen + shift);
  }
  if (e.key === 'Escape') {
    active = false;
    showCount(null);
  }
};
function drawPage() {
  const i = current,
    post = i >= 4,
    reader = readers[i],
    panel = q('.read');
  document.title = titleFor(i) + ' · Sơn';
  panel.classList.toggle('project-story', !post);
  const back = element('button', 'back', post ? 'Back to library' : 'Back to my CV');
  back.dataset.back = '';
  back.insertAdjacentHTML('afterbegin', icon('left'));
  panel.replaceChildren(
    back,
    ...Array.from(reader.querySelectorAll(':scope > h2, :scope > .meta, :scope > .story'), (node) =>
      node.cloneNode(true),
    ),
  );
  finishReader(i);
}
const isProject = (i) => Number.isInteger(i) && i >= 0 && i < 4;
const projectName = (i) => q(`.project[data-page="${i}"] .project-name`);
const projectMotion = window.matchMedia?.('(prefers-reduced-motion: no-preference)');
let titleFlight,
  storyInk = [],
  backPending = false;
function stopTitle() {
  titleFlight?.cancel();
  titleFlight = null;
  storyInk.forEach((a) => a.cancel());
  storyInk = [];
}
projectMotion?.addEventListener?.('change', stopTitle);
// Navigation takes precedence over the title flight, including its delayed story reveal.
function interruptTitle() {
  if (titleFlight || storyInk.length) stopTitle();
}
for (const type of ['wheel', 'pointerdown'])
  document.addEventListener(type, interruptTitle, { passive: true });
document.addEventListener('keydown', (event) => {
  if (['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' ', 'Tab'].includes(event.key))
    interruptTitle();
});
function titleBox(el) {
  if (!el?.animate || !projectMotion?.matches) return;
  const r = el.getBoundingClientRect();
  if (r.width && r.height && r.bottom > 0 && r.top < innerHeight) return r;
}
const indexEffects = new Set();
function playInk(node, frames, timing) {
  if (!projectMotion?.matches || !node?.animate) return;
  const a = node.animate(frames, timing);
  indexEffects.add(a);
  const clear = () => indexEffects.delete(a);
  a.oncancel = clear;
  a.onfinish = clear;
  return a;
}
function settleInk() {
  for (const a of indexEffects) a.cancel();
  indexEffects.clear();
}
projectMotion?.addEventListener('change', settleInk);
function traceRow(row, back = false, delay = 0) {
  if (!row || !projectMotion?.matches) return;
  let line = row.querySelector('.project-rule');
  if (!line) {
    line = document.createElement('span');
    line.className = 'project-rule';
    line.setAttribute('aria-hidden', 'true');
    row.append(line);
  }
  const scale = back ? 'right' : 'left';
  line.style.transformOrigin = scale + ' center';
  playInk(
    line,
    [
      { transform: 'scaleX(0)', opacity: 0.7 },
      { transform: 'scaleX(1)', opacity: 0.64, offset: 0.62 },
      { transform: 'scaleX(1)', opacity: 0 },
    ],
    {
      duration: back ? 510 : 435,
      delay,
      easing: 'cubic-bezier(.22,.69,.23,1)',
    },
  );
}
function signIndex() {
  if (!('IntersectionObserver' in window)) return;
  const seen = new WeakSet();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target: row, isIntersecting, boundingClientRect: box } of entries) {
        if (
          !isIntersecting ||
          current !== null ||
          journey ||
          !summitMotion.matches ||
          seen.has(row) ||
          box.top < ledge()
        )
          continue;
        seen.add(row);
        if (row.classList.contains('project')) traceRow(row);
        else if (row.classList.contains('wordmark')) {
          const line = row.querySelector('path');
          line.setAttribute('pathLength', '1');
          playInk(
            line,
            [
              { strokeDasharray: '1', strokeDashoffset: '.99' },
              { strokeDasharray: '1', strokeDashoffset: '0' },
            ],
            { duration: 560, easing: 'ease-out' },
          );
        } else if (row.classList.contains('weekly')) {
          const pen = row.querySelector('.trace');
          if (pen && !row.hidden) {
            pen.setAttribute('pathLength', '1');
            playInk(
              pen,
              [
                { strokeDasharray: '1', strokeDashoffset: '.998' },
                { strokeDasharray: '1', strokeDashoffset: '0' },
              ],
              { duration: 570, easing: 'cubic-bezier(.22,.66,.32,1)' },
            );
            playInk(row.querySelector('.area'), [{ opacity: 0 }, { opacity: 0.38 }], {
              duration: 400,
              delay: 100,
              fill: 'backwards',
            });
          }
        }
      }
    },
    { threshold: 0.19 },
  );
  for (const el of all('.project,.wordmark,.weekly')) observer.observe(el);
}
function carryTitle(from, el, opening) {
  const to = titleBox(el);
  if (!from || !to) return;
  const scale = from.width / to.width;
  const x = from.left - to.left,
    y = from.top - to.top + (from.height - to.height * scale) / 2;
  titleFlight = el.animate(
    {
      transform: [`translate(${x}px,${y}px) scale(${scale})`, 'none'],
      backgroundColor: ['var(--bg)', 'var(--bg)'],
      outline: ['.14em solid var(--bg)', '.14em solid var(--bg)'],
    },
    {
      duration: opening ? 265 : 210,
      fill: 'backwards',
      easing: 'cubic-bezier(.2,.8,.2,1)',
    },
  );
  if (opening && y > 36) {
    storyInk = all('.read .meta,.read .story').map((node) =>
      node.animate({ opacity: [0, 1] }, { delay: 115, duration: 145, fill: 'backwards', easing: 'ease-out' }),
    );
  }
}
let originView = 'cv';
function route(i, initial = false) {
  const prev = current;
  if (i === prev) return;
  const opening = prev === null && isProject(i),
    closing = i === null && isProject(prev);
  const from =
    !initial &&
    titleBox(opening ? projectName(i) : closing && originY !== null ? q('.read .project-name') : null);
  stopTitle();
  settleInk();
  cancelPlot();
  if (prev === null) {
    originView = initial
      ? i >= 4
        ? 'writing'
        : 'cv'
      : document.body.classList.contains('shelf-page')
        ? shelfView
        : document.body.classList.contains('library-preview')
          ? 'library'
          : 'cv';
    originY = initial ? null : scrollY;
    returnRow = initial ? null : q('[data-page="' + i + '"]');
  }
  if (
    window === window.top &&
    prev === null &&
    i !== null &&
    history.state?.fromCV &&
    Number.isFinite(history.state.projectY)
  ) {
    originY = history.state.projectY;
    returnRow = q('[data-page="' + (history.state.originPage ?? i) + '"]');
  }
  stopJump();
  clearChapterMotion();
  current = i;
  document.body.classList.toggle('reading', i !== null);
  q('#cv').hidden = i !== null;
  q('.read').hidden = i === null;
  if (i === null) {
    q('.reader-meter').hidden = true;
    destination(window === top ? location.hash.slice(1) : originView);
    const row = returnRow || q(`[data-page="${prev}"]`);
    returnRow = null;
    selectSection(Number(row?.dataset.page) >= 4 ? 'library' : 'built', false);
    row?.focus({ preventScroll: true });
    if (originY === null && row) row.scrollIntoView({ block: 'center' });
    else window.scrollTo(0, originY);
    restorePlot();
    if (row) {
      safeReturn(row);
      if (!closing)
        playInk(row.querySelector('.post-title'), [{ color: 'var(--accent)' }, { color: 'var(--title)' }], {
          duration: 550,
        });
    }
    if (closing && row && row.classList.contains('project')) {
      if (row.dataset.page === String(prev)) carryTitle(from, row.querySelector('.project-name'), false);
      if (!initial) traceRow(row, true, 100);
    }
    positionIndex();
  } else {
    drawPage();
    window.scrollTo(0, 0);
    q('.read h2').focus({ preventScroll: true });
    positionIndex();
    if (!opening && prev === null && !initial)
      playInk(q('.read .story'), { opacity: [0.55, 1] }, { duration: 190, easing: 'ease-out' });
    if (opening) carryTitle(from, q('.read .project-name'), true);
  }
}
function visit(i) {
  if (isProject(i) && i === current) return;
  if (window === window.top) {
    if (i === null && history.state?.fromCV) {
      if (backPending) return;
      backPending = true;
      history.go(-1 - (history.state.readingDepth || 0));
      return;
    }
    history.pushState(
      i === null ? null : { fromCV: true, projectY: scrollY, originPage: i, readingDepth: 0 },
      '',
      i === null ? (current >= 4 ? '#' + shelfView : '#cv') : '#' + routes[i],
    );
  }
  route(i);
}
function locationPage(initial) {
  backPending = false;
  const i = routes.indexOf(location.hash === '#mount' ? 'omarchy-theme' : location.hash.slice(1));
  const part = location.hash.slice(1);
  const wasReading = current !== null;
  if (i === -1 && !wasReading) {
    destination(part);
    if (!sections.includes(part))
      scrollTo(0, initial === true ? 0 : shelfViews.includes(part) ? shelfY : aboutY);
  }
  route(i < 0 ? null : i, initial === true);
  if (wasReading && i < 0) return;
  if (sections.includes(part) && initial === true) {
    const startHere = () => {
      if (current === null && location.hash === '#' + part) goChapter(part, false);
    };
    startHere();
    window.addEventListener('load', () => requestAnimationFrame(startHere), {
      once: true,
    });
  } else if (sections.includes(part)) goChapter(part, false);
}
window.addEventListener('hashchange', locationPage);
q('.jump').onclick = (e) => {
  e.preventDefault();
  q('main').focus({ preventScroll: true });
  scrollTo(0, 0);
};
q('#content').addEventListener('click', (e) => {
  const el = e.target.closest('[data-page],[data-back]');
  if (!el || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  visit(el.hasAttribute('data-back') ? null : Number(el.dataset.page));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]') && current !== null) visit(null);
});
q('#gh').insertAdjacentHTML('afterbegin', icon('GitHub'));
q('#earlier').innerHTML = q('#later').innerHTML = icon('left');
try {
  light = localStorage.getItem('theme') === 'light';
} catch {}
let pendingScenes = 0;
function transitionScene(change, canSkipInk) {
  if (!summitMotion.matches || !document.startViewTransition) return change();
  const skipInk = pendingScenes === 0 && canSkipInk?.();
  const transition = document.startViewTransition(() => {
    // The browser runs this later, after the old-root capture.
    if (skipInk && pendingScenes === 1 && canSkipInk()) return change();
    const painted = new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        document.removeEventListener('ink-ready', done);
        resolve();
      };
      const timer = setTimeout(done, 300);
      document.addEventListener('ink-ready', done);
    });
    change();
    return painted;
  });
  pendingScenes++;
  const settle = () => pendingScenes--;
  transition.finished.then(settle, settle);
  transition.ready.catch(() => {});
  return transition.finished;
}
q('#theme').onclick = async () => {
  if (document.body.hasAttribute('data-flipping')) return;
  light = !light;
  try {
    localStorage.setItem('theme', light ? 'light' : 'dark');
  } catch {}
  document.body.setAttribute('data-flipping', '');
  try {
    await transitionScene(themeUI);
  } finally {
    document.body.removeAttribute('data-flipping');
  }
};
let returning = 0;
function cancelHome() {
  cancelAnimationFrame(returning);
  returning = 0;
}
function returnHome() {
  stopJump();
  cancelHome();
  const from = scrollY,
    start = performance.now();
  const shelf = document.body.classList.contains('shelf-page');
  if (!shelf && window === top)
    try {
      history.replaceState(null, '', '#cv');
    } catch {}
  const finish = () => {
    scrollTo(0, 0);
    q('.destinations a' + (shelf ? '[data-dest=about]' : '[data-dest=writing]')).focus({
      preventScroll: true,
    });
    positionIndex();
    returning = 0;
  };
  const frame = (t) => {
    const u = Math.max(0, (t - start) / Math.min(850, 290 + Math.sqrt(from) * 12));
    if (u >= 1 || !summitMotion.matches) {
      finish();
      return;
    }
    scrollTo(0, from * (1 - u) ** 3 * (1 + 2.6 * u));
    returning = requestAnimationFrame(frame);
  };
  if (summitMotion.matches && from > 36) returning = requestAnimationFrame(frame);
  else finish();
}
q('#top').onclick = returnHome;
let timer;
q('#copy').onclick = async () => {
  const status = q('#copyStatus');
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText('tuanson.le03@gmail.com');
    status.textContent = 'Email copied';
    q('#copy').innerHTML = icon('check');
    timer = setTimeout(() => {
      status.replaceChildren();
      q('#copy').innerHTML = icon('copy');
    }, 2300);
  } catch {
    status.innerHTML = `<label>Copy the selected email<input readonly value="tuanson.le03@gmail.com"></label>`;
    const input = status.querySelector('input');
    input.onblur = () => status.replaceChildren();
    input.focus();
    input.select();
    input.scrollIntoView({ block: 'nearest' });
  }
};
let filter = 'all';
function element(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}
const writingTab = q('.destinations [data-dest=writing]');
const shelfViews = ['index', 'writing', 'reading'];
let shelfView = 'writing';
let aboutY = 0;
let shelfY = 0;
let lastAuthor = 'writing';

function destination(key) {
  if (key === 'reading' && !hasSources) key = 'writing';
  const writing = shelfViews.includes(key);
  const changed = writing !== document.body.classList.contains('shelf-page');
  document.body.classList.toggle('shelf-page', writing);
  if (changed) lake.showLibrary(writing, stage);
  document.body.classList.toggle('library-preview', key === 'library');
  if (writing) {
    shelfView = key;
    if (key !== 'index') lastAuthor = key;
    writingTab.href = '#' + key;
  }
  filter = !writing || key === 'index' ? 'all' : key === 'reading' ? 'read' : 'writing';
  for (const link of all('.destinations [data-dest]')) {
    if ((link === writingTab) === writing) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  q('.reading-plate').dataset.filter = filter;
  q('.shelf-tools').hidden = !writing;
  document.title = writing ? 'Library · Sơn' : 'Sơn · @sonldv';
  document.body.classList.toggle('list-index', filter === 'all');
  q('.index-toggle span').textContent = filter === 'all' ? 'Summaries' : 'Table';
  for (const button of all('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
  q('#notes').hidden = filter === 'read';
  q('#my-entries').hidden = !hasSources || !writing || filter === 'writing';
  if (changed) followScroll();
}

function sameReadAtTop(view) {
  return (
    shelfView === view &&
    location.hash === '#' + view &&
    scrollY === 0 &&
    document.body.matches('.shelf-page[data-shore=ready]:not(.reading,[data-flipping])')
  );
}

for (const link of all('[data-dest]')) {
  const openView = () => {
    const writing = link.dataset.dest === 'writing';
    const key = writing ? shelfView : 'cv';
    const changed = writing !== document.body.classList.contains('shelf-page');
    if (changed) {
      if (writing) aboutY = scrollY;
      else shelfY = scrollY;
    }
    stopJump();
    if (location.hash !== '#' + key) history.pushState(null, '', '#' + key);
    destination(key);
    scrollTo({ top: changed ? (writing ? shelfY : aboutY) : 0, behavior: 'instant' });
    const target = writing ? q('.mast [data-dest=about]') : writingTab;
    target.focus({ preventScroll: true });
    positionIndex();
  };
  link.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const view = shelfView;
    transitionScene(openView, link === writingTab ? () => sameReadAtTop(view) : undefined);
  };
}
q('.destinations').onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  const links = all('.destinations a').filter((a) => a.offsetWidth);
  const i = links.indexOf(e.target);
  const idx =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? links.length - 1
        : (i + (e.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length;
  links[idx].focus();
};
for (const button of all('[data-filter],.index-toggle')) {
  button.onclick = () => {
    const key = button.dataset.filter
      ? button.dataset.filter === 'read'
        ? 'reading'
        : 'writing'
      : filter === 'all'
        ? lastAuthor
        : 'index';
    history.replaceState(null, '', '#' + key);
    destination(key);
  };
}
for (const item of shelf) {
  const url = new URL(item.url);
  if (url.protocol !== 'https:') continue;
  const link = element('a', 'post source');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const title = element('span', 'post-title', item.title);
  title.insertAdjacentHTML(
    'beforeend',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>',
  );
  link.append(
    title,
    element('span', 'date', [item.author, item.date, url.hostname].filter(Boolean).join(' · ')),
  );
  if (item.text) link.append(element('span', 'teaser', item.text));
  q('#my-entries').append(link);
}
const hasSources = Boolean(q('#my-entries .source'));
q('button[data-filter="read"]').hidden = !hasSources;
for (const panel of all('#notes,#my-entries')) {
  panel.querySelectorAll('.post').forEach((row, i) => (row.dataset.item = String(i + 1).padStart(2, '0')));
}
for (const title of all('.post-title')) {
  if (!title.querySelector('svg')) title.insertAdjacentHTML('beforeend', icon('forward'));
  const text = title.firstChild;
  const words = text.textContent.trim().split(' ');
  const tail = element('span', 'end-word', words.pop());
  text.textContent = words.join(' ') + ' ';
  tail.append(title.querySelector('svg'));
  title.append(tail);
}

{
  const timeline = q('.timeline'),
    still = matchMedia('(prefers-reduced-motion: reduce)');
  const nodeCenter = parseFloat(getComputedStyle(timeline).getPropertyValue('--node-center'));
  let frame = 0;
  function drawTimeline() {
    frame = 0;
    if (!timeline.getClientRects().length) return;
    const readingY = ledge() + (innerHeight - ledge()) * 0.38;
    const segments = Array.from(timeline.children, (role) => {
      const { top, height } = role.getBoundingClientRect();
      const distance = readingY - top - nodeCenter;
      return [role, Math.max(0, Math.min(height, distance)) + 'px', distance >= 0];
    });
    for (const [role, length, reached] of segments) {
      if (role.nextElementSibling && role.style.getPropertyValue('--read-length') !== length)
        role.style.setProperty('--read-length', length);
      role.toggleAttribute('data-reached', reached);
    }
  }
  function queueTimeline() {
    if (!still.matches && !frame) frame = requestAnimationFrame(drawTimeline);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) window.addEventListener('scroll', queueTimeline, { passive: true });
      else window.removeEventListener('scroll', queueTimeline);
      queueTimeline();
    }).observe(timeline);
  } else window.addEventListener('scroll', queueTimeline, { passive: true });
  window.addEventListener('resize', queueTimeline);
  window.addEventListener('pageshow', queueTimeline);
  still.addEventListener('change', queueTimeline);
  timeline.addEventListener('toggle', queueTimeline, true);
  if ('ResizeObserver' in window) new ResizeObserver(queueTimeline).observe(timeline);
  document.fonts.ready.then(queueTimeline);
  queueTimeline();
}
q('.wordmark').onclick = (e) => {
  e.preventDefault();
  if (document.body.classList.contains('shelf-page')) {
    destination('cv');
    scrollTo(0, 0);
  }
  returnHome();
};
let returnRow = null,
  indexFrame = 0;
const summitMotion = matchMedia('(prefers-reduced-motion: no-preference)');
function finishReader(i) {
  const series = i < 4 ? projectOrder : notes.map((_, n) => n + 4),
    next = series[(series.indexOf(i) + 1) % series.length],
    panel = q('.read');
  const loop = series[series.length - 1] === i;
  const title = titleFor(next);
  const meta = panel.querySelector('.meta'),
    body = panel.querySelector('.story');
  if (i >= 4) {
    meta.append('  /  ' + minutes(body.textContent));
  } else {
    const badge = q('.project[data-page="' + i + '"] .state').cloneNode(true);
    const info = meta.textContent.split(' · ').slice(1).join(' · ');
    meta.replaceChildren(badge, document.createTextNode(info));
    setReaderLead(i, body);
  }
  const end = element('nav', 'reader-end'),
    nextLink = element('a', 'next');
  end.setAttribute('aria-label', i < 4 ? 'More projects' : 'More writing');
  nextLink.href = '#' + routes[next];
  const text = element('span', 'next-label');
  text.append(
    element(
      'small',
      '',
      loop ? (i < 4 ? 'First project' : 'First article') : i < 4 ? 'Next project' : 'Next article',
    ),
    element('strong', '', title),
  );
  nextLink.append(text);
  nextLink.insertAdjacentHTML('beforeend', icon('forward'));
  nextLink.onclick = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (window === top) {
      const state = history.state || {};
      history.pushState({ ...state, readingDepth: (state.readingDepth || 0) + 1 }, '', nextLink.href);
    }
    route(next);
    if (next < 4)
      playInk(
        panel,
        [
          { opacity: 0.5, transform: 'translateX(9px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 230, easing: 'ease-out' },
      );
  };
  end.append(panel.querySelector('.back').cloneNode(true));
  end.append(nextLink);
  panel.append(end);
  q('.reader-meter').hidden = i < 4;
}
function minutes(text) {
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).length / 220)) + ' min read';
}
const stage = q('.stage');
const mast = q('.mast');
const lake = createLake(q('.crossing'), summitMotion, lockedDepth);
function ledge() {
  return mast.offsetHeight + (document.body.classList.contains('shelf-page') ? 0 : lockedDepth());
}
function lockedDepth() {
  const H = innerHeight;
  const amount =
    innerWidth < 660 ? 0.282 + 0.02 * curve((H - 740) / 100) : 0.293 + 0.045 * curve((H - 740) / 160);
  return Math.round(H * amount);
}

function followScroll() {
  if (current !== null) return;
  mast.style.setProperty('--cap', curve(scrollY / 95));
  if (document.body.classList.contains('shelf-page')) {
    lake.compose(1);
    return;
  }
  const bar = mast.offsetHeight,
    height = innerHeight;
  const start = q('.profile').getBoundingClientRect().bottom;
  const full = q('.crossing .surface').clientHeight;
  if (!full) return;
  const compact = Math.min(full, lockedDepth());
  const still = !summitMotion.matches;
  const distance = Math.max(0, bar - start);
  const shortening = still
    ? 0
    : Math.max(0, Math.min(full - compact, full * 0.17, full + start + scrollY - height + 10));
  const trim = full - compact - shortening;
  stage.style.setProperty('--shorten', Math.floor(shortening) + 'px');
  const easeOut = (length) =>
    length === 0 ? 0 : still ? length : length * (1 - Math.max(0, 1 - distance / (2.32 * length)) ** 2.32);
  const depth = Math.round(full - shortening - easeOut(trim));
  const work = q('#experience').getBoundingClientRect().top;
  const studio = q('#built').getBoundingClientRect().top;
  const shoreY = bar + compact;
  const evening = curve((height - studio) / Math.max(1, height - shoreY));
  const homecoming = curve(
    (height - q('#library').getBoundingClientRect().top) / Math.max(65, height * 0.27),
  );
  const near = curve((distance - trim * 0.55) / Math.max(145, trim * 0.47 + Math.min(175, height * 0.22)));
  stage.style.setProperty('--depth', depth + 'px');
  const crop = lakeTrim(full, compact);
  const lift = -easeOut(crop);
  stage.style.setProperty('--trim', crop + 'px');
  stage.style.setProperty('--lift', lift.toFixed(2) + 'px');
  const root = document.documentElement.style;
  root.setProperty(
    '--entry-gap',
    (still ? 0 : Math.ceil(Math.max(0, height - full - start - scrollY))) + 'px',
  );
  root.setProperty('--after-water', compact + 'px');
  root.setProperty('--water-safe', bar + compact + 18 + 'px');
  lake.compose(still ? 1 : evening, {
    evening,
    homecoming,
    depth,
    lift,
    y: scrollY,
    top: start - bar,
    work,
    locked: compact + bar,
    near,
    still,
  });
}
document.addEventListener('focusin', (e) => {
  if (!e.target.matches(':focus-visible') || !e.target.closest('.activity,#cv')) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (
        e.target !== document.activeElement ||
        current !== null ||
        journey ||
        document.body.classList.contains('shelf-page')
      )
        return;
      const r = e.target.getBoundingClientRect();
      if (r.top >= stage.getBoundingClientRect().bottom + 18 && r.bottom <= innerHeight - 5) return;
      const offset = q('.profile').getBoundingClientRect().bottom - mast.offsetHeight;
      if (e.target.closest('.activity') && r.bottom - offset < innerHeight - 5)
        scrollTo({ top: scrollY + offset, behavior: 'instant' });
      else e.target.scrollIntoView({ block: 'center', behavior: 'instant' });
    }),
  );
});
let activePart = 'built',
  focusedChapter = '',
  journey = null;
const fades = new Set();
const sections = ['built', 'experience', 'library'];
function floatInk(el, keyframes, opts) {
  if (!el || !summitMotion.matches || !el.animate) return;
  const effect = el.animate(keyframes, opts);
  fades.add(effect);
  effect.oncancel = effect.onfinish = () => fades.delete(effect);
}
function clearChapterMotion() {
  for (const a of fades) a.cancel();
  fades.clear();
}
const stops = sections.map((k) => q('[data-chapter="' + k + '"]'));
function indicate(key) {
  if (focusedChapter === key) return;
  focusedChapter = key;
  for (const a of all('.index-links a')) {
    if (a.dataset.go === key) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
  for (const a of all('[data-section]')) a.toggleAttribute('data-active', a.dataset.section === key);
}
function updateChapter(y, limit) {
  if (current !== null) {
    indicate(current >= 4 ? 'library' : 'built');
    return;
  }
  if (document.body.classList.contains('shelf-page')) return;
  const target = ledge() + (innerHeight - ledge()) * 0.36;
  mast.toggleAttribute('data-in-section', q('#built').getBoundingClientRect().top <= target);
  let idx = 0;
  for (let i = 1; i < stops.length; i++) {
    const top = stops[i].getBoundingClientRect().top;
    if (top <= target) idx = i;
  }
  if (y >= limit - 2 && limit > 2) idx = 2;
  const key = journey?.key || sections[idx];
  if (activePart !== key) {
    selectSection(key, false);
  } else indicate(key);
}
function selectSection(key, animate) {
  const prev = activePart,
    idx = sections.indexOf(key);
  activePart = key;
  indicate(key);
  if (prev === key && animate) return;

  clearChapterMotion();
  if (!animate) return;
  const heading = stops[idx].querySelector('h2');
  floatInk(
    heading,
    [
      { color: 'var(--accent)', translate: '0 2px' },
      { color: 'var(--title)', translate: '0 0' },
    ],
    {
      duration: 415,
      delay: journey ? Math.max(0, journey.ms - 130) : 0,
      easing: 'cubic-bezier(.22,.64,.28,1)',
    },
  );
}
function stopJump() {
  if (journey) cancelAnimationFrame(journey.id);
  journey = null;
}
function chapterY(key) {
  const start = scrollY + stops[sections.indexOf(key)].querySelector('h2').getBoundingClientRect().top;
  return Math.max(
    0,
    Math.min(
      document.documentElement.scrollHeight - innerHeight,
      start - ledge() - Math.min(46, innerHeight * (key === 'built' ? 0.034 : 0.05)),
    ),
  );
}
function finishJump() {
  if (!journey) return;
  const { key } = journey;
  stopJump();
  scrollTo({ top: chapterY(key), behavior: 'instant' });
  const heading = stops[sections.indexOf(key)].querySelector('h2');
  heading.focus({ preventScroll: true });
  if (key === 'built') traceRow(q('#cv .project'));
  positionIndex();
}
function goChapter(key, animated = true) {
  stopJump();
  if (window === top && location.hash !== '#' + key) history.replaceState(null, '', '#' + key);
  const head = stops[sections.indexOf(key)].querySelector('h2');
  head.tabIndex = -1;

  const from = scrollY,
    delta = chapterY(key) - from,
    start = performance.now(),
    ms = Math.min(760, 275 + Math.sqrt(Math.abs(delta)) * 11);
  journey = { key, id: 0, ms };
  selectSection(key, animated);
  if (!animated || !summitMotion.matches || Math.abs(delta) < 3) {
    finishJump();
    return;
  }
  const tick = (t) => {
    if (!journey) return;
    const f = Math.min(1, Math.max(0, (t - start) / ms));
    if (f >= 1) {
      finishJump();
      return;
    }
    const ease = 1 - (1 - f) ** 3 * (1 + 2.6 * f);
    scrollTo({
      top: from + delta * ease,
      behavior: 'instant',
    });
    journey.id = requestAnimationFrame(tick);
  };
  journey.id = requestAnimationFrame(tick);
}
function initChapters() {
  all('#notes .post').forEach((row, i) => {
    const article = notes[i];
    const lines = article.querySelector('p')?.textContent.match(/[^.]+\./g);
    if (lines)
      row.append(
        element(
          'span',
          'teaser',
          lines
            .slice(0, i === 0 ? 1 : 2)
            .join('')
            .trim(),
        ),
      );
  });

  selectSection('built', false);
  lake.init(followScroll);
  if ('IntersectionObserver' in window) {
    const entrances = new IntersectionObserver((entries, observer) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (boundingClientRect.top < innerHeight / 2) continue;
        playInk(
          target,
          { opacity: [0.94, 1] },
          {
            duration: 240,
            easing: 'ease-out',
          },
        );
      }
    });
    for (const row of all('#cv .project, #cv details.role')) entrances.observe(row);
  }
  q('.index-links').onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = sections.indexOf(e.target.dataset.go);
    e.stopPropagation();
    const step = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3;
    const dest = q('[data-go="' + sections[step] + '"]');
    dest.focus({ preventScroll: true });
    dest.click();
  };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
    window.addEventListener(
      type,
      (event) => {
        if (event.defaultPrevented) return;
        cancelHome();
        if (journey) {
          stopJump();
          positionIndex();
        }
      },
      { passive: true },
    );

  const setWidth = () =>
    document.documentElement.style.setProperty('--scene-width', document.documentElement.clientWidth + 'px');
  setWidth();
  new ResizeObserver(setWidth).observe(document.documentElement);
  const watch = new ResizeObserver(() => {
    if (!indexFrame) indexFrame = requestAnimationFrame(positionIndex);
  });
  for (const group of all('#cv>.group,.crossing')) watch.observe(group);
  positionIndex();
}
function positionIndex() {
  indexFrame = 0;
  const y = scrollY,
    limit = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const ratio = Math.min(1, Math.max(0, y / limit));
  updateChapter(y, limit);
  followScroll();
  q('.reader-meter').style.transform = 'scaleX(' + ratio + ')';
}
function startSummit() {
  const links = q('.index-links');
  for (const row of all('#notes a'))
    row
      .querySelector('.date')
      .append(' · ' + minutes(notes[Number(row.dataset.page) - 4].querySelector('.story').textContent));
  links.hidden = false;
  const queue = () => {
    if (!indexFrame) indexFrame = requestAnimationFrame(positionIndex);
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  summitMotion.addEventListener('change', queue);
  document.fonts.ready.then(queue);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(q('#content'));
  function jumpSection(key) {
    destination(key);
    if (current !== null) {
      if (window === top) history.pushState(null, '', '#cv');
      route(null);
    }
    goChapter(key);
    queue();
  }
  for (const a of all('[data-go],[data-section]'))
    a.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      jumpSection(a.dataset.go || a.dataset.section);
    };
  const expand = q('#expand-work'),
    roles = all('.role');
  expand.hidden = false;
  function state() {
    expand.textContent = roles.every((r) => r.open) ? 'Collapse all' : 'Expand all';
    queue();
  }
  expand.onclick = () => {
    const open = !roles.every((r) => r.open);
    for (const r of roles) r.open = open;
    state();
  };
  q('.timeline').addEventListener('toggle', state, true);
  setupPlot();
}
function setupPlot() {
  const plot = q('.weekly'),
    graph = q('.graph'),
    buttons = all('[data-mode]'),
    heat = q('.heat');
  let weeks,
    pts,
    pin,
    guide,
    weekly = false,
    at = 0,
    manipulated = false,
    fx = [],
    weekPicked = false;
  function refreshRidge() {
    const selected = weekPicked ? chosen : -1;
    weeks = Array.from({ length: Math.ceil((days.length + offset) / 7) }, (_, i) => {
      const start = Math.max(0, i * 7 - offset),
        end = Math.min(days.length, (i + 1) * 7 - offset);
      const n = days.slice(start, end).reduce((sum, d) => sum + d.count, 0);
      return { start, end, n };
    });
    const high = Math.max(...weeks.map((w) => w.n), 1);
    plot.setAttribute('aria-valuemax', weeks.length);
    pts = weeks.map((w, i) => [((i + 0.5) * 636) / calendar.columns, 106 - 98 * Math.sqrt(w.n / high)]);
    const stroke = 'M' + pts.map((p) => p.join(' ')).join(' L') + (pts.length === 1 ? 'h0' : '');
    graph.innerHTML =
      '<defs><pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.3" fill="currentColor"/></pattern></defs>' +
      [8, 40, 73, 106].map((y) => '<path class="gridline" d="M0 ' + y + 'H636"/>').join('') +
      '<path class="area" d="' +
      stroke +
      ` V108 H${pts[0][0]}Z" fill="url(#grain)" opacity=".66"/><path class="trace" d="` +
      stroke +
      '"/><path class="cursor"/><circle class="pin" r="4" stroke="var(--bg)" stroke-width="1.5" fill="var(--title)"/>';
    pin = q('.pin');
    guide = q('.cursor');
    at = selected < 0 ? weeks.length - 1 : Math.floor((selected + offset) / 7);
    if (weekly) mark(at, false);
  }
  refreshRidge();
  function frameOfWeek(i) {
    const [previewX, previewY] = pts[i];
    plot.toggleAttribute('data-viewing', true);
    pin.setAttribute('cx', previewX);
    pin.setAttribute('cy', previewY);
    guide.setAttribute('d', 'M' + previewX + ' 0V108');
    const w = weeks[i],
      from = dayFormat(days[w.start].date, false),
      to = dayFormat(days[w.end - 1].date, false);
    const range = w.end - w.start > 1 ? from + ' – ' + to : from;
    const desc =
      range + ' · ' + w.n.toLocaleString('en-US') + (w.n === 1 ? ' contribution' : ' contributions');
    q('.day-label').textContent = desc;
    return desc;
  }
  function mark(i, pick = true) {
    if (pick) weekPicked = true;
    at = Math.min(weeks.length - 1, Math.max(i, 0));
    const desc = frameOfWeek(at);
    if (!weekPicked) {
      plot.removeAttribute('data-viewing');
      guide.removeAttribute('d');
      showCount(null);
    }
    plot.setAttribute('aria-valuenow', at + 1);
    plot.setAttribute('aria-valuetext', desc);
    q('#earlier').disabled = at === 0;
    q('#later').disabled = at === weeks.length - 1;
  }
  function hitWeek(e) {
    const b = plot.getBoundingClientRect();
    return Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * calendar.columns));
  }
  let scrub = null;
  plot.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || hitWeek(e) >= weeks.length) return;
    if (e.pointerType === 'mouse') {
      mark(hitWeek(e));
      plot.focus({ preventScroll: true });
      return;
    }
    scrub = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      initial: at,
      picked: weekPicked,
      drag: false,
    };
    plot.setPointerCapture(e.pointerId);
  };
  plot.onpointermove = (e) => {
    if (e.pointerType === 'mouse') {
      const index = hitWeek(e);
      if (e.buttons) mark(index);
      else if (index < weeks.length) frameOfWeek(index);
      else mark(at, false);
      return;
    }
    if (scrub?.id !== e.pointerId) return;
    const dx = Math.abs(e.clientX - scrub.x),
      dy = Math.abs(e.clientY - scrub.y);
    if (!scrub.drag && dy > 6 && dy >= dx) {
      scrub = null;
      return;
    }
    if (dx > 8 && dx > dy) scrub.drag = true;
    if (scrub.drag) mark(hitWeek(e));
  };
  plot.onpointerup = (e) => {
    if (scrub?.id !== e.pointerId) return;
    if (scrub.drag || Math.abs(e.clientY - scrub.y) < 8) mark(hitWeek(e));
    scrub = null;
  };
  plot.onpointercancel = plot.onlostpointercapture = (e) => {
    if (scrub?.id !== e.pointerId) return;
    weekPicked = scrub.picked;
    mark(scrub.initial, false);
    scrub = null;
  };
  plot.onpointerleave = (e) => {
    if (weekly && e.pointerType === 'mouse') mark(at, false);
  };
  restorePlot = () => {
    if (weekly) mark(at, false);
    else showCount(active ? chosen : null);
  };
  plot.onkeydown = (e) => {
    const step = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowUp: 1,
      ArrowDown: -1,
      Home: -weeks.length,
      End: weeks.length,
    }[e.key];
    if (step) {
      e.preventDefault();
      mark(at + step);
    }
  };
  q('#earlier').onclick = () => {
    if (weekly) mark(at - 1);
    else {
      active = true;
      manipulated = true;
      choose(chosen - 1);
    }
  };
  q('#later').onclick = () => {
    if (weekly) mark(at + 1);
    else {
      active = true;
      manipulated = true;
      choose(chosen + 1);
    }
  };
  grid.addEventListener('keydown', () => {
    manipulated = true;
  });
  grid.addEventListener('click', () => {
    manipulated = true;
  });
  const reset = () => {
    fx.forEach((a) => a.cancel());
    fx = [];
    heat.querySelector('.transit')?.remove();
  };
  cancelPlot = reset;
  summitMotion.addEventListener('change', () => {
    reset();
    if (current === null) restorePlot();
  });
  function switchPlot(ridge, animate = true) {
    if (ridge === weekly) return;
    reset();
    weekly = ridge;
    heat.classList.toggle('is-ridge', ridge);
    grid.hidden = ridge;
    plot.hidden = !ridge;
    describe(q('#earlier'), ridge ? 'Previous week' : 'Previous day');
    describe(q('#later'), ridge ? 'Next week' : 'Next day');
    buttons.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mode === 'ridge') === ridge)));
    if (ridge) {
      weekPicked = manipulated;
      mark(manipulated ? Math.floor((chosen + offset) / 7) : at, false);
      manipulated = false;
    } else {
      if (weekPicked) {
        const w = weeks[at];
        if (chosen < w.start || chosen >= w.end) chosen = w.start;
      }
      active = weekPicked;
      manipulated = weekPicked;
      choose(chosen);
    }
    if (!animate || !summitMotion.matches) return;
    const dst = ridge ? plot : grid;
    const box = dst.getBoundingClientRect();
    if (!box.width) return;
    const fxLayer = document.createElement('canvas'),
      base = heat.getBoundingClientRect();
    fxLayer.className = 'transit';
    fxLayer.setAttribute('aria-hidden', 'true');
    const ratio = Math.min(2, devicePixelRatio || 1);
    fxLayer.width = box.width * ratio;
    fxLayer.height = box.height * ratio;
    fxLayer.style.cssText =
      'position:absolute;pointer-events:none;left:0;top:' +
      (box.top - base.top) +
      'px;width:' +
      box.width +
      'px;height:' +
      box.height +
      'px';
    heat.append(fxLayer);
    const ctx = fxLayer.getContext('2d');
    ctx.scale(ratio, ratio);
    const color = getComputedStyle(document.documentElement).getPropertyValue('--accent');
    const start = performance.now();
    const ease = (t) => t * t * (3 - 2 * t);
    function ink(t) {
      if (!fxLayer.isConnected || current !== null) return;
      const f = Math.min(1, Math.max(0, (t - start) / 435));
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.fillStyle = color;
      for (let j = 0; j < days.length; j++) {
        const c = Math.floor((j + offset) / 7),
          r = (j + offset) % 7,
          [a, b] = pts[c],
          k = ease(Math.min(1, Math.max(0, (f - (ridge ? c : calendar.columns - 1 - c) * 0.005) / 0.71))),
          mix = ridge ? k : 1 - k;
        const x = (a / 636) * box.width,
          y = (((r + 0.5) / 7) * (1 - mix) + ((b + 2 + ((106 - b) * r) / 7) / 112) * mix) * box.height;
        const size = Math.max(1.5, box.width / 100) * (1 - 0.6 * mix);
        ctx.globalAlpha = (0.18 + 0.2 * days[j].level) * (1 - f ** 3);
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
      if (f < 1) requestAnimationFrame(ink);
      else fxLayer.remove();
    }
    ink(start);
    const anim = playInk(dst, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 205,
      delay: 175,
      fill: 'backwards',
      easing: 'ease-out',
    });
    if (anim) fx.push(anim);
  }
  for (const button of buttons) button.onclick = () => switchPlot(button.dataset.mode === 'ridge');
  q('.plot-mode').hidden = false;
  if (summitMotion.matches) switchPlot(true, false);
  async function updateCalendar() {
    try {
      const response = await fetch('/api/github-calendar', {
        credentials: 'omit',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok || Number(response.headers.get('content-length')) > 131072) return;
      const text = await response.text();
      if (text.length > 131072) return;
      const { calendar: next, meta } = JSON.parse(text);
      if (meta?.source !== 'github-graphql' || !['fresh', 'cache', 'stale'].includes(meta.mode)) return;
      const { validateCalendar } = await import('./contribution-calendar.mjs');
      validateCalendar(next);
      if (
        next.days.length !== 365 ||
        next.through < calendar.through ||
        Date.parse(next.retrievedAt) < Date.parse(calendar.retrievedAt)
      )
        return;
      const date = days[weekly && weekPicked ? weeks[at].start : chosen].date;
      reset();
      calendar = contributionYear(next);
      ({ days, offset } = calendar);
      chosen =
        active || (weekly && weekPicked)
          ? Math.max(
              0,
              days.findIndex((day) => day.date === date),
            )
          : days.length - 1;
      renderCalendar();
      refreshRidge();
      if (weekly) {
        describe(q('#earlier'), 'Previous week');
        describe(q('#later'), 'Next week');
      }
      return meta.mode !== 'stale';
    } catch {
      return false;
    }
  }
  const interval = 15 * 60 * 1000;
  let timer,
    due = 0,
    busy = false,
    retryDelay = 1500;
  async function refresh() {
    clearTimeout(timer);
    if (document.hidden || busy) return;
    const remaining = due - Date.now();
    if (remaining > 0) {
      timer = setTimeout(refresh, remaining);
      return;
    }
    busy = true;
    const fresh = await updateCalendar();
    busy = false;
    const delay = fresh ? interval : retryDelay;
    retryDelay = fresh ? 1500 : Math.min(interval, Math.max(60_000, retryDelay * 2));
    due = Date.now() + delay;
    if (!document.hidden) timer = setTimeout(refresh, delay);
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refresh();
  });
  requestAnimationFrame(() => requestAnimationFrame(refresh));
}

let cancelPlot = () => {},
  restorePlot = () => {};
function holdSpace() {
  if (window === window.top && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
  summitMotion.addEventListener('change', () => {
    if (!summitMotion.matches) {
      finishJump();
      clearChapterMotion();
    }
  });
}

function setReaderLead(i, body) {
  if (i < 1 || i > 3) return;
  const p = body.querySelector('p');
  const sentences = p.textContent.match(/[^.]+\.(?:\s+|$)/g);
  if (!sentences || sentences.length < 2) return;
  if (i === 1) {
    p.textContent = sentences[0].trim();
    p.after(element('p', 'decision', sentences.slice(1).join('').trim()));
    return;
  }
  const lead = element('p', 'decision', sentences[0].trim());
  p.before(lead);
  p.textContent = sentences.slice(1).join('').trim();
  if (i === 2) {
    const keys = element('kbd', '', 'Ctrl+Shift');
    const phrase = p.textContent.split('Ctrl+Shift');
    if (phrase.length === 2) p.replaceChildren(phrase[0], keys, phrase[1]);
  }
}
function safeReturn(row) {
  const box = row.getBoundingClientRect();
  if (box.top < ledge() || box.bottom > innerHeight)
    row.scrollIntoView({ block: 'center', behavior: 'instant' });
}
grid.removeAttribute('aria-hidden');
grid.tabIndex = 0;
grid.setAttribute('role', 'slider');
grid.setAttribute('aria-orientation', 'horizontal');
grid.setAttribute('aria-valuemin', '1');
clock();
setInterval(clock, 30000);
themeUI();
renderCalendar();
startSummit();

initChapters();
locationPage(true);
signIndex();
holdSpace();
