// SPDX-License-Identifier: MIT
// Moulding: solids become a field of distances, which can be melted, hollowed, filled or carved,
// and are then given a skin again. The result is always one closed solid.
export const mouldTools = {
  // id: [name, how many shapes, what it does, settings]. A setting: [key, label, smallest, largest, step, start]
  melt: ['Melt together', 2, 'Joins shapes with soft, poured-looking seams.', [['blend', 'Softness · mm', 0.5, 40, 0.5, 10]]],
  carve: ['Soft carve', 2, 'Takes the other shapes out of the first, with a rounded lip.', [['blend', 'Lip softness · mm', 0.5, 20, 0.5, 4]]],
  overlap: ['Soft overlap', 2, 'Keeps only where the shapes meet, with soft edges.', [['blend', 'Softness · mm', 0.5, 20, 0.5, 4]]],
  morph: ['In between', 2, 'A shape part way from the first to the second.', [['mix', 'How far · %', 0, 100, 1, 50]]],
  soften: ['Soften', 1, 'Rounds every corner, inside and out, like a worn pebble.', [['round', 'Roundness · mm', 0.5, 30, 0.5, 5]]],
  grow: ['Thicken or thin', 1, 'Moves the whole surface out or in.', [['offset', 'Amount · mm', -15, 25, 0.5, 4]]],
  shell: ['Hollow shell', 1, 'Empties the inside and leaves an even wall.', [['wall', 'Wall · mm', 0.8, 15, 0.2, 3], ['cut', 'Open from the top · %', 0, 90, 1, 0]]],
  lattice: ['Lattice', 1, 'Fills the shape with a repeating open structure.', [['cell', 'Cell size · mm', 6, 60, 1, 18], ['strut', 'Thickness · mm', 0.8, 12, 0.2, 2.4], ['skin', 'Outer skin · mm', 0, 8, 0.2, 0]]],
  cage: ['Cell cage', 1, 'A hollow skin with holes, like coral or a leaf skeleton.', [['cell', 'Hole size · mm', 6, 60, 1, 20], ['strut', 'Rib width · mm', 1, 14, 0.5, 4], ['wall', 'Wall · mm', 1, 12, 0.2, 3], ['seed', 'Variation', 1, 999, 1, 1]]],
  relief: ['Surface pattern', 1, 'Raises a real pattern out of the surface.', [['cell', 'Pattern size · mm', 2, 60, 1, 10], ['height', 'Height · mm', 0.2, 10, 0.2, 2]]],
  layers: ['Stacked layers', 1, 'Cuts the shape into sheets, like card or contour lines.', [['cell', 'Layer · mm', 1, 25, 0.5, 5], ['gap', 'Gap between · mm', 0, 10, 0.5, 0]]],
  blocks: ['Toy blocks', 1, 'Rebuilds the shape from small cubes.', [['cell', 'Block · mm', 2, 25, 0.5, 6]]],
  facet: ['Cut facets', 1, 'Fewer, larger flat faces, like folded paper.', [['cell', 'Facet size · mm', 0.5, 20, 0.5, 5]]]
};
export const mouldWays = {
  lattice: [['gyroid', 'Gyroid · smooth waves'], ['diamond', 'Diamond · crossed sheets'], ['bubbles', 'Bubbles · open cells'], ['struts', 'Struts · straight bars'], ['foam', 'Foam · uneven cells']],
  relief: [['dimples', 'Dimples'], ['studs', 'Studs'], ['ribs', 'Ribs round it'], ['flutes', 'Flutes up it'], ['weave', 'Basket weave'], ['scales', 'Scales'], ['bark', 'Bark']]
};
export const mouldDetail = [['draft', 'Quick'], ['normal', 'Clear'], ['fine', 'Fine']];
const CELLS = { draft: 64, normal: 104, fine: 156 };
export function normaliseMould(m) {
  const tool = mouldTools[m?.tool] ? m.tool : 'melt', out = { tool, detail: CELLS[m?.detail] ? m.detail : 'normal' };
  for (const [key, , min, max, step, start] of mouldTools[tool][3]) { const v = Number(m?.[key]); out[key] = Number.isFinite(v) && m?.[key] !== null ? Math.min(max, Math.max(min, v)) : start; }
  if (mouldWays[tool]) out.way = mouldWays[tool].some(([k]) => k === m?.way) ? m.way : mouldWays[tool][0][0];
  return out;
}

