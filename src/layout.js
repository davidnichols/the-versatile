// Every visible tile of a floor for a W x H view at `size` px per unit side, centred on (0, 0).
import { quiltColors } from './quilt.js';

/** Position hash used to pick a tile's starting fabric. */
function hash(i, j, k) {
  let h = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k + 1, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 16), 0x27d4eb2f);
  return (h ^ (h >>> 15)) >>> 0;
}

/**
 * Returns { list, maxD }. Each item: p (the pentagon in the repeat), k (its index in the repeat),
 * pts (screen corners, y down), cx/cy (centroid), d (distance from centre), h (hash), i/j (lattice copy),
 * q (quilt fabric) and nb (touching neighbours).
 */
export function layout(f, W, H, size) {
  const list = [];
  let maxD = 1;
  const [a, b] = f.basis;
  let ox = 0, oy = 0, n = 0;
  f.pents.forEach((p) => p.pts.forEach((q) => { ox += q[0]; oy += q[1]; n++; }));
  ox /= n; oy /= n;
  const hw = W / 2 / size + 2, hh = H / 2 / size + 2, det = a[0] * b[1] - a[1] * b[0];
  let R = 0;
  f.pents.forEach((p) => p.pts.forEach((q) => { R = Math.max(R, Math.hypot(q[0] - ox, q[1] - oy)); }));
  let mm = 0, nn = 0;
  [[hw + R, hh + R], [hw + R, -hh - R]].forEach(([x, y]) => {
    mm = Math.max(mm, Math.abs((x * b[1] - y * b[0]) / det));
    nn = Math.max(nn, Math.abs((a[0] * y - a[1] * x) / det));
  });
  mm = Math.ceil(mm); nn = Math.ceil(nn);
  for (let i = -mm; i <= mm; i++) for (let j = -nn; j <= nn; j++) {
    const tx = i * a[0] + j * b[0] - ox, ty = i * a[1] + j * b[1] - oy;
    f.pents.forEach((p, k) => {
      let cx = 0, cy = 0;
      const pts = p.pts.map((q) => {
        const x = (q[0] + tx) * size, y = -(q[1] + ty) * size;
        cx += x / 5; cy += y / 5;
        return [x, y];
      });
      if (Math.abs(cx) > W / 2 + size * 1.2 || Math.abs(cy) > H / 2 + size * 1.2) return;
      const d = Math.hypot(cx, cy);
      if (d > maxD) maxD = d;
      list.push({ p, k, pts, cx, cy, d, h: hash(i, j, k), i, j });
    });
  }
  quiltColors(list, size);
  return { list, maxD };
}
