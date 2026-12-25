// SPDX-License-Identifier: MIT
// How thick is a solid behind every one of its triangles? A ray goes inward until it comes out.
export function wallThickness(v, t) {
  const n = t.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], walls = new Float32Array(n), normals = new Float32Array(n * 3), areas = new Float32Array(n);
  for (let i = 0; i < v.length; i++) { const k = i % 3; if (v[i] < lo[k]) lo[k] = v[i]; if (v[i] > hi[k]) hi[k] = v[i]; }
  const span = lo.map((l, k) => Math.max(1e-3, hi[k] - l)), cell = Math.max(Math.cbrt((span[0] * span[1] * span[2]) / Math.max(64, n * 1.5)), Math.max(...span) / 110), dim = span.map((s) => Math.floor(s / cell) + 1), slot = (p, k) => Math.max(0, Math.min(dim[k] - 1, Math.floor((p - lo[k]) / cell)));
  const range = (i) => { const r = []; for (let k = 0; k < 3; k++) { const a = v[t[i * 3] * 3 + k], b = v[t[i * 3 + 1] * 3 + k], c = v[t[i * 3 + 2] * 3 + k]; r.push(slot(Math.min(a, b, c) - 1e-4, k), slot(Math.max(a, b, c) + 1e-4, k)); } return r; };
  const start = new Uint32Array(dim[0] * dim[1] * dim[2] + 1), each = (i, f) => { const r = range(i); for (let z = r[4]; z <= r[5]; z++) for (let y = r[2]; y <= r[3]; y++) for (let x = r[0]; x <= r[1]; x++) f((z * dim[1] + y) * dim[0] + x); };
  for (let i = 0; i < n; i++) each(i, (c) => start[c + 1]++);
  for (let c = 1; c < start.length; c++) start[c] += start[c - 1];
  const fill = start.slice(), list = new Uint32Array(start.at(-1));
  for (let i = 0; i < n; i++) each(i, (c) => { list[fill[c]++] = i; });
  for (let i = 0; i < n; i++) {
    const a = t[i * 3] * 3, b = t[i * 3 + 1] * 3, c = t[i * 3 + 2] * 3, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z) || 1;
    normals.set([x / l, y / l, z / l], i * 3); areas[i] = l / 2;
  }
  const seen = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const o = [0, 0, 0], d = [-normals[i * 3], -normals[i * 3 + 1], -normals[i * 3 + 2]];
    for (let k = 0; k < 3; k++) o[k] = (v[t[i * 3] * 3 + k] + v[t[i * 3 + 1] * 3 + k] + v[t[i * 3 + 2] * 3 + k]) / 3;
    const at = o.map((p, k) => slot(p, k)), step = d.map(Math.sign), next = d.map((q, k) => (q ? (lo[k] + (at[k] + (q > 0 ? 1 : 0)) * cell - o[k]) / q : Infinity)), jump = d.map((q) => (q ? cell / Math.abs(q) : Infinity));
    let best = Infinity; seen[i] = i + 1;
    while (areas[i] > 1e-9) {
      const c = (at[2] * dim[1] + at[1]) * dim[0] + at[0];
      for (let q = start[c]; q < start[c + 1]; q++) {
        const j = list[q]; if (seen[j] === i + 1) continue; seen[j] = i + 1;
        const face = normals[j * 3] * d[0] + normals[j * 3 + 1] * d[1] + normals[j * 3 + 2] * d[2]; if (face < 0.02) continue;
        const a = t[j * 3] * 3, b = t[j * 3 + 1] * 3, e = t[j * 3 + 2] * 3, r = ((v[a] - o[0]) * normals[j * 3] + (v[a + 1] - o[1]) * normals[j * 3 + 1] + (v[a + 2] - o[2]) * normals[j * 3 + 2]) / face;
        if (r < 1e-4 || r >= best) continue;
        const p = [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r], side = (m, k) => { const x = v[k] - v[m], y = v[k + 1] - v[m + 1], z = v[k + 2] - v[m + 2], u = p[0] - v[m], w = p[1] - v[m + 1], s = p[2] - v[m + 2]; return (y * s - z * w) * normals[j * 3] + (z * u - x * s) * normals[j * 3 + 1] + (x * w - y * u) * normals[j * 3 + 2]; };
        if (side(a, b) >= -1e-5 && side(b, e) >= -1e-5 && side(e, a) >= -1e-5) best = r;
      }
      const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      if (best <= next[k]) break;
      at[k] += step[k]; if (!step[k] || at[k] < 0 || at[k] >= dim[k]) break;
      next[k] += jump[k];
    }
    walls[i] = best;
  }
  return { walls, normals, areas };
}
// Which triangles are too thin, and which hang out over nothing? Up is the axis that grows away from the bed.
export function printMarks({ walls, normals, areas }, v, t, least, up = 2) {
  const n = walls.length, marks = new Uint8Array(n); let floor = Infinity, all = 0, thin = 0, hang = 0; const slim = [];
  for (let i = up; i < v.length; i += 3) floor = Math.min(floor, v[i]);
  for (let i = 0; i < n; i++) {
    all += areas[i];
    if (walls[i] < least) { marks[i] = 1; thin += areas[i]; slim.push(i); continue; }
    const low = Math.min(v[t[i * 3] * 3 + up], v[t[i * 3 + 1] * 3 + up], v[t[i * 3 + 2] * 3 + up]);
    if (normals[i * 3 + up] < -0.72 && low > floor + 0.35) { marks[i] = 2; hang += areas[i]; }
  }
  // The typical thin wall: every sharp edge runs down to nothing, so the least one says little.
  slim.sort((a, b) => walls[a] - walls[b]); let half = thin / 2, typical = 0; for (const i of slim) { typical = walls[i]; half -= areas[i]; if (half <= 0) break; }
  return { marks, thin: all ? thin / all : 0, hang: all ? hang / all : 0, typical };
}
