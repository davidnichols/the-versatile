// Quilt colour mode: 33 fabrics, scattered so that matching or near-matching fabrics never touch.

export function hex(h) {
  h = h.trim().replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
}
export const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';

/** The fabrics, modelled on a real quilt. */
export const QUILT = ('F2CB5E E3A93C C99A1E E08A2E B4571F 7A3317 D8432E A31F2E 721819 C83C66 E893A4 F1C4A8 EFB7A0 EFE6C8 ' +
  'CFE8DC 63C2C0 8FCBDD 3F8FC4 1F5B9A 123A63 1F7A75 8FC79B 6DB85F 2F5A2B 2E2E08 8A8F3A BFC25A B9A3D6 7B3F86 3A1640 8E9BA3 56606B 7E9C8C')
  .split(' ').map((c) => '#' + c);

/** Stitch-line shade per fabric: 13% lighter, or 7% darker on the palest fabrics. */
export const QUILT_L = QUILT.map((c) => {
  const v = hex(c), lum = (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255;
  return lum > 0.78 ? mix(v, [0, 0, 0], 0.07) : mix(v, [255, 255, 255], 0.13);
});

/** CIELAB value of each fabric (sRGB, D65). */
export const LAB = QUILT.map((c) => {
  const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b),
    z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
});

/** Fabrics closer than this in CIELAB count as too similar to touch. */
export const SIM_DISTANCE = 26;
/** SIM[a][b]: fabrics a and b are too similar to touch (including a == b). */
export const SIM = LAB.map((a) => LAB.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < SIM_DISTANCE));

const STEPS = [1, 2, 4, 5, 7, 8, 10, 13, 14, 16, 17, 19, 20, 23, 25, 26, 28, 29, 31, 32];

/** True if some corner of polygon a lies on an edge of polygon b (within eps). */
function near(a, b, eps) {
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    for (let j = 0; j < b.length; j++) {
      const u = b[j], v = b[(j + 1) % b.length], dx = v[0] - u[0], dy = v[1] - u[1];
      let t = ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (Math.hypot(p[0] - u[0] - t * dx, p[1] - u[1] - t * dy) < eps) return true;
    }
  }
  return false;
}

/**
 * Assign a fabric (it.q) to every tile in `list`, and record touching neighbours (it.nb).
 * Tiles are coloured from the centre outward. Each starts from a fabric chosen by its hash,
 * then steps through the palette until no already-coloured neighbour is similar.
 */
export function quiltColors(list, size) {
  // Tiles touching tip to tip at one corner can have centroids up to 1.973 sides apart, so search
  // to 2.05 sides (the artifact used 1.9 and missed some corner contacts). Cells must be at least that wide.
  const REACH = 2.05 * size;
  const N = QUILT.length, cell = REACH, eps = size * 1e-3, B = new Map(), key = (x, y) => x * 8192 + y;
  list.forEach((it, n) => {
    it.nb = []; it.q = -1;
    const k = key(Math.floor(it.cx / cell), Math.floor(it.cy / cell));
    if (!B.has(k)) B.set(k, []);
    B.get(k).push(n);
  });
  list.forEach((it, n) => {
    const gx = Math.floor(it.cx / cell), gy = Math.floor(it.cy / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const L = B.get(key(gx + a, gy + b));
      if (L) for (const m of L) if (m > n) {
        const o = list[m];
        if (Math.hypot(o.cx - it.cx, o.cy - it.cy) < REACH &&(near(it.pts, o.pts, eps) || near(o.pts, it.pts, eps))) {
          it.nb.push(m); o.nb.push(n);
        }
      }
    }
  });
  const ord = list.map((_, n) => n).sort((a, b) => {
    const A = list[a], C = list[b];
    return Math.round((A.d / size) * 1e4) - Math.round((C.d / size) * 1e4) || A.i - C.i || A.j - C.j || A.k - C.k;
  });
  for (const n of ord) {
    const it = list[n], c0 = it.h % N, step = STEPS[(it.h >>> 8) % STEPS.length],
      used = it.nb.map((m) => list[m].q).filter((q) => q >= 0);
    let c = c0, t = 0;
    for (; t < N && used.some((q) => SIM[c][q]); t++) c = (c + step) % N;
    if (t == N) { c = c0; for (t = 0; t < N && used.includes(c); t++) c = (c + step) % N; }
    it.q = c;
  }
}
