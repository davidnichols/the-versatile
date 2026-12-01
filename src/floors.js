// The 64 floors: 63 from the exhaustive search (data.json) plus the Parallel bond, built by hand.
import DATA from './data.json' with { type: 'json' };
import { P, CANON, VARS, cls, reduce } from './geometry.js';

export { DATA };

/** Build a floor (pentagons plus two repeat vectors) from a searched tiling. */
export function fromPieces(t) {
  const pents = [];
  let w = 0, s = 0;
  t.p.forEach(([i, j, v], g) => {
    const o = P(i, j), m = VARS[v].m;
    (m == 0 || m == 7) ? w++ : s++;
    VARS[v].ps.forEach((q, k) => {
      const pts = q.map(([x, y]) => [x + o[0], y + o[1]]);
      // path: corners A, B, C, D, the outer edge of this pentagon within its trio outline
      pents.push({ pts, refl: (m >> k) & 1, g, sh: k, c: cls(pts), path: [0, 1, 2, 3] });
    });
  });
  return { pents, basis: reduce(P(t.l[0], 0), P(t.l[1], t.l[2])), w, s };
}

/** The Parallel bond: two pentagons form a hexagonal brick that tiles by sliding (Type 1). */
export function type1() {
  const [A, B, C, D, E] = CANON;
  const P2 = CANON.map(([x, y]) => [B[0] + C[0] - x, B[1] + C[1] - y]);
  return {
    pents: [
      { pts: CANON, refl: 0, g: 0, sh: 0, c: cls(CANON), path: [2, 3, 4, 0, 1] },
      { pts: P2, refl: 0, g: 0, sh: 1, c: cls(P2), path: [2, 3, 4, 0, 1] },
    ],
    basis: reduce([A[0] - D[0], A[1] - D[1]], [P2[3][0] - E[0], P2[3][1] - E[1]]),
    w: 0, s: 0, t1: true,
  };
}

const ROS = 2, RICE = 23;
/** Display order: Rosette, Rice 1995, Parallel bond (-1), then the remaining data in order. */
export const ORDER = [ROS, RICE, -1];
DATA.forEach((_, i) => { if (i != ROS && i != RICE) ORDER.push(i); });

/** Address slug for each floor, used in the URL hash. */
export const slug = (n) => (n == 0 ? 'rosette' : n == 1 ? 'rice-1995' : n == 2 ? 'parallel-bond' : 'floor-' + (n + 1));

export const floors = ORDER.map((ix, n) => {
  const f = ix < 0 ? type1() : fromPieces(DATA[ix]);
  const tiles = f.pents.length, hands = new Set(f.pents.map((p) => p.refl)).size;
  if (hands == 1) f.pents.forEach((p) => (p.refl = 0));
  f.tiles = tiles;
  f.name = n == 0 ? 'Rosette' : n == 1 ? 'Rice 1995' : n == 2 ? 'Parallel bond' : 'Floor ' + (n + 1);
  f.slug = slug(n);
  f.meta = n + 1 + ' of ' + ORDER.length + ' · ' + tiles + ' tiles per repeat · ' + (hands > 1 ? 'both hands' : 'one hand');
  const u = (x) => x + (x == 1 ? '' : 's');
  f.note =
    n == 0 ? 'Six tiles turn around every 60° corner and three around every E. This is the classic Type 5 pattern, built from two windmills.'
    : n == 1 ? 'Six windmills to a repeat, all turning the same way. Rebuilt from the published description of the pattern Rice found in 1995.'
    : n == 2 ? 'Two tiles make a six-sided brick that tiles by sliding, because sides AB and CD are parallel. Here A, D and E share each meeting point.'
    : 'Each repeat holds ' +
      [f.w && f.w + ' ' + u(f.w).replace(/^\d+/, 'windmill'), f.s && f.s + ' ' + u(f.s).replace(/^\d+/, 'ship')].filter(Boolean).join(' and ') +
      '. Found by exhaustive search.';
  return f;
});

/** Floor index for a URL hash such as "#rice-1995" or "#floor-12", or -1. */
export function floorFromHash(h) {
  h = h.replace(/^#/, '').toLowerCase();
  const i = floors.findIndex((f) => f.slug == h);
  if (i >= 0) return i;
  const m = /^floor-(\d+)$/.exec(h);
  if (m && +m[1] >= 1 && +m[1] <= floors.length) return +m[1] - 1;
  return -1;
}
