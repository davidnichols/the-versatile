import { describe, it, expect } from 'vitest';
import { S3, P, CANON, VARS, inPoly, area } from '../src/geometry.js';

const TRI = S3 / 4; // area of a unit equilateral triangle
const angle = (q, i) => {
  const a = q[(i + 4) % 5], b = q[i], c = q[(i + 1) % 5];
  const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
  return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
};

describe('the TH-pentagon', () => {
  it('has angles 90, 120, 60, 150, 120 at A to E', () => {
    [90, 120, 60, 150, 120].forEach((deg, i) => expect(angle(CANON, i)).toBeCloseTo(deg, 9));
  });
  it('has sides 1, 1, 1, 1/√3, 1/√3', () => {
    const sides = CANON.map((p, i) => Math.hypot(CANON[(i + 1) % 5][0] - p[0], CANON[(i + 1) % 5][1] - p[1]));
    [1, 1, 1, 1 / S3, 1 / S3].forEach((s, i) => expect(sides[i]).toBeCloseTo(s, 12));
  });
  it('has area 7/3 of a unit equilateral triangle', () => {
    expect(area(CANON)).toBeCloseTo((7 / 3) * TRI, 12);
  });
});

describe('the 16 trio variants', () => {
  it('there are 16: two triangle orientations times eight lean patterns', () => {
    expect(VARS).toHaveLength(16);
  });

  VARS.forEach((v, n) => {
    it(`variant ${n} covers exactly 7 grid triangles, each once`, () => {
      // Sample three interior points of every grid triangle near the piece (not the centre, where
      // corner E sits). Each point is inside at most one pentagon, and a triangle is either wholly
      // covered or not at all.
      let covered = 0;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let t = 0; t < 2; t++) {
        const tri = t == 0 ? [P(i, j), P(i + 1, j), P(i, j + 1)] : [P(i + 1, j + 1), P(i, j + 1), P(i + 1, j)];
        const counts = [[0.6, 0.25, 0.15], [0.15, 0.6, 0.25], [0.25, 0.15, 0.6]].map((w) => {
          const c = [0, 1].map((d) => w[0] * tri[0][d] + w[1] * tri[1][d] + w[2] * tri[2][d]);
          return v.ps.filter((q) => inPoly(c, q)).length;
        });
        counts.forEach((h) => expect(h).toBeLessThanOrEqual(1));
        expect(new Set(counts).size, `triangle ${i},${j},${t} partly covered`).toBe(1);
        if (counts[0]) covered++;
      }
      expect(covered).toBe(7);
      const total = v.ps.reduce((s, q) => s + Math.abs(area(q)), 0);
      expect(total).toBeCloseTo(7 * TRI, 12);
    });
  });

  it('every pentagon in a variant is a congruent copy of the tile', () => {
    const sig = (q) => q.map((p, i) => Math.hypot(q[(i + 1) % 5][0] - p[0], q[(i + 1) % 5][1] - p[1]).toFixed(9)).join();
    for (const v of VARS) for (const q of v.ps) {
      // Same side lengths in the same cyclic order, read either way round.
      const s = sig(q), r = sig([...q].reverse());
      const want = sig(CANON).split(','), rot = (arr) => arr.map((_, i) => [...arr.slice(i), ...arr.slice(0, i)].join());
      expect(rot(want).includes(s) || rot(want).includes(r)).toBe(true);
    }
  });

  it('windmills have all three tiles leaning the same way; ships have one flipped', () => {
    for (const v of VARS) {
      const bits = [0, 1, 2].map((k) => (v.m >> k) & 1).reduce((a, b) => a + b, 0);
      expect(bits == 0 || bits == 3).toBe(v.m == 0 || v.m == 7);
    }
  });
});
