// Whole numbers without decimals, others with up to `digits` decimals.
export const fmt = (n, digits = 1) => {
  if (!Number.isFinite(n)) return '—';
  const str = String(Number(n.toFixed(digits))); // no trailing zeros
  return str.replace(/^-(?!0$)/, '−');
};

// Matrix helpers for 2x2 matrices written as [[a, b], [c, d]].
export const mul2 = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
export const apply2 = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
export const det2 = (M) => M[0][0] * M[1][1] - M[0][1] * M[1][0];
export const lerp2 = (A, B, t) => A.map((row, i) => row.map((v, j) => v + (B[i][j] - v) * t));
export const I2 = [[1, 0], [0, 1]];
export const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
export const nearVec = (u, v, tol = 1e-6) => near(u[0], v[0], tol) && near(u[1], v[1], tol);
export const nearMat = (A, B, tol = 1e-6) => A.every((r, i) => r.every((x, j) => near(x, B[i][j], tol)));
export const cross2 = (u, v) => u[0] * v[1] - u[1] * v[0];
export const dot2 = (u, v) => u[0] * v[0] + u[1] * v[1];

// A number as it should appear inside a product or sum: negatives in brackets.
export const par = (n, digits = 1) => (n < 0 ? `(${fmt(n, digits)})` : fmt(n, digits));
// "= 5" when the shown value is exact, "≈ 2.24" when it is rounded.
export const eq = (n) => (Math.abs(n * 100 - Math.round(n * 100)) < 1e-6 ? `= ${fmt(n, 2)}` : `≈ ${fmt(n, 2)}`);

/*
 * In-between matrix for animations, from A (t = 0) to B (t = 1).
 * When getting from A to B is a pure turn, it turns rigidly: blending the
 * numbers directly would visibly shrink the shape half-way through a rotation.
 */
export function tween2(A, B, t) {
  const d = det2(A);
  if (Math.abs(d) > 1e-9) {
    const inv = [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
    const D = mul2(B, inv);
    if (near(D[0][0], D[1][1]) && near(D[0][1], -D[1][0]) && near(det2(D), 1)) {
      const a = Math.atan2(D[1][0], D[0][0]) * t;
      return mul2([[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]], A);
    }
  }
  return lerp2(A, B, t);
}
