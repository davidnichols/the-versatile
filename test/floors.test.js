import { describe, it, expect } from 'vitest';
import { inPoly, area } from '../src/geometry.js';
import { floors, DATA, floorFromHash } from '../src/floors.js';

describe('the floor list', () => {
  it('has 64 floors: 63 from the search plus the Parallel bond', () => {
    expect(DATA).toHaveLength(63);
    expect(floors).toHaveLength(64);
  });

  it('counts searched floors by repeat size: 3 of 6 tiles, 6 of 12, 15 of 18, 39 of 24', () => {
    const by = {};
    DATA.forEach((t) => { const n = t.p.length * 3; by[n] = (by[n] || 0) + 1; });
    expect(by).toEqual({ 6: 3, 12: 6, 18: 15, 24: 39 });
  });

  it('keeps the artifact order, names and notes', () => {
    expect(floors.slice(0, 4).map((f) => f.name)).toEqual(['Rosette', 'Rice 1995', 'Parallel bond', 'Floor 4']);
    expect(floors[63].name).toBe('Floor 64');
    expect(floors[0].meta).toBe('1 of 64 · 6 tiles per repeat · one hand');
    expect(floors[1].meta).toBe('2 of 64 · 18 tiles per repeat · one hand');
    expect(floors[2].meta).toBe('3 of 64 · 2 tiles per repeat · one hand');
    expect(floors[0].note).toMatch(/^Six tiles turn around every 60° corner/);
    expect(floors[1].note).toMatch(/Rebuilt from the published description/);
    expect(floors[2].note).toMatch(/^Two tiles make a six-sided brick/);
    // The Rice 1995 reconstruction: windmills only, 18 pentagons to a repeat.
    expect(floors[1].w).toBe(6);
    expect(floors[1].s).toBe(0);
    expect(floors[3].note).toBe('Each repeat holds 2 ships. Found by exhaustive search.');
    expect(floors.map((f) => f.note)).toMatchSnapshot();
    expect(floors.map((f) => f.meta)).toMatchSnapshot();
  });

  it('gives every floor a unique address that resolves back to it', () => {
    const slugs = floors.map((f) => f.slug);
    expect(new Set(slugs).size).toBe(64);
    slugs.forEach((s, n) => expect(floorFromHash('#' + s)).toBe(n));
    expect(floorFromHash('#floor-1')).toBe(0);
    expect(floorFromHash('#floor-64')).toBe(63);
    expect(floorFromHash('#floor-65')).toBe(-1);
    expect(floorFromHash('#poster')).toBe(-1);
    expect(floorFromHash('')).toBe(-1);
  });
});

// Deterministic random numbers so failures reproduce.
function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

describe('every floor covers the plane with no gaps or overlaps', () => {
  floors.forEach((f, n) => {
    it(`${n + 1}. ${f.name}`, () => {
      const [a, b] = f.basis, det = Math.abs(a[0] * b[1] - a[1] * b[0]);
      // Density: the tiles of one repeat have exactly the area of the repeat cell.
      const tileArea = f.pents.reduce((s, p) => s + Math.abs(area(p.pts)), 0);
      expect(tileArea).toBeCloseTo(det, 9);

      // Coverage: random points land in exactly one tile, counting every lattice copy.
      const rand = rng(1000 + n);
      const R = 6;
      for (let s = 0; s < 400; s++) {
        const p = [(rand() - 0.5) * 2 * R, (rand() - 0.5) * 2 * R];
        let hits = 0;
        // Enough lattice copies to reach every tile of the repeat, even for long thin repeats.
        for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) {
          const tx = i * a[0] + j * b[0], ty = i * a[1] + j * b[1], q = [p[0] - tx, p[1] - ty];
          if (Math.abs(q[0]) > 40 || Math.abs(q[1]) > 40) continue;
          for (const pe of f.pents) if (inPoly(q, pe.pts)) hits++;
        }
        expect(hits, `point ${p} in floor ${n + 1}`).toBe(1);
      }
    });
  });
});
