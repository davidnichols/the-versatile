// Pentagon geometry: the TH-pentagon, how one is placed, and the 16 trio variants.
// Ported unchanged from the original single-file artifact.

export const S3 = Math.sqrt(3);

/** Grid point (i, j) of the triangular grid, in plane coordinates. */
export const P = (i, j) => [i + j / 2, (j * S3) / 2];

/** Pentagon corners A to E with unit side. Angles 90°, 120°, 60°, 150°, 120°. */
export const CANON = [[0, 0], [1, 0], [1.5, S3 / 2], [0.5, S3 / 2], [0, 1 / S3]];

/**
 * Place the canonical pentagon so that A lands on `a` and D on `d`.
 * With `refl` it is first mirrored across AD, so it leans the other way.
 */
export function pent(a, d, refl) {
  const dx = d[0] - a[0], dy = d[1] - a[1], c = 0.5, s = S3 / 2;
  return CANON.map(([x, y]) => {
    if (refl) {
      const t = x * c + y * s;
      const px = 2 * t * c - x, py = 2 * t * s - y;
      x = px; y = py;
    }
    const rx = x * c + y * s, ry = -x * s + y * c;
    return [a[0] + rx * dx - ry * dy, a[1] + rx * dy + ry * dx];
  });
}

/**
 * The 16 trio variants: triangle orientation o (0 up, 1 down) times lean pattern m (3 bits).
 * Each holds three pentagons with A and D on a side of the triangle and E at its centre.
 * m = 0 or 7 is a windmill; anything else is a ship.
 */
export const VARS = [];
for (let o = 0; o < 2; o++) {
  for (let m = 0; m < 8; m++) {
    const V = o == 0 ? [P(0, 0), P(1, 0), P(0, 1)] : [P(1, 1), P(0, 1), P(1, 0)];
    const ps = [];
    for (let k = 0; k < 3; k++) {
      const a = V[k], b = V[(k + 1) % 3], r = (m >> k) & 1;
      ps.push(r ? pent(b, a, true) : pent(a, b, false));
    }
    VARS.push({ o, m, ps });
  }
}

/** Direction class 0 to 5 of a pentagon, from the direction of its AD side. */
export const cls = (q) =>
  ((Math.round(Math.atan2(q[3][1] - q[0][1], q[3][0] - q[0][0]) / (Math.PI / 3)) % 6) + 6) % 6;

/** Lagrange-Gauss reduction of a 2D lattice basis to two short vectors. */
export function reduce(a, b) {
  const l = (v) => v[0] * v[0] + v[1] * v[1];
  for (;;) {
    if (l(b) < l(a)) [a, b] = [b, a];
    const m = Math.round((a[0] * b[0] + a[1] * b[1]) / l(a));
    if (!m) return [a, b];
    b = [b[0] - m * a[0], b[1] - m * a[1]];
  }
}

/** Even-odd point-in-polygon test. */
export function inPoly(p, q) {
  let c = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    if ((q[i][1] > p[1]) != (q[j][1] > p[1]) &&
        p[0] < ((q[j][0] - q[i][0]) * (p[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c;
  }
  return c;
}

/** Signed area of a polygon (positive when counter-clockwise). */
export function area(q) {
  let s = 0;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) s += q[j][0] * q[i][1] - q[i][0] * q[j][1];
  return s / 2;
}
