// Drawing a laid-out floor: tile colours for each mode, canvas painting and SVG export.
import { QUILT, QUILT_L, mix } from './quilt.js';

export const MODES = { DIRECTION: 0, TRIO: 1, HAND: 2, QUILT: 3 };
export const MODE_NAMES = ['direction', 'trio', 'hand', 'quilt'];

/** Read theme colours from CSS custom properties. */
export function readColors(el = document.documentElement) {
  const cs = getComputedStyle(el);
  const g = (n) => {
    const h = cs.getPropertyValue(n).trim().replace('#', '');
    return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
  };
  return { bg: g('--bg'), ink: g('--ink'), t: [0, 1, 2, 3, 4, 5].map((i) => g('--t' + i)) };
}

/** A tile's colour in the given mode. `q` is its quilt fabric. */
export function fill(p, q, mode, col) {
  const t = col.t;
  if (mode == 3) return QUILT[q % QUILT.length];
  if (mode == 0) return mix(t[p.c], col.bg, p.refl ? 0.38 : 0);
  if (mode == 1) return mix(t[p.g % 6], col.bg, p.sh * 0.2);
  return mix(p.refl ? t[3] : t[0], col.bg, (p.c % 3) * 0.16);
}

const rgb = (c) => 'rgb(' + c + ')';

/**
 * Paint the main floor view. `ctx` must already be translated so (0, 0) is the view centre.
 * `el` is milliseconds since the grow-in started (Infinity for a finished frame).
 * Returns true while tiles are still growing.
 */
export function paintFloor(ctx, list, { mode, col, size, el, maxD, sel, outline }) {
  ctx.lineJoin = 'round';
  const bg = rgb(col.bg), ink = rgb(col.ink), lw = Math.max(1, size * 0.05);
  let busy = false;
  for (const it of list) {
    let s = (el - (it.d / maxD) * 650) / 420;
    if (s <= 0) { busy = true; continue; }
    if (s < 1) { busy = true; s = 1 - Math.pow(1 - s, 3); } else s = 1;
    ctx.beginPath();
    it.pts.forEach(([x, y], i) => {
      x = it.cx + (x - it.cx) * s; y = it.cy + (y - it.cy) * s;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.globalAlpha = sel >= 0 && it.k != sel ? 0.28 : 1;
    const fc = fill(it.p, it.q, mode, col);
    ctx.fillStyle = fc;
    ctx.fill();
    if (mode == 3) {
      // Quilt: stroke in the tile's own colour only to hide hairline gaps, then the stitch lines.
      ctx.strokeStyle = fc; ctx.lineWidth = 1; ctx.stroke();
      if (size >= 18) {
        const q = it.pts, X = (n) => it.cx + (q[n][0] - it.cx) * s, Y = (n) => it.cy + (q[n][1] - it.cy) * s;
        ctx.lineCap = 'butt';
        ctx.strokeStyle = QUILT_L[it.q];
        const lw2 = Math.max(0.8, size * 0.022);
        ctx.lineWidth = lw2;
        ctx.setLineDash([lw2 * 1.6, lw2 * 2.2]);
        ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(3), Y(3)); ctx.lineTo(X(1), Y(1)); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 1; ctx.strokeStyle = bg; ctx.lineWidth = lw; ctx.stroke();
    }
  }
  if (!busy) {
    if (outline) {
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, size * 0.09); ctx.lineCap = 'round'; ctx.beginPath();
      for (const it of list) it.p.path.forEach((v, i) => { const q = it.pts[v]; i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
      ctx.stroke();
    }
    if (sel >= 0) {
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, size * 0.1);
      for (const it of list) if (it.k == sel) {
        ctx.beginPath(); it.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
      }
    }
  }
  return busy;
}

/** Paint one poster swatch: no stitch lines, no outlines. `ctx` translated to the swatch centre. */
export function paintSwatch(ctx, list, s, mode, col) {
  const bg = rgb(col.bg);
  ctx.lineJoin = 'round'; ctx.strokeStyle = bg; ctx.lineWidth = Math.max(0.6, s * 0.05);
  for (const it of list) {
    ctx.beginPath(); it.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
    const fc = fill(it.p, it.q, mode, col);
    ctx.fillStyle = fc; ctx.strokeStyle = mode == 3 ? fc : bg; ctx.fill(); ctx.stroke();
  }
}

const f2 = (v) => +v.toFixed(2);
const pts = (q) => q.map(([x, y]) => f2(x) + ',' + f2(y)).join(' ');

/** SVG markup (a <g>, no wrapper) for the finished main view, matching paintFloor. */
export function floorSVG(list, { mode, col, size, sel, outline }) {
  const bg = rgb(col.bg), ink = rgb(col.ink), lw = f2(Math.max(1, size * 0.05)), out = [];
  for (const it of list) {
    const fc = fill(it.p, it.q, mode, col), op = sel >= 0 && it.k != sel ? ' opacity=".28"' : '';
    if (mode == 3) {
      out.push(`<polygon points="${pts(it.pts)}" fill="${fc}" stroke="${fc}" stroke-width="1"${op}/>`);
      if (size >= 18) {
        const lw2 = Math.max(0.8, size * 0.022), q = it.pts;
        out.push(`<polyline points="${pts([q[0], q[3], q[1]])}" fill="none" stroke="${QUILT_L[it.q]}" stroke-width="${f2(lw2)}" stroke-dasharray="${f2(lw2 * 1.6)} ${f2(lw2 * 2.2)}"${op}/>`);
      }
    } else {
      out.push(`<polygon points="${pts(it.pts)}" fill="${fc}"${op}/><polygon points="${pts(it.pts)}" fill="none" stroke="${bg}" stroke-width="${lw}"/>`);
    }
  }
  if (outline) {
    const d = list.map((it) => 'M' + it.p.path.map((v) => f2(it.pts[v][0]) + ',' + f2(it.pts[v][1])).join('L')).join('');
    out.push(`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${f2(Math.max(1.5, size * 0.09))}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  if (sel >= 0) for (const it of list) if (it.k == sel)
    out.push(`<polygon points="${pts(it.pts)}" fill="none" stroke="${ink}" stroke-width="${f2(Math.max(2, size * 0.1))}" stroke-linejoin="round"/>`);
  return `<g stroke-linejoin="round">${out.join('')}</g>`;
}

/** SVG markup for one poster swatch, matching paintSwatch. */
export function swatchSVG(list, s, mode, col) {
  const bg = rgb(col.bg), lw = f2(Math.max(0.6, s * 0.05));
  return `<g stroke-linejoin="round" stroke-width="${lw}">` +
    list.map((it) => { const fc = fill(it.p, it.q, mode, col); return `<polygon points="${pts(it.pts)}" fill="${fc}" stroke="${mode == 3 ? fc : bg}"/>`; }).join('') +
    '</g>';
}
