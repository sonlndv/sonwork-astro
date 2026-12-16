import { createLake } from './horizon-lake.js';
import { validateCalendar } from './contribution-calendar.mjs';
import fallback from '../data/horizon-calendar.json';
import shelf from '../data/reading-shelf.json';
let calendar = fallback;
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
const study = new Image();
study.fetchPriority = 'low';
function themeUI() {
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  if (!navigator.connection?.saveData) study.src = `/horizon/study-${document.documentElement.dataset.theme}.webp`;
  q('#theme').innerHTML = icon(light ? 'moon' : 'sun');
  describe(q('#theme'), light ? 'Switch to dark mode' : 'Switch to light mode');
}
let days = calendar.days;
const grid = q('.days');
let chosen = days.length - 1,
  active = false;
let offset = new Date(calendar.from).getUTCDay();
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
  trackPrint(i);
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
  q('.months').innerHTML = days
    .map((d, i) => {
      if (i !== 0 && !d.date.endsWith('-01')) return '';
      const month = new Date(d.date).toLocaleDateString('en-US', {
        month: 'short',
        timeZone: 'UTC',
      });
      return (
        '<span style="grid-column:' +
        (i > days.length - 21 ? '-3 / -1' : 1 + Math.ceil((i + offset) / 7) + ' / span 2') +
        '">' +
        month +
        '</span>'
      );
    })
    .join('');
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
  return Math.min(
    days.length - 1,
    Math.max(
      0,
      Math.floor(((e.clientX - r.left) * 53) / r.width) * 7 +
        Math.floor(((e.clientY - r.top) * 7) / r.height) -
        offset,
    ),
  );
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
  active = true;
  choose(indexAt(e));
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
  const back = element('button', 'back', post ? 'Back to writing' : 'Back to my CV');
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
      duration: back ? 670 : 630,
      delay,
      easing: 'cubic-bezier(.22,.69,.23,1)',
    },
  );
}
function signIndex() {
  if (current !== null || !projectMotion?.matches) return;
  const path = q('.wordmark path');
  path.setAttribute('pathLength', '1');
  playInk(
    path,
    [
      { strokeDasharray: '1', strokeDashoffset: '.98' },
      { strokeDasharray: '1', strokeDashoffset: '0' },
    ],
    { duration: 760, easing: 'cubic-bezier(.35,0,.22,1)' },
  );
  if (!('IntersectionObserver' in window)) return;
  const rows = all('.project');
  const entry = new IntersectionObserver(
    (entries) => {
      let n = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || current !== null) continue;
        entry.unobserve(target);
        const delay = n++ * 65;
        traceRow(target, false, delay);
        playInk(
          target.querySelector('.project-title>svg'),
          [
            { opacity: 0.2, translate: '-7px 0' },
            { opacity: 1, translate: '0px 0' },
          ],
          { duration: 420, delay, easing: 'cubic-bezier(.22,.8,.24,1)' },
        );
      }
    },
    { threshold: 0.35 },
  );
  rows.forEach((row) => entry.observe(row));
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
      delay: opening ? 48 : 0,
      duration: opening ? 310 : 225,
      fill: 'backwards',
      easing: 'cubic-bezier(.2,.8,.2,1)',
    },
  );
  if (opening && y > 36) {
    storyInk = all('.read .meta,.read .story').map((node) =>
      node.animate({ opacity: [0, 1] }, { delay: 205, duration: 135, fill: 'backwards', easing: 'ease-out' }),
    );
  }
}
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
  trackPrint(null);
  if (prev === null) {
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
    destination(location.hash.slice(1));
    const row = returnRow || q(`[data-page="${prev}"]`);
    returnRow = null;
    selectSection(Number(row?.dataset.page) >= 4 ? 'library' : 'built', false);
    row?.focus({ preventScroll: true });
    if (originY === null && row) row.scrollIntoView({ block: 'center' });
    else window.scrollTo(0, originY);
    restorePlot();
    if (row) safeReturn(row);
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
    if (!sections.includes(part)) scrollTo(0, 0);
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
  } else if (sections.includes(part) && part !== activePart) goChapter(part);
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
q('#theme').onclick = () => {
  light = !light;
  themeUI();
  try {
    localStorage.setItem('theme', light ? 'light' : 'dark');
  } catch {}
};
q('#top').onclick = () => {
  stopJump();
  window.scrollTo(0, 0);
  q('#theme').focus({ preventScroll: true });
};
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
let shelfView = 'index';
let lastAuthor = 'writing';

