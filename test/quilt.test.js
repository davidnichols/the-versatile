import { describe, it, expect } from 'vitest';
import { floors } from '../src/floors.js';
import { layout } from '../src/layout.js';
import { QUILT, LAB, SIM, SIM_DISTANCE, QUILT_L } from '../src/quilt.js';

/**
 * Touching pairs, found independently of quiltColors: two tiles touch if they share a corner
 * or a corner of one lies on an edge of the other.
 */
function touching(list, size) {
  // Cells of 2.5 sides: wider than any touching pair's centroid distance (at most 1.973 sides).
  const eps = size * 1e-3, cell = 2.5 * size, B = new Map(), pairs = [];
  const onSeg = (p, u, v) => {
    const dx = v[0] - u[0], dy = v[1] - u[1];
    const t = Math.max(0, Math.min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - u[0] - t * dx, p[1] - u[1] - t * dy) < eps;
  };
  const meets = (A, C) => A.some((p) => C.some((u, j) => onSeg(p, u, C[(j + 1) % C.length])));
  list.forEach((it, n) => {
    const k = Math.floor(it.cx / cell) + ',' + Math.floor(it.cy / cell);
    (B.get(k) || B.set(k, []).get(k)).push(n);
  });
  list.forEach((it, n) => {
    const gx = Math.floor(it.cx / cell), gy = Math.floor(it.cy / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++)
      for (const m of B.get(gx + a + ',' + (gy + b)) || []) if (m > n && (meets(it.pts, list[m].pts) || meets(list[m].pts, it.pts))) pairs.push([n, m]);
  });
  return pairs;
}

describe('quilt palette', () => {
  it('has 33 fabrics, each with a stitch shade', () => {
    expect(QUILT).toHaveLength(33);
    expect(QUILT_L).toHaveLength(33);
  });
  it('treats fabrics under CIELAB distance 26 as too similar to touch', () => {
    expect(SIM_DISTANCE).toBe(26);
    for (let a = 0; a < 33; a++) {
      expect(SIM[a][a]).toBe(true);
      for (let b = 0; b < 33; b++) {
        expect(SIM[a][b]).toBe(Math.hypot(LAB[a][0] - LAB[b][0], LAB[a][1] - LAB[b][1], LAB[a][2] - LAB[b][2]) < 26);
      }
    }
  });
});

// Views to check: desktop and phone canvases at the smallest and largest tile sizes, and a poster swatch.
const VIEWS = [
  { W: 1080, H: 620, size: 12 },
  { W: 1080, H: 620, size: 64 },
  { W: 390, H: 360, size: 12 },
  { W: 390, H: 360, size: 34 },
  { W: 1080, H: 620, size: 46 },
  { W: 140, H: 140, size: 140 / 9 },
];

describe('no matching or near-matching fabrics touch, along an edge or at a corner', () => {
  floors.forEach((f, n) => {
    it(`${n + 1}. ${f.name}`, () => {
      for (const v of VIEWS) {
        const { list } = layout(f, v.W, v.H, v.size);
        const pairs = touching(list, v.size);
        expect(pairs.length).toBeGreaterThan(list.length); // sanity: the neighbour search found the floor's contacts
        const clashes = pairs.filter(([a, b]) => SIM[list[a].q][list[b].q]);
        expect(clashes, `${v.W}x${v.H} at ${v.size.toFixed(1)} px`).toEqual([]);
      }
    });
  });
});