const hash = (x, y, z, n) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(n, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Distances to the nearest and second nearest of a set of scattered points.
function scatter(x, y, z, seed) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9;
  for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (let w = k - 1; w <= k + 1; w++) {
    const dx = u + 0.15 + 0.7 * hash(u, v, w, seed) - x, dy = v + 0.15 + 0.7 * hash(u, v, w, seed + 7) - y, dz = w + 0.15 + 0.7 * hash(u, v, w, seed + 13) - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return [a, b];
}
// Squared distance from a point to a triangle (Ericson, closest point by region).
function toTriangle(px, py, pz, t, o) {
  const ax = t[o], ay = t[o + 1], az = t[o + 2], abx = t[o + 3] - ax, aby = t[o + 4] - ay, abz = t[o + 5] - az, acx = t[o + 6] - ax, acy = t[o + 7] - ay, acz = t[o + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz, ab = abx * abx + aby * aby + abz * abz, ac = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz, d3 = d1 - ab, d4 = d2 - bc, d5 = d1 - bc, d6 = d2 - ac;
  let v = 0, w = 0;
  if (d1 <= 0 && d2 <= 0) { /* corner a */ } else if (d3 >= 0 && d4 <= d3) v = 1; else if (d6 >= 0 && d5 <= d6) w = 1; else {
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3); else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6); else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w; } else { const s = 1 / (va + vb + vc); v = vb * s; w = vc * s; }
  }
  const x = apx - abx * v - acx * w, y = apy - aby * v - acy * w, z = apz - abz * v - acz * w;
  return x * x + y * y + z * z;
}
// Fills in the distances away from the surface, sweeping the grid from each of its eight corners.
function sweep(d, known, { nx, ny, nz, h }) {
  const row = nx, slab = nx * ny;
  for (let pass = 0; pass < 8; pass++) {
    const fx = pass & 1, fy = pass & 2, fz = pass & 4;
    for (let c = 0; c < nz; c++) { const k = fz ? nz - 1 - c : c; for (let b = 0; b < ny; b++) { const j = fy ? ny - 1 - b : b; for (let a = 0; a < nx; a++) {
      const i = fx ? nx - 1 - a : a, n = i + j * row + k * slab;
      if (known[n]) continue;
      let u = Math.min(i ? d[n - 1] : 1e9, i < nx - 1 ? d[n + 1] : 1e9), v = Math.min(j ? d[n - row] : 1e9, j < ny - 1 ? d[n + row] : 1e9), w = Math.min(k ? d[n - slab] : 1e9, k < nz - 1 ? d[n + slab] : 1e9), t;
      if (u > v) { t = u; u = v; v = t; } if (v > w) { t = v; v = w; w = t; } if (u > v) { t = u; u = v; v = t; }
      let r = u + h;
      if (r > v) { r = (u + v + Math.sqrt(Math.max(0, 2 * h * h - (u - v) * (u - v)))) / 2; if (r > w) { const s = u + v + w; r = (s + Math.sqrt(Math.max(0, s * s - 3 * (u * u + v * v + w * w - h * h)))) / 3; } }
      if (r < d[n]) d[n] = r;
    } } }
  }
}
// Signed distance to a group of closed meshes: below nothing inside, above nothing outside.
export function distanceField(meshes, grid) {
  const { nx, ny, nz, h, at } = grid, slab = nx * ny, d = new Float32Array(slab * nz).fill(1e9), known = new Uint8Array(slab * nz), inside = new Uint8Array(slab * nz), t = new Float64Array(9);
  for (const { vertices: p, triangles: f } of meshes) {
    const cuts = Array.from({ length: ny * nz }, () => null);
    for (let q = 0; q < f.length; q += 3) {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let c = 0; c < 3; c++) for (let e = 0; e < 3; e++) { const v = (p[f[q + c] * 3 + e] - at[e]) / h; t[c * 3 + e] = v; if (v < lo[e]) lo[e] = v; if (v > hi[e]) hi[e] = v; }
      const i0 = Math.max(0, Math.floor(lo[0] - 1.2)), i1 = Math.min(nx - 1, Math.ceil(hi[0] + 1.2)), j0 = Math.max(0, Math.floor(lo[1] - 1.2)), j1 = Math.min(ny - 1, Math.ceil(hi[1] + 1.2)), k0 = Math.max(0, Math.floor(lo[2] - 1.2)), k1 = Math.min(nz - 1, Math.ceil(hi[2] + 1.2));
      // Big triangles are skipped quickly where their plane is far away.
      const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2]; let mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx; const area = mx, l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l; const off = mx * t[0] + my * t[1] + mz * t[2];
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (Math.abs(mx * i + my * j + mz * k - off) > 1.75) continue;
        const s = Math.sqrt(toTriangle(i, j, k, t, 0)) * h, n = i + j * nx + k * slab;
        if (s < d[n]) { d[n] = s; if (s < 1.75 * h) known[n] = 1; }
      }
      // Where rays along x cross this triangle. A tiny nudge keeps rays off shared edges.
      if (Math.abs(area) < 1e-12) continue;
      for (let k = Math.max(0, Math.ceil(lo[2] - 0.00073)); k <= Math.min(nz - 1, hi[2]); k++) for (let j = Math.max(0, Math.ceil(lo[1] - 0.00057)); j <= Math.min(ny - 1, hi[1]); j++) {
        const y = j + 0.00057 - t[1], z = k + 0.00073 - t[2], b = (y * vz - z * vy) / area, c = (uy * z - uz * y) / area;
        if (b >= 0 && c >= 0 && b + c <= 1) (cuts[j + k * ny] ||= []).push([t[0] + b * ux + c * vx, area > 0 ? 1 : -1]);
      }
    }
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const c = cuts[j + k * ny]; if (!c) continue; c.sort((a, b) => a[0] - b[0]); for (let n = 0, turn = 0; n < c.length - 1; n++) { turn += c[n][1]; if (turn) for (let i = Math.max(0, Math.ceil(c[n][0])); i <= Math.min(nx - 1, c[n + 1][0]); i++) inside[i + j * nx + k * slab] = 1; } }
  }
  sweep(d, known, grid);
  for (let n = 0; n < d.length; n++) if (inside[n]) d[n] = -d[n];
  return d;
}
// After moving a surface the stored distances are only right close to it; this measures them again.
function remeasure(f, grid) {
  const { nx, ny, nz, h } = grid, row = nx, slab = nx * ny, d = new Float32Array(f.length).fill(1e9), known = new Uint8Array(f.length);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const n = i + j * row + k * slab, a = f[n]; let sum = 0, near = false;
    for (const s of [1, row, slab]) { let best = 1e9; for (const m of [n - s, n + s]) if (f[m] > 0 !== a > 0) best = Math.min(best, a / (a - f[m])); if (best < 1e9) { near = true; sum += 1 / Math.max(1e-4, best * best); } }
    if (near) { d[n] = h / Math.sqrt(sum); known[n] = 1; }
  }
  sweep(d, known, grid);
  for (let n = 0; n < d.length; n++) if (f[n] <= 0) d[n] = -d[n];
  return d;
}
const reader = (f, { nx, ny, nz, h, at }) => (x, y, z) => {
  const a = Math.min(nx - 1.001, Math.max(0, (x - at[0]) / h)), b = Math.min(ny - 1.001, Math.max(0, (y - at[1]) / h)), c = Math.min(nz - 1.001, Math.max(0, (z - at[2]) / h)), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, n = i + j * nx + k * nx * ny, m = n + nx * ny;
  const p = (q) => (f[q] * (1 - u) + f[q + 1] * u) * (1 - v) + (f[q + nx] * (1 - u) + f[q + nx + 1] * u) * v;
  return p(n) * (1 - w) + p(m) * w;
};
const smin = (a, b, k) => { const e = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - e * e * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
const TAU = Math.PI * 2;
// Each returns roughly the distance to a thin repeating structure, in cells.
const fillers = {
  gyroid: (x, y, z) => { x *= TAU; y *= TAU; z *= TAU; return Math.abs(Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x)) / 8.6; },
  diamond: (x, y, z) => { x *= TAU / 1.4; y *= TAU / 1.4; z *= TAU / 1.4; return Math.abs(Math.cos(x) * Math.cos(y) * Math.cos(z) - Math.sin(x) * Math.sin(y) * Math.sin(z)) / 5.6; },
  bubbles: (x, y, z) => { const q = (v) => Math.abs(v - Math.floor(v) - 0.5); return 0.62 - Math.hypot(q(x), q(y), q(z)); },
  struts: (x, y, z) => { const q = (v) => Math.abs(v - Math.round(v)), a = q(x), b = q(y), c = q(z); return Math.min(Math.hypot(a, b), Math.hypot(b, c), Math.hypot(a, c)); }
};
function patternAt(way, x, y, z, s, nx, ny, nz, turn) {
  // Along the surface: round it (or across it, on flat faces) and up it.
  const flat = Math.abs(ny) > 0.75, u = flat ? x / s : turn / s, v = flat ? z / s : y / s;
  if (way === 'dimples' || way === 'studs') { const r = Math.round(v), a = u + (r & 1 ? 0.5 : 0) - Math.round(u + (r & 1 ? 0.5 : 0)), b = v - r, e = Math.max(0, 1 - Math.hypot(a, b) * 2.5); const dome = Math.sqrt(1 - (1 - e) * (1 - e)); return way === 'studs' ? dome : -dome; }
  if (way === 'ribs') return 0.5 + 0.5 * Math.cos(TAU * v);
  if (way === 'flutes') return 1 - Math.pow(Math.abs(Math.sin(Math.PI * u)), 0.7);
  if (way === 'weave') { const i = Math.floor(u), j = Math.floor(v), a = u - i - 0.5, b = v - j - 0.5; return (i + j) & 1 ? Math.max(0, 1 - 4 * b * b) * (0.55 + 0.45 * Math.cos(Math.PI * a)) : Math.max(0, 1 - 4 * a * a) * (0.55 + 0.45 * Math.cos(Math.PI * b)); }
  if (way === 'scales') { let top = 0; for (let r = Math.floor(v) - 1; r <= Math.floor(v) + 1; r++) { const a = u + (r & 1 ? 0.5 : 0) - Math.round(u + (r & 1 ? 0.5 : 0)), b = v - r; if (b < 0 || b > 1.6) continue; if (Math.hypot(a, Math.min(0, b - 0.62)) < 0.5 + 0.02 && b > 0.02) top = Math.max(top, 1 - b / 1.7); } return top; }
  const [a, b] = scatter(u * 1.3, v * 0.42, 3.7, 5); return Math.min(1, (b - a) * 2.2);
}
export function mouldSolid(mod, sources, input) {
  const { Manifold } = mod, m = normaliseMould(input), made = [], keep = (v) => (made.push(v), v), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], boxes = sources.map((list) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const { vertices: p } of list) for (let i = 0; i < p.length; i += 3) for (let e = 0; e < 3; e++) { a[e] = Math.min(a[e], p[i + e]); b[e] = Math.max(b[e], p[i + e]); } return { a, b, c: a.map((v, e) => (v + b[e]) / 2) }; });
  if (sources.length < mouldTools[m.tool][1]) throw Error('Choose at least ' + (mouldTools[m.tool][1] === 2 ? 'two objects' : 'one object') + '.');
  for (const { a, b } of boxes) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], a[e]); hi[e] = Math.max(hi[e], b[e]); }
  const grown = Math.max(0, m.tool === 'grow' ? m.offset : m.tool === 'soften' ? m.round : m.tool === 'relief' ? m.height : m.tool === 'melt' ? m.blend * 0.3 : 0), size = hi.map((v, e) => v - lo[e] + grown * 2), h = Math.max(0.12, Math.max(...size) / CELLS[m.detail], Math.cbrt((size[0] * size[1] * size[2]) / 2600000)), pad = grown + h * 3.5;
  const grid = { h, at: lo.map((v) => v - pad), ...Object.fromEntries(['nx', 'ny', 'nz'].map((k, e) => [k, Math.ceil((hi[e] - lo[e] + pad * 2) / h) + 1])) };
  const thinnest = m.tool === 'shell' || m.tool === 'cage' ? m.wall : m.tool === 'lattice' ? m.strut : 99;
  if (thinnest < h * 1.15) throw Error('That is thinner than this detail can hold. Use at least ' + Math.ceil(h * 11.5) / 10 + ' mm, or a finer detail.');
  let fields = sources.map((list) => distanceField(list, grid)), read = fields.map((f) => reader(f, grid)), [one, two] = read, f, step = h;
  const every = (join) => (x, y, z) => { let v = read[0](x, y, z); for (let i = 1; i < read.length; i++) v = join(v, read[i](x, y, z)); return v; };
  if (m.tool !== 'morph' && mouldTools[m.tool][1] === 1 && read.length > 1) { const all = fields[0]; for (const g of fields.slice(1)) for (let i = 0; i < all.length; i++) all[i] = Math.min(all[i], g[i]); one = reader(all, grid); fields = [all]; }
  const slope = (x, y, z) => { const a = one(x + h, y, z) - one(x - h, y, z), b = one(x, y + h, z) - one(x, y - h, z), c = one(x, y, z + h) - one(x, y, z - h), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  const middle = lo.map((v, e) => (v + hi[e]) / 2), tall = hi[1] - lo[1];
  try {
    if (m.tool === 'melt') f = every((a, b) => smin(a, b, m.blend * 2));
    else if (m.tool === 'carve') f = every((a, b) => smax(a, -b, m.blend * 2));
    else if (m.tool === 'overlap') f = every((a, b) => smax(a, b, m.blend * 2));
    else if (m.tool === 'morph') { const t = m.mix / 100, [A, B] = [boxes[0].c, boxes[1].c], c = A.map((v, e) => v + (B[e] - v) * t); f = (x, y, z) => one(x - c[0] + A[0], y - c[1] + A[1], z - c[2] + A[2]) * (1 - t) + two(x - c[0] + B[0], y - c[1] + B[1], z - c[2] + B[2]) * t; }
    else if (m.tool === 'soften') {
      let g = fields[0]; const r = m.round, shift = (by) => { g = g.map((v) => v + by); };
      let deep = 0; for (const v of g) deep = Math.min(deep, v); if (-deep <= r * 1.05) throw Error('The shape is too thin for that much roundness. Try ' + Math.max(0.5, Math.floor(-deep * 1.6) / 2) + ' mm or less.');
      shift(r); g = remeasure(g, grid); shift(-2 * r); g = remeasure(g, grid); shift(r); f = reader(g, grid);
    } else if (m.tool === 'grow') f = (x, y, z) => one(x, y, z) - m.offset;
    else if (m.tool === 'shell') { const rim = hi[1] - (tall * m.cut) / 100; f = (x, y, z) => { const d = one(x, y, z), s = Math.max(d, -(d + m.wall)); return m.cut ? Math.max(s, y - rim) : s; }; }
    else if (m.tool === 'lattice') {
      const s = m.cell, half = m.strut / 2, fill = fillers[m.way] ? (x, y, z) => fillers[m.way](x / s, y / s, z / s) * s - (m.way === 'bubbles' ? half * 0.35 : half) : (x, y, z) => { const [a, b] = scatter(x / s, y / s, z / s, 3); return ((b - a) * s) / 2 - half; };
      f = (x, y, z) => { const d = one(x, y, z); if (d > h * 2) return d; const g = smax(d, fill(x, y, z), Math.max(h * 2.4, Math.min(m.strut * 0.45, 2))); return m.skin ? Math.min(g, Math.max(d, -(d + m.skin))) : g; };
    } else if (m.tool === 'cage') f = (x, y, z) => { const d = one(x, y, z), s = Math.max(d, -(d + m.wall)); if (s > h * 3) return s; const q = slope(x, y, z), e = d + m.wall / 2, [a, b] = scatter((x - q[0] * e) / m.cell, (y - q[1] * e) / m.cell, (z - q[2] * e) / m.cell, m.seed); return smax(s, ((b - a) * m.cell) / 2 - m.strut / 2, Math.min(m.wall, m.strut) * 0.5); };
    else if (m.tool === 'relief') { const round = (Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / Math.SQRT2) / 2, ring = Math.max(3, Math.round((TAU * round) / m.cell)) * m.cell; f = (x, y, z) => { const d = one(x, y, z); if (Math.abs(d) > m.height * 1.5 + h * 3) return d - (d < 0 ? 0 : m.height); const [a, b, c] = slope(x, y, z); return d - m.height * patternAt(m.way, x - middle[0], y - lo[1], z - middle[2], m.cell, a, b, c, (Math.atan2(x - middle[0], z - middle[2]) / TAU) * ring); }; }
    else if (m.tool === 'layers') {
      const n = Math.max(1, Math.round((tall + m.gap) / (m.cell + m.gap))), pitch = (tall + m.gap) / n, thick = pitch - m.gap, parts = [];
      if (n > 90) throw Error('That makes ' + n + ' layers. Use thicker ones.');
      for (let i = 0; i < n; i++) {
        const y = lo[1] + i * pitch, sheet = level((u, v) => one(u, y + thick / 2, -v), [lo[0], -hi[2], 0], [hi[0], -lo[2], 0], h);
        if (!sheet) continue;
        const outline = keep(keep(sheet).slice(0)), neat = keep(outline.simplify(h * 0.08));
        if (!neat.isEmpty()) parts.push(keep(keep(keep(neat.extrude(thick)).rotate([-90, 0, 0])).translate([0, y, 0])));
      }
      if (!parts.length) throw Error('Nothing is left. Use thinner layers.');
      return finish(keep(Manifold.union(parts)), 0);
    } else if (m.tool === 'blocks') {
      const n = lo.map((v, e) => Math.max(1, Math.round((hi[e] - v) / m.cell))), at = lo.map((v, e) => (v + hi[e] - n[e] * m.cell) / 2), parts = [];
      if (n[0] * n[1] * n[2] > 110000) throw Error('That needs too many blocks. Make them larger.');
      const on = (i, j, k) => one(at[0] + (i + 0.5) * m.cell, at[1] + (j + 0.5) * m.cell, at[2] + (k + 0.5) * m.cell) < 0;
      for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) for (let i = 0; i < n[0]; i++) if (on(i, j, k)) { const from = i; while (i + 1 < n[0] && on(i + 1, j, k)) i++; const c = keep(Manifold.cube([(i - from + 1) * m.cell, m.cell, m.cell])); parts.push(keep(c.translate([at[0] + from * m.cell, at[1] + j * m.cell, at[2] + k * m.cell]))); }
      if (!parts.length) throw Error('The shape is thinner than one block. Make them smaller.');
      return finish(keep(Manifold.union(parts)), 0);
    } else { f = one; const body = keep(level(f, lo, hi, step)); return finish(keep(body.simplify(m.cell * 0.35)), 0); }
    const solid = level(f, lo.map((v) => v - grown), hi.map((v) => v + grown), step);
    if (!solid) throw Error('Nothing is left. Use a smaller setting.');
    return finish(keep(solid));
  } finally { for (const v of new Set(made)) v.delete(); }
  function level(field, a, b, edge) { const box = { min: a.map((v) => v - h * 1.6), max: b.map((v) => v + h * 1.6) }, s = Manifold.levelSet((p) => -field(p[0], p[1], p[2]), box, edge, 0, edge * 0.04); if (s.isEmpty()) { s.delete(); return null; } return s; }
  function finish(solid, slack = h * 0.03) {
    if (solid.status() !== 'NoError') throw Error('This shape could not be closed (' + solid.status() + '). Try another detail.');
    let out = slack ? keep(solid.simplify(slack)) : solid, room = slack || h * 0.03;
    while (out.numTri() > 140000 && room < h) { room *= 2; out = keep(solid.simplify(room)); }
    if (out.numTri() > 149000) throw Error('That is too detailed to edit smoothly. Use larger cells or a quicker detail.');
    if (out.isEmpty()) throw Error('Nothing is left. Use a smaller setting.');
    return { mesh: out.getMesh(), volume: out.volume(), box: out.boundingBox() };
  }
}
