// Singular value decomposition helpers.

// Closed-form SVD of a 2x2 matrix as angles and stretches:
// A = R(phi) · diag(sx, sy) · R(theta), with sx >= |sy|.
// sy is negative when A flips the plane. sigma = [sx, |sy|].
export function svd2(A) {
  const [[a, b], [c, d]] = A;
  const E = (a + d) / 2, F = (a - d) / 2, G = (c + b) / 2, H = (c - b) / 2;
  const Q = Math.hypot(E, H), R = Math.hypot(F, G);
  const sx = Q + R, sy = Q - R;
  const a1 = Math.atan2(G, F), a2 = Math.atan2(H, E);
  const theta = (a2 - a1) / 2, phi = (a2 + a1) / 2;
  return { theta, phi, sx, sy, sigma: [sx, Math.abs(sy)] };
}

export const rot = (t) => [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]];

// One-sided Jacobi SVD for a small dense matrix (array of rows).
// Returns singular values (descending) and, for each, the column u·sigma and row v.
export function jacobiSVD(rows) {
  const m = rows.length, n = rows[0].length;
  const U = rows.map(r => Float64Array.from(r));
  const V = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n); r[i] = 1; return r; });
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        let alpha = 0, beta = 0, gamma = 0;
        for (let i = 0; i < m; i++) { const up = U[i][p], uq = U[i][q]; alpha += up * up; beta += uq * uq; gamma += up * uq; }
        if (Math.abs(gamma) <= 1e-12 * Math.sqrt(alpha * beta) || gamma === 0) continue;
        off = Math.max(off, Math.abs(gamma) / Math.sqrt(alpha * beta));
        const zeta = (beta - alpha) / (2 * gamma);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
        for (let i = 0; i < m; i++) { const up = U[i][p], uq = U[i][q]; U[i][p] = cs * up - sn * uq; U[i][q] = sn * up + cs * uq; }
        for (let i = 0; i < n; i++) { const vp = V[i][p], vq = V[i][q]; V[i][p] = cs * vp - sn * vq; V[i][q] = sn * vp + cs * vq; }
      }
    }
    if (off < 1e-10) break;
  }
  const comps = [];
  for (let j = 0; j < n; j++) {
    let s = 0; for (let i = 0; i < m; i++) s += U[i][j] * U[i][j];
    comps.push({ sigma: Math.sqrt(s), col: U.map(r => r[j]), row: V.map(r => r[j]) });
  }
  comps.sort((x, y) => y.sigma - x.sigma);
  return comps;
}

// Rebuild a matrix from the first k components of jacobiSVD.
export function rebuild(comps, k, m, n) {
  const out = Array.from({ length: m }, () => new Float64Array(n));
  for (let c = 0; c < k && c < comps.length; c++) {
    const { col, row } = comps[c];
    for (let i = 0; i < m; i++) { const ci = col[i]; if (ci === 0) continue; const o = out[i]; for (let j = 0; j < n; j++) o[j] += ci * row[j]; }
  }
  return out;
}