function destination(key) {
  const writing = shelfViews.includes(key);
  document.body.classList.toggle('shelf-page', writing);
  document.body.classList.toggle('library-preview', key === 'library');
  if (writing) {
    shelfView = key;
    if (key !== 'index') lastAuthor = key;
    writingTab.href = '#' + key;
  }
  filter = !writing || key === 'index' ? 'all' : key === 'reading' ? 'read' : 'writing';
  for (const link of all('.destinations a')) {
    if ((link === writingTab) === writing) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const backdrop = writing ? q('.reading-hero') : q('.stage');
  if (q('.controls').parentNode !== backdrop) backdrop.append(q('.controls'));
  q('.shelf-tools').hidden = !writing;
  document.title = writing ? 'Writing & reading · Sơn' : 'Sơn · @sonldv';
  document.body.classList.toggle('list-index', filter === 'all');
  q('.index-toggle span').textContent = filter === 'all' ? 'Separate lists' : 'All titles';
  for (const button of all('[data-filter]')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
  q('#notes').hidden = filter === 'read';
  q('#my-entries').hidden = !writing || filter === 'writing';
}

for (const link of all('[data-dest]')) {
  link.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const key = link.dataset.dest === 'writing' ? shelfView : 'cv';
    stopJump();
    if (location.hash !== '#' + key) history.pushState(null, '', '#' + key);
    destination(key);
    scrollTo(0, 0);
    if (!link.closest('.destinations')) writingTab.focus({ preventScroll: true });
    if (key !== 'cv') chime(3);
  };
}
q('.destinations').onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  const next =
    e.key === 'End' || (e.key !== 'Home' && e.target !== writingTab) ? writingTab : q('[data-dest=about]');
  next.focus();
  next.click();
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
    chime(key === 'reading' ? 2 : 3);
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
q('.shelf-empty').hidden = Boolean(q('.source'));
for (const title of all('.post-title')) {
  if (!title.querySelector('svg')) title.insertAdjacentHTML('beforeend', icon('forward'));
  const text = title.firstChild;
  const words = text.textContent.trim().split(' ');
  const tail = element('span', 'end-word', words.pop());
  text.textContent = words.join(' ') + ' ';
  tail.append(title.querySelector('svg'));
  title.append(tail);
}

const soundButton = q('#sound');
soundButton.hidden = !window.AudioContext;
let soundEngine = null,
  soundOn = false,
  lastNote = -1e4;
function audioUI() {
  soundButton.setAttribute('aria-pressed', String(soundOn));
  soundButton.title = soundOn ? 'Mute chapter chimes' : 'Play a short chime at each scene';
  soundButton.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="${soundOn ? 'M16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14' : 'm16 9 5 6m0-6-5 6'}"/></svg>`;
}
function chime(scene) {
  if (
    !soundOn ||
    !soundEngine ||
    document.hidden ||
    q('#rest').hasAttribute('data-off') ||
    performance.now() - lastNote < 1100
  )
    return;
  lastNote = performance.now();
  const root = [392, 493.88, 587.33, 659.25][scene];
  for (const [ratio, delay, gain] of [
    [1, 0, 0.047],
    [1.5, 0.095, 0.027],
    [2.01, 0.01, 0.008],
  ]) {
    const osc = soundEngine.createOscillator(),
      level = soundEngine.createGain(),
      start = soundEngine.currentTime + delay;
    osc.frequency.value = root * ratio;
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(gain, start + 0.024);
    level.gain.exponentialRampToValueAtTime(0.0001, start + 0.94);
    osc.connect(level).connect(soundEngine.destination);
    osc.start(start);
    osc.stop(start + 1);
  }
}
soundButton.onclick = async () => {
  if (soundOn) {
    soundOn = false;
    audioUI();
    const engine = soundEngine;
    soundEngine = null;
    await engine.close();
    return;
  }
  try {
    soundEngine ??= new AudioContext();
    await soundEngine.resume();
    soundOn = true;
    lastNote = -1e4;
    chime(0);
  } catch {
    soundOn = false;
    soundButton.hidden = true;
  }
  audioUI();
};
audioUI();

{
  const timeline = q('.timeline'),
    still = matchMedia('(prefers-reduced-motion: reduce)');
  const nodeCenter = parseFloat(getComputedStyle(timeline).getPropertyValue('--node-center'));
  let frame = 0;
  function drawTimeline() {
    frame = 0;
    if (!timeline.getClientRects().length) return;
    const readingY = innerHeight * 0.5;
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
  if (window === window.top && location.hash !== '#cv') history.pushState(null, '', '#cv');
  route(null);
  destination('cv');
  scrollTo(0, 0);
  stopJump();
  selectSection('built', false);
  q('.wordmark').focus({ preventScroll: true });
};
let returnRow = null,
  indexFrame = 0;
const summitMotion = matchMedia('(prefers-reduced-motion: no-preference)');
function finishReader(i) {
  const series = i < 4 ? [3, 0, 1, 2] : notes.map((_, n) => n + 4),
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
  if (i >= 4 || i === 0) end.append(panel.querySelector('.back').cloneNode(true));
  end.append(nextLink);
  panel.append(end);
  q('.reader-meter').hidden = i < 4;
}
function minutes(text) {
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).length / 220)) + ' min read';
}
const lake = createLake(q('.crossing'), summitMotion);
function startScenery() {
  const pause = q('#rest');
  const visible = new Set();
  let frame = 0,
    last = 0,
    time = 0;
  function paint(now) {
    frame = requestAnimationFrame(paint);
    if (now - last < 32) return;
    if (last) time += Math.min(now - last, 100) / 1000;
    last = now;
    for (const scene of visible) {
      const period = scene.classList.contains('study') ? 24 : 17;
      const position = ((time / period + 0.52) % 1) * 680 - 200;
      scene.style.setProperty('--train', position + 'px');
      scene.style.setProperty('--glow', 0.6 + Math.sin(time) * 0.26);
      scene.style.setProperty('--ripple', Math.sin(1.4 * time) * 6 + 'px');
      scene.style.setProperty('--drift', (-time * 7) % 33);
    }
  }
  function sync() {
    const moving = summitMotion.matches && !pause.hasAttribute('data-off') && !document.hidden;
    if (!moving || !visible.size) {
      cancelAnimationFrame(frame);
      frame = last = 0;
    } else if (!frame) frame = requestAnimationFrame(paint);
  }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
    }
    sync();
  });
  for (const scene of all('.vignette')) observer.observe(scene);
  new MutationObserver(sync).observe(pause, { attributes: true, attributeFilter: ['data-off'] });
  document.addEventListener('visibilitychange', sync);
  summitMotion.addEventListener('change', sync);
}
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
function moveLine(key) {
  const spot = q('.waypoint'),
    a = q('[data-go="' + key + '"]');
  if (!spot || !a?.offsetParent) return;
  spot.style.setProperty('--line-width', a.offsetWidth + 'px');
  spot.style.setProperty('--tab-x', a.offsetLeft + 'px');
  spot.style.bottom = a.offsetParent.offsetHeight - a.offsetHeight - a.offsetTop - 1 + 'px';
}

const stops = sections.map((k) => q('[data-chapter="' + k + '"]'));
function indicate(key) {
  if (focusedChapter === key) return;
  focusedChapter = key;
  for (const a of all('.index-links a')) {
    if (a.dataset.go === key) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
  moveLine(key);
}
function updateChapter(y, limit) {
  if (current !== null) {
    indicate(current >= 4 ? 'library' : 'built');
    return;
  }
  if (document.body.classList.contains('shelf-page')) return;
  const target = innerHeight * 0.36;
  let idx = 0;
  for (let i = 1; i < stops.length; i++) {
    const top = stops[i].getBoundingClientRect().top;
    if (top <= target) idx = i;
  }
  if (y >= limit - 2 && limit > 2) idx = 2;
  const key = journey?.key || sections[idx];
  if (activePart !== key) {
    selectSection(key, true);
  } else indicate(key);
}
function selectSection(key, animate) {
  const prev = activePart,
    idx = sections.indexOf(key);
  activePart = key;
  indicate(key);
  if (prev === key && animate) return;
  if (animate) chime(idx + 1);
  lake.jump(idx, animate);
  clearChapterMotion();
  if (!animate) return;
  const heading = stops[idx].querySelector('h2');
  floatInk(
    heading,
    [
      { color: 'var(--accent)', translate: '0 5px' },
      { color: 'var(--title)', translate: '0 0' },
    ],
    {
      duration: 680,
      delay: journey ? Math.max(0, journey.ms - 310) : 0,
      easing: 'cubic-bezier(.22,.64,.28,1)',
    },
  );
}
function stopJump() {
  if (journey) cancelAnimationFrame(journey.id);
  journey = null;
}
function chapterY(key) {
  const start = scrollY + stops[sections.indexOf(key)].getBoundingClientRect().top;
  return Math.max(
    0,
    Math.min(document.documentElement.scrollHeight - innerHeight, start - (innerWidth > 810 ? 25 : 15)),
  );
}
function finishJump() {
  if (!journey) return;
  const { key } = journey;
  stopJump();
  scrollTo({ top: chapterY(key), behavior: 'instant' });
  positionIndex();
}
function goChapter(key, animated = true) {
  stopJump();
  if (window === top && location.hash !== '#' + key) history.replaceState(null, '', '#' + key);
  const head = stops[sections.indexOf(key)].querySelector('h2');
  head.tabIndex = -1;
  if (!document.activeElement.closest('.index-links')) head.focus({ preventScroll: true });
  const from = scrollY,
    delta = chapterY(key) - from,
    start = performance.now(),
    ms = Math.min(920, 365 + Math.abs(delta) * 0.265);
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
    const ease = 1 - (1 - f) ** 3 * (1 + 2 * f);
    scrollTo({
      top: from + (chapterY(key) - from) * ease,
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
  lake.init();
  q('.index-links').onkeydown = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const i = sections.indexOf(e.target.dataset.go);
    const step = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3;
    const dest = q('[data-go="' + sections[step] + '"]');
    dest.focus({ preventScroll: true });
    dest.click();
  };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown'])
    window.addEventListener(
      type,
      () => {
        if (journey) {
          stopJump();
          positionIndex();
        }
      },
      { passive: true },
    );
  const align = () => moveLine(focusedChapter || 'built');
  const setWidth = () =>
    document.documentElement.style.setProperty('--scene-width', document.documentElement.clientWidth + 'px');
  setWidth();
  new ResizeObserver(setWidth).observe(document.documentElement);
  const watch = new ResizeObserver(() => {
    if (!indexFrame) indexFrame = requestAnimationFrame(positionIndex);
  });
  for (const group of all('#cv>.group,.crossing')) watch.observe(group);
  new ResizeObserver(align).observe(q('.index-links'));
  document.fonts.ready.then(align);
  positionIndex();
  align();

  q('.waypoint').classList.add('ready');
}
function positionIndex() {
  indexFrame = 0;
  const y = scrollY,
    limit = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const ratio = Math.min(1, Math.max(0, y / limit));
  updateChapter(y, limit);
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
  for (const a of all('[data-go]'))
    a.onclick = (e) => {
      e.preventDefault();
      jumpSection(a.dataset.go);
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
    pts = weeks.map((w, i) => [6 + i * 12, 106 - 98 * Math.sqrt(w.n / Math.max(high, 1))]);
    const stroke = 'M' + pts.map((p) => p.join(' ')).join(' L');
    graph.innerHTML =
      '<defs><pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.3" fill="currentColor"/></pattern></defs>' +
      [8, 40, 73, 106].map((y) => '<path class="gridline" d="M0 ' + y + 'H636"/>').join('') +
      '<path class="area" d="' +
      stroke +
      ' V108 H6Z" fill="url(#grain)" opacity=".66"/><path class="trace" d="' +
      stroke +
      '"/><path class="cursor"/><circle class="pin" r="4" stroke="var(--bg)" stroke-width="1.5" fill="var(--title)"/>';
    pin = q('.pin');
    guide = q('.cursor');
    at =
      selected < 0
        ? weeks.findIndex((w) => w.n === high)
        : Math.min(weeks.length - 1, Math.floor((selected + offset) / 7));
    if (weekly) mark(at, false);
  }
  refreshRidge();
  function frameOfWeek(i) {
    const [previewX, previewY] = pts[i];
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
    trackPrint((w.start + w.end - 1) / 2);
    return desc;
  }
  function mark(i, pick = true) {
    if (pick) weekPicked = true;
    at = Math.min(weeks.length - 1, Math.max(i, 0));
    const desc = frameOfWeek(at);
    plot.setAttribute('aria-valuenow', at + 1);
    plot.setAttribute('aria-valuetext', desc);
    q('#earlier').disabled = at === 0;
    q('#later').disabled = at === weeks.length - 1;
  }
  function hitWeek(e) {
    const b = plot.getBoundingClientRect();
    return Math.min(
      weeks.length - 1,
      Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * weeks.length)),
    );
  }
  let scrub = null;
  plot.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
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
      if (e.buttons) mark(hitWeek(e));
      else frameOfWeek(hitWeek(e));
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
    fitMonths();
  };
  plot.onkeydown = (e) => {
    const step = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowUp: 1,
      ArrowDown: -1,
      Home: -53,
      End: 53,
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
    else trackPrint(null);
  });
  function switchPlot(ridge, animate = true) {
    if (ridge === weekly) return;
    reset();
    const src = weekly ? plot : grid,
      box = src.getBoundingClientRect();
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
    if (!animate || !summitMotion.matches || !box.width) return;
    const dst = ridge ? plot : grid;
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
      const f = Math.min(1, Math.max(0, (t - start) / 560));
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.fillStyle = color;
      for (let j = 0; j < days.length; j++) {
        const c = Math.floor((j + offset) / 7),
          r = (j + offset) % 7,
          [a, b] = pts[c],
          k = ease(Math.min(1, Math.max(0, (f - (ridge ? c : 52 - c) * 0.005) / 0.71))),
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
      duration: 265,
      delay: 260,
      fill: 'backwards',
      easing: 'ease-out',
    });
    if (anim) fx.push(anim);
  }
  buttons.forEach((b) => (b.onclick = () => switchPlot(b.dataset.mode === 'ridge')));
  q('.plot-mode').hidden = false;
  if (summitMotion.matches) switchPlot(true, false);
  async function refresh() {
    if (document.hidden) return;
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
      validateCalendar(next);
      if (
        next.days.length !== 365 ||
        next.through < calendar.through ||
        Date.parse(next.retrievedAt) < Date.parse(calendar.retrievedAt)
      )
        return;
      const date = days[weekly && weekPicked ? weeks[at].start : chosen].date;
      reset();
      calendar = next;
      days = next.days;
      offset = new Date(next.from).getUTCDay();
      chosen =
        active || (weekly && weekPicked)
          ? Math.max(
              0,
              days.findIndex((day) => day.date === date),
            )
          : days.length - 1;
      renderCalendar();
      refreshRidge();
      fitMonths();
      if (weekly) {
        describe(q('#earlier'), 'Previous week');
        describe(q('#later'), 'Next week');
      }
    } catch {
      return;
    }
  }
  refresh();
  setInterval(refresh, 15 * 60 * 1000);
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
  if (box.top < 0 || box.bottom > innerHeight) row.scrollIntoView({ block: 'center', behavior: 'instant' });
}
function trackPrint(i) {
  if (summitMotion.matches) lake.track(i === null ? 0 : i / (days.length - 1) - 0.5);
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
startScenery();
initChapters();
locationPage(true);
signIndex();
holdSpace();
function fitMonths() {
  const months = q('.months');
  if (!months.offsetWidth) return;
  const labels = [...months.children];
  const rects = labels.map((node) => node.getBoundingClientRect());
  const minClear = 6;
  const fits = (step) => {
    let edge = -Infinity;
    for (let i = 0; i < labels.length; i++) {
      if (i % step && i !== labels.length - 1) continue;
      if (rects[i].left < edge + minClear) return false;
      edge = rects[i].left + labels[i].scrollWidth;
    }
    return true;
  };
  const step =
    (months.offsetWidth < 460 ? [2, 3, 4, 6, 12] : [1, 2, 3, 4, 6, 12]).find(fits) || labels.length;
  labels.forEach(
    (item, i) =>
      (item.style.visibility = !i || !(i % step) || i === labels.length - 1 ? 'visible' : 'hidden'),
  );
}
const monthWatch = new ResizeObserver(fitMonths);
monthWatch.observe(q('.months'));
all('.months span').forEach((el) => monthWatch.observe(el));
document.fonts.ready.then(fitMonths);
