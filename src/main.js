// Page wiring: the floor canvas, controls, poster, routing, keyboard, downloads and theme.
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './style.css';

import { VARS } from './geometry.js';
import { floors, floorFromHash } from './floors.js';
import { layout } from './layout.js';
import { readColors, paintFloor, paintSwatch, MODE_NAMES } from './render.js';
import { download, floorPNG, floorSVGFile, posterPNG, posterSVGFile } from './exports.js';
import { lazyInstagram, lazyYouTube } from './sections.js';
import templateDrawing from './assets/template-drawing.svg?raw';

const $ = (id) => document.getElementById(id);
const cv = $('stage'), ctx = cv.getContext('2d');
let cur = 0, mode = 3, size = +$('zoom').value, sel = -1, list = [], W = 0, H = 0, t0 = 0, raf = 0, maxD = 1, col = {}, view = '';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('count').textContent = $('count2').textContent = floors.length;

// ---- Main floor view ----------------------------------------------------------------------------

function build() { const r = layout(floors[cur], W, H, size); list = r.list; maxD = r.maxD; }

function draw(now) {
  const el = reduced ? 1e9 : now - t0;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  ctx.fillStyle = 'rgb(' + col.bg + ')'; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  const busy = paintFloor(ctx, list, { mode, col, size, el, maxD, sel, outline: $('outline').checked });
  raf = busy ? requestAnimationFrame(draw) : 0;
}
function redraw(anim) { cancelAnimationFrame(raf); t0 = anim ? performance.now() : -1e9; raf = requestAnimationFrame(draw); }
function resize() {
  const r = cv.getBoundingClientRect();
  W = r.width; H = r.height;
  cv.width = Math.round(W * devicePixelRatio); cv.height = Math.round(H * devicePixelRatio);
  build(); redraw(false);
}

/** Switch floor. `push` records a history entry (used when arriving from the poster). */
function show(n, { anim = true, route = true, push = false } = {}) {
  cur = (n + floors.length) % floors.length; sel = -1;
  const f = floors[cur];
  $('name').textContent = f.name; $('meta').textContent = f.meta; $('note').textContent = f.note;
  $('outline').parentNode.lastChild.textContent = f.t1 ? ' Outline the bricks' : ' Outline the trios';
  document.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.f == cur));
  document.title = (cur == 0 ? '' : f.name + ' · ') + 'The Versatile';
  announce('');
  if (route) setHash(f.slug, push);
  build(); redraw(anim);
}

$('prev').onclick = () => show(cur - 1);
$('next').onclick = () => show(cur + 1);
$('rand').onclick = () => { let n; do n = Math.floor(Math.random() * floors.length); while (n == cur); show(n); };
document.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => show(+b.dataset.f)));
document.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
  mode = +b.dataset.c;
  document.querySelectorAll('[data-c]').forEach((x) => x.setAttribute('aria-pressed', x == b));
  redraw(false); drawPoster();
}));
$('outline').onchange = () => redraw(false);
$('zoom').oninput = (e) => { size = +e.target.value; build(); redraw(false); };

// ---- Tap (or keyboard) to highlight the copies of one tile --------------------------------------

