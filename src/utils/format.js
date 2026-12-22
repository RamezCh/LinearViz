// Whole numbers without decimals, others with up to `digits` decimals.
export const fmt = (n, digits = 1) => {
  if (!Number.isFinite(n)) return '—';
  const str = Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(digits);
  return str.replace(/^-/, '−');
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
