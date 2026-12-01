// Downloads: the current floor or the whole poster, as PNG or SVG.
import { layout } from './layout.js';
import { paintFloor, paintSwatch, floorSVG, swatchSVG } from './render.js';

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const toBlob = (canvas) => new Promise((res) => canvas.toBlob(res, 'image/png'));
const svgBlob = (s) => new Blob([s], { type: 'image/svg+xml' });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rgb = (c) => 'rgb(' + c + ')';

/** The finished main view (no animation) at `scale` times its CSS size. */
export function floorPNG(list, W, H, opts, scale = 2) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * scale); c.height = Math.round(H * scale);
  const x = c.getContext('2d');
  x.setTransform(scale, 0, 0, scale, 0, 0);
  x.fillStyle = rgb(opts.col.bg); x.fillRect(0, 0, W, H);
  x.translate(W / 2, H / 2);
  paintFloor(x, list, { ...opts, el: Infinity, maxD: 1 });
  return toBlob(c);
}

export function floorSVGFile(list, W, H, opts, title) {
  W = Math.round(W); H = Math.round(H);
  return svgBlob(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<title>${esc(title)}</title><rect width="100%" height="100%" fill="${rgb(opts.col.bg)}"/>` +
    `<g transform="translate(${W / 2} ${H / 2})">${floorSVG(list, opts)}</g></svg>`);
}

// Poster sheet geometry, in CSS pixels.
const COLS = 8, SW = 240, GAP = 24, LABEL = 26, MARGIN = 56, HEAD = 120;
function sheet(n) {
  const rows = Math.ceil(n / COLS);
  return {
    w: MARGIN * 2 + COLS * SW + (COLS - 1) * GAP,
    h: MARGIN + HEAD + rows * (SW + LABEL) + (rows - 1) * GAP + MARGIN,
    at: (k) => [MARGIN + (k % COLS) * (SW + GAP), MARGIN + HEAD + Math.floor(k / COLS) * (SW + LABEL + GAP)],
  };
}
const label = (f, n) => n + 1 + (n < 3 ? ' · ' + f.name : '');
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
const DISPLAY = '"Bricolage Grotesque Variable", "Avenir Next", system-ui, sans-serif';

/** All floors on one sheet, with a title and a label under each swatch. */
export function posterPNG(floors, mode, col, scale = 2) {
  const S = sheet(floors.length), c = document.createElement('canvas');
  c.width = S.w * scale; c.height = S.h * scale;
  const x = c.getContext('2d');
  x.setTransform(scale, 0, 0, scale, 0, 0);
  x.fillStyle = rgb(col.bg); x.fillRect(0, 0, S.w, S.h);
  x.fillStyle = rgb(col.ink);
  x.font = `800 64px ${DISPLAY}`; x.textBaseline = 'alphabetic';
  x.fillText('The Versatile', MARGIN, MARGIN + 56);
  x.font = `400 16px ${MONO}`;
  x.fillText(`${floors.length} FLOORS OF ONE PENTAGON · MARJORIE RICE · TH-PENTAGON`, MARGIN, MARGIN + 92);
  const s = SW / 9;
  floors.forEach((f, n) => {
    const [ox, oy] = S.at(n), L = layout(f, SW, SW, s).list;
    x.save();
    x.beginPath(); x.rect(ox, oy, SW, SW); x.clip();
    x.translate(ox + SW / 2, oy + SW / 2);
    paintSwatch(x, L, s, mode, col);
    x.restore();
    x.fillStyle = rgb(col.ink); x.globalAlpha = 0.7; x.font = `400 13px ${MONO}`;
    x.fillText(label(f, n), ox, oy + SW + 18);
    x.globalAlpha = 1;
  });
  return toBlob(c);
}

export function posterSVGFile(floors, mode, col) {
  const S = sheet(floors.length), s = SW / 9, ink = rgb(col.ink);
  const parts = floors.map((f, n) => {
    const [ox, oy] = S.at(n), L = layout(f, SW, SW, s).list;
    return `<clipPath id="c${n}"><rect x="${ox}" y="${oy}" width="${SW}" height="${SW}"/></clipPath>` +
      `<g clip-path="url(#c${n})"><g transform="translate(${ox + SW / 2} ${oy + SW / 2})">${swatchSVG(L, s, mode, col)}</g></g>` +
      `<text x="${ox}" y="${oy + SW + 18}" font-family='${MONO}' font-size="13" fill="${ink}" fill-opacity=".7">${esc(label(f, n))}</text>`;
  });
  return svgBlob(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${S.w}" height="${S.h}" viewBox="0 0 ${S.w} ${S.h}">` +
    `<title>The Versatile: ${floors.length} floors of one pentagon</title>` +
    `<rect width="100%" height="100%" fill="${rgb(col.bg)}"/>` +
    `<text x="${MARGIN}" y="${MARGIN + 56}" font-family='${DISPLAY}' font-weight="800" font-size="64" fill="${ink}">The Versatile</text>` +
    `<text x="${MARGIN}" y="${MARGIN + 92}" font-family='${MONO}' font-size="16" fill="${ink}">${floors.length} FLOORS OF ONE PENTAGON · MARJORIE RICE · TH-PENTAGON</text>` +
    parts.join('') + '</svg>');
}