function hitTest(x, y) {
  for (const it of list) {
    let c = false;
    const q = it.pts;
    for (let i = 0, j = 4; i < 5; j = i++)
      if ((q[i][1] > y) != (q[j][1] > y) && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c;
    if (c) return it.k;
  }
  return -1;
}
function select(k) {
  sel = k; redraw(false);
  const n = floors[cur].tiles;
  announce(k < 0 ? 'Highlight cleared.' : `Highlighting tile ${k + 1} of ${n} in the repeat, and every copy of it.`);
}
cv.onclick = (e) => {
  const r = cv.getBoundingClientRect(), hit = hitTest(e.clientX - r.left - W / 2, e.clientY - r.top - H / 2);
  select(hit == sel ? -1 : hit);
};
cv.addEventListener('keydown', (e) => {
  const n = floors[cur].tiles;
  if (e.key == 'Enter' || e.key == ' ') {
    e.preventDefault();
    select(sel >= 0 ? -1 : Math.max(0, hitTest(0, 0)));
  } else if (e.key == 'ArrowUp' || e.key == 'ArrowDown') {
    e.preventDefault();
    const start = sel >= 0 ? sel : Math.max(0, hitTest(0, 0));
    select(sel < 0 ? start : (start + (e.key == 'ArrowDown' ? 1 : n - 1)) % n);
  } else if (e.key == 'Escape' && sel >= 0) {
    select(-1);
  }
});
let liveTimer = 0;
function announce(msg) { clearTimeout(liveTimer); liveTimer = setTimeout(() => ($('live').textContent = msg), 50); }

// Left and right arrows change floor anywhere in the single view, except inside form controls.
addEventListener('keydown', (e) => {
  if (view == 'poster' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const t = e.target;
  if (t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
  if (e.key == 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
  else if (e.key == 'ArrowRight') { e.preventDefault(); show(cur + 1); }
});

// ---- Poster -------------------------------------------------------------------------------------

const grid = $('grid');
floors.forEach((f, n) => {
  const b = document.createElement('a');
  b.className = 'sw'; b.id = 'sw' + n; b.href = '#' + f.slug;
  b.setAttribute('aria-label', 'Open ' + f.name);
  b.innerHTML = '<canvas></canvas><span>' + (n + 1) + (n < 3 ? ' · ' + f.name : '') + '</span>';
  b.onclick = (e) => { e.preventDefault(); setView('', false); show(n, { push: true }); scrollTo(0, 0); };
  grid.appendChild(b);
});
function drawPoster() {
  if (view != 'poster') return;
  const dpr = devicePixelRatio;
  floors.forEach((f, n) => {
    const c = grid.children[n].firstChild, w = c.clientWidth;
    if (!w) return;
    c.width = c.height = Math.round(w * dpr);
    const x = c.getContext('2d'), s = w / 9, L = layout(f, w, w, s).list;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = 'rgb(' + col.bg + ')'; x.fillRect(0, 0, w, w);
    x.translate(w / 2, w / 2);
    paintSwatch(x, L, s, mode, col);
  });
}
function setView(v, route = true) {
  view = v;
  document.querySelectorAll('.solo').forEach((e) => (e.hidden = v == 'poster'));
  $('poster').hidden = v != 'poster';
  $('v0').setAttribute('aria-pressed', v == '');
  $('v1').setAttribute('aria-pressed', v == 'poster');
  if (route) setHash(v == 'poster' ? 'poster' : floors[cur].slug, true);
  if (v == 'poster') document.title = 'Poster of all ' + floors.length + ' · The Versatile';
  else document.title = (cur == 0 ? '' : floors[cur].name + ' · ') + 'The Versatile';
  drawPoster();
}
$('v0').onclick = () => setView('');
$('v1').onclick = () => setView('poster');
new ResizeObserver(drawPoster).observe(grid);

// ---- Routing: #poster, #rosette, #rice-1995, #parallel-bond, #floor-4 … #floor-64 ---------------

function setHash(h, push) {
  const want = '#' + h;
  if (location.hash == want || (!location.hash && h == floors[0].slug && !push)) return;
  history[push ? 'pushState' : 'replaceState'](null, '', want);
}
// Page sections are ordinary anchors: following one scrolls there and changes nothing else.
const SECTIONS = ['#explore', '#story', '#make', '#about'];
function route() {
  const h = location.hash;
  if (SECTIONS.includes(h)) return;
  if (h == '#poster') { if (view != 'poster') setView('poster', false); return; }
  const n = floorFromHash(h);
  if (view == 'poster') setView('', false);
  if (n >= 0 && n != cur) show(n, { route: false });
  else if (!h && cur != 0) show(0, { route: false });
}
addEventListener('popstate', route);
addEventListener('hashchange', route);

// ---- Downloads and print ------------------------------------------------------------------------

const opts = () => ({ mode, col, size, sel, outline: $('outline').checked });
const base = () => 'the-versatile-' + floors[cur].slug + '-' + MODE_NAMES[mode];
$('dl-floor-png').onclick = async () => download(await floorPNG(list, W, H, opts()), base() + '.png');
$('dl-floor-svg').onclick = () => download(floorSVGFile(list, W, H, opts(), 'The Versatile: ' + floors[cur].name), base() + '.svg');
$('dl-poster-png').onclick = async () => {
  await document.fonts.ready;
  download(await posterPNG(floors, mode, col), 'the-versatile-poster-' + MODE_NAMES[mode] + '.png');
};
$('dl-poster-svg').onclick = () => download(posterSVGFile(floors, mode, col), 'the-versatile-poster-' + MODE_NAMES[mode] + '.svg');
$('print').onclick = () => { if (view != 'poster') setView('poster'); requestAnimationFrame(() => print()); };

// ---- Anatomy diagrams ---------------------------------------------------------------------------

function unit(id, v) {
  const ps = VARS[v].ps, all = ps.flat(), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = 84 / Math.max(x1 - x0, y1 - y0);
  $(id).innerHTML = ps.map((q, k) =>
    '<polygon points="' + q.map(([x, y]) => (50 + (x - (x0 + x1) / 2) * s).toFixed(1) + ',' + (50 - (y - (y0 + y1) / 2) * s).toFixed(1)).join(' ') +
    '" fill="var(--t' + [0, 3, 4][k] + ')" stroke="var(--panel)" stroke-width="2" stroke-linejoin="round"/>').join('');
}
unit('u0', 0); unit('u1', 1);
$('template-drawing').innerHTML = templateDrawing;
{
  const svg = $('template-drawing').querySelector('svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Drawing of the pentagon quilt template: 6.42 inch sides on the sewing line, a quarter-inch seam allowance, and slots and 0.11 inch holes for marking the sewing line.');
}
lazyInstagram($('story'));
lazyYouTube($('full-talk'));

// ---- Theme: auto (follows the system), light or dark --------------------------------------------

const THEMES = ['auto', 'light', 'dark'];
let theme = THEMES.includes(localStorage.getItem('theme')) ? localStorage.getItem('theme') : 'auto';
function applyTheme() {
  if (theme == 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', theme);
  $('theme').textContent = 'Theme: ' + theme[0].toUpperCase() + theme.slice(1);
}
$('theme').onclick = () => {
  theme = THEMES[(THEMES.indexOf(theme) + 1) % 3];
  theme == 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', theme);
  applyTheme();
};
const retheme = () => { col = readColors(); redraw(false); drawPoster(); };
// Print on paper colours: switch to the light theme for the print, then put the viewer's back.
addEventListener('beforeprint', () => {
  document.documentElement.setAttribute('data-theme', 'light');
  retheme(); cancelAnimationFrame(raf); draw(performance.now()); // paint synchronously, before the page is captured
});
addEventListener('afterprint', applyTheme);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// ---- Start --------------------------------------------------------------------------------------

applyTheme();
col = readColors();
if (innerWidth < 520) { size = 34; $('zoom').value = 34; }
{
  const r = cv.getBoundingClientRect();
  W = r.width; H = r.height;
  cv.width = Math.round(W * devicePixelRatio); cv.height = Math.round(H * devicePixelRatio);
}
const start = floorFromHash(location.hash);
show(start >= 0 ? start : 0, { route: false });
new ResizeObserver(() => {
  const q = cv.getBoundingClientRect();
  if (q.width < 1) return;
  if (Math.abs(q.width - W) > 1 || Math.abs(q.height - H) > 1) resize();
}).observe(cv);
setView(location.hash == '#poster' ? 'poster' : '', false);
