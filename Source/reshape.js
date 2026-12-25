// SPDX-License-Identifier: MIT
// Bend, twist, taper and texture any object. The settings stay editable: the original shape is never changed.
import * as T from 'three';
// key: [label, smallest, largest, step]
export const reshapes = { warpTwist: ['Twist · °', -720, 720, 5], warpTaper: ['Taper · %', -100, 100, 2], warpBend: ['Bend · °', -330, 330, 5], warpBulge: ['Bulge · %', -80, 150, 2], warpRipple: ['Ripple · %', 0, 100, 2], warpWaves: ['Ripples', 1, 24, 1], warpRough: ['Unevenness · %', 0, 100, 2] };
export const bends = [['wrap', 'Wrap round'], ['arc', 'Arch over'], ['lean', 'Lean over']];
export function normaliseReshape(o) {
  for (const [key, [, min, max]] of Object.entries(reshapes)) { const v = Number(o[key]); o[key] = key === 'warpWaves' ? Math.round(Math.min(max, Math.max(min, v || 5))) : Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : 0; }
  if (!bends.some(([k]) => k === o.warpBendWay)) o.warpBendWay = 'wrap';
  o.warpSeed = Math.round(Math.min(999, Math.max(1, Number(o.warpSeed) || 1)));
  return o;
}
export const reshaped = (o) => !!(o.warpTwist || o.warpTaper || o.warpBend || o.warpBulge || o.warpRipple || o.warpRough);

const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 - 0.5; };
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t;
  const f = (c) => m(m(hash(i, j, k + c), hash(i + 1, j, k + c), u), m(hash(i, j + 1, k + c), hash(i + 1, j + 1, k + c), u), v);
  return m(f(0), f(1), w);
}
// Splits long edges at their middles. Whether an edge splits depends only on its own length and place,
// so neighbouring triangles always agree and a closed solid stays closed.
export function subdivide(source, longest) {
  const g = source.index ? source.toNonIndexed() : source, p = g.attributes.position.array, uv = g.attributes.uv?.array, nor = g.attributes.normal?.array, groups = g.groups.length ? g.groups : [{ start: 0, count: p.length / 3, materialIndex: 0 }];
  const out = [], tex = [], face = [], made = [], limit = typeof longest === 'function' ? 1 : longest * longest;
  const at = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0, nor ? nor[i * 3] : 0, nor ? nor[i * 3 + 1] : 0, nor ? nor[i * 3 + 2] : 1];
  const plain = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, far = limit === 1 && typeof longest === 'function' ? (a, b) => plain(a, b) / longest((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ** 2 : plain, mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const split = (a, b, c, depth) => {
    const ab = far(a, b), bc = far(b, c), ca = far(c, a), top = Math.max(ab, bc, ca);
    if (top <= limit || depth > 44) { for (const v of [a, b, c]) { out.push(v[0], v[1], v[2]); tex.push(v[3], v[4]); const l = Math.hypot(v[5], v[6], v[7]) || 1; face.push(v[5] / l, v[6] / l, v[7] / l); } return; }
    if (top === ab) { const m = mid(a, b); split(a, m, c, depth + 1); split(m, b, c, depth + 1); }
    else if (top === bc) { const m = mid(b, c); split(a, b, m, depth + 1); split(a, m, c, depth + 1); }
    else { const m = mid(c, a); split(a, b, m, depth + 1); split(m, b, c, depth + 1); }
  };
  for (const { start, count, materialIndex } of groups) { const from = out.length / 3; for (let i = start; i < Math.min(start + count, p.length / 3); i += 3) split(at(i), at(i + 1), at(i + 2), 0); made.push([from, out.length / 3 - from, materialIndex]); }
  const next = new T.BufferGeometry();
  next.setAttribute('position', new T.Float32BufferAttribute(out, 3));
  next.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
  next.setAttribute('normal', new T.Float32BufferAttribute(face, 3));
  if (g.groups.length) for (const m of made) next.addGroup(...m);
  return next;
}
export function reshape(source, o) {
  if (!source.attributes.normal) source.computeVertexNormals();
  source.computeBoundingBox();
  const box = source.boundingBox, size = box.getSize(new T.Vector3()), W = Math.max(size.x, 0.01), H = Math.max(size.y, 0.01), D = Math.max(size.z, 0.01), diagonal = size.length();
  const area = 2 * (W * H + H * D + W * D), count = (source.index?.count || source.attributes.position.count) / 3;
  const g = count > 60000 ? (source.index ? source.toNonIndexed() : source.clone()) : subdivide(source, Math.max(diagonal / 38, Math.sqrt(area / 5000)));
  const p = g.attributes.position, normal = g.attributes.normal, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, twist = T.MathUtils.degToRad(o.warpTwist), bend = T.MathUtils.degToRad(o.warpBend), thin = D < Math.min(W, H) * 0.3, seed = o.warpSeed * 17.31;
  const rough = (o.warpRough / 100) * diagonal * 0.11, near = 5.5 / diagonal, R = Math.abs(bend) > 0.001 ? (o.warpBendWay === 'lean' ? H : W) / bend : 0;
  const warp = (x, y, z) => {
    const t = y / H;
    let s = Math.max(0.02, 1 - (Math.abs(o.warpTaper) / 100) * (o.warpTaper > 0 ? t : 1 - t)) * Math.max(0.05, 1 + (o.warpBulge / 100) * Math.sin(Math.PI * Math.min(1, Math.max(0, t))));
    if (o.warpRipple && !thin) s *= 1 + (o.warpRipple / 100) * 0.22 * Math.sin(t * o.warpWaves * Math.PI * 2);
    x *= s; z *= s;
    if (o.warpRipple && thin) z += (o.warpRipple / 100) * Math.min(W, H) * 0.22 * Math.sin((x / W) * o.warpWaves * Math.PI * 2);
    if (rough) { const a = x * near + seed, b = y * near, c = z * near; x += rough * (noise3(a, b, c) + 0.4 * noise3(a * 2.3, b * 2.3, c * 2.3)); y += rough * 0.7 * noise3(a + 31, b + 7, c); z += rough * (noise3(a, b + 57, c + 13) + 0.4 * noise3(a * 2.3, b * 2.3 + 5, c * 2.3)); }
    if (twist) { const a = twist * t, cos = Math.cos(a), sin = Math.sin(a), nx = x * cos + z * sin; z = z * cos - x * sin; x = nx; }
    if (!R) return [x, y, z];
    if (o.warpBendWay === 'wrap') return [(R + z) * Math.sin(x / R), y, (R + z) * Math.cos(x / R) - R];
    if (o.warpBendWay === 'arc') return [(R + y) * Math.sin(x / R), (R + y) * Math.cos(x / R) - R, z];
    return [R - (R - x) * Math.cos(y / R), (R - x) * Math.sin(y / R), z];
  };
  // Shading follows the same bend as the surface: each normal is carried through the local stretch
  // and turn, so smooth forms stay smooth and hard edges stay hard.
  const e = diagonal * 1e-4;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - cx, y = p.getY(i) - box.min.y, z = p.getZ(i) - cz, q = warp(x, y, z), u = warp(x + e, y, z), v = warp(x, y + e, z), w = warp(x, y, z + e);
    for (const m of [u, v, w]) for (let k = 0; k < 3; k++) m[k] -= q[k];
    const a = normal.getX(i), b = normal.getY(i), c = normal.getZ(i), cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], vw = cross(v, w), wu = cross(w, u), uv = cross(u, v);
    let nx = vw[0] * a + wu[0] * b + uv[0] * c, ny = vw[1] * a + wu[1] * b + uv[1] * c, nz = vw[2] * a + wu[2] * b + uv[2] * c;
    const l = Math.hypot(nx, ny, nz) || 1;
    normal.setXYZ(i, nx / l, ny / l, nz / l);
    p.setXYZ(i, q[0] + cx, q[1] + box.min.y, q[2] + cz);
  }
  if (g !== source) source.dispose();
  return g;
}

// How far a point is from the nearest of many lines, and which way. The lines ([x, y, dx, dy, length squared]) are
// sorted into squares and only the squares around the point are searched, widening until nothing nearer can exist.
// Answers match looking at every line, down to which one wins a tie.
export function nearestLine(lines) {
  const count = lines.length / 5; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < lines.length; i += 5) { x0 = Math.min(x0, lines[i], lines[i] + lines[i + 2]); x1 = Math.max(x1, lines[i], lines[i] + lines[i + 2]); y0 = Math.min(y0, lines[i + 1], lines[i + 1] + lines[i + 3]); y1 = Math.max(y1, lines[i + 1], lines[i + 1] + lines[i + 3]); }
  if (!count) return () => ({ d: Infinity, x: 0, y: 0 });
  const size = Math.max(Math.sqrt(Math.max(x1 - x0, 1e-6) * Math.max(y1 - y0, 1e-6) / Math.max(16, Math.min(4096, count * 2))), Math.max(x1 - x0, y1 - y0) / 256, 1e-6);
  const cols = Math.floor((x1 - x0) / size) + 1, rows = Math.floor((y1 - y0) / size) + 1, squares = Array.from({ length: cols * rows }, () => []), seen = new Int32Array(count), col = (x) => Math.floor((x - x0) / size), row = (y) => Math.floor((y - y0) / size), hold = (v, top) => Math.max(0, Math.min(top - 1, v)); let turn = 0;
  for (let i = 0; i < lines.length; i += 5) { const ax = lines[i], ay = lines[i + 1], bx = ax + lines[i + 2], by = ay + lines[i + 3]; for (let r = hold(row(Math.min(ay, by)), rows); r <= hold(row(Math.max(ay, by)), rows); r++) for (let c = hold(col(Math.min(ax, bx)), cols); c <= hold(col(Math.max(ax, bx)), cols); c++) squares[r * cols + c].push(i); }
  return (x, y) => {
    let best = Infinity, from = -1, bx = 0, by = 0; const cx = col(x), cy = row(y), far = Math.max(Math.abs(cx), Math.abs(cx - cols + 1), Math.abs(cy), Math.abs(cy - rows + 1)); turn++;
    const look = (c, r) => { if (c < 0 || r < 0 || c >= cols || r >= rows) return; for (const i of squares[r * cols + c]) { if (seen[i / 5] === turn) continue; seen[i / 5] = turn; const s = Math.max(0, Math.min(1, ((x - lines[i]) * lines[i + 2] + (y - lines[i + 1]) * lines[i + 3]) / lines[i + 4])), dx = x - lines[i] - lines[i + 2] * s, dy = y - lines[i + 1] - lines[i + 3] * s, d = dx * dx + dy * dy; if (d < best || d === best && i < from) { best = d; from = i; bx = dx; by = dy; } } };
    for (let ring = 0; ring <= far; ring++) {
      const reach = (ring - 1) * size; if (ring && best < reach * reach * (1 - 1e-6)) break;
      if (!ring) { look(cx, cy); continue; }
      for (let c = cx - ring; c <= cx + ring; c++) { look(c, cy - ring); look(c, cy + ring); }
      for (let r = cy - ring + 1; r < cy + ring; r++) { look(cx - ring, r); look(cx + ring, r); }
    }
    const d = Math.sqrt(best); return { d, x: d > 1e-6 ? bx / d : 0, y: d > 1e-6 ? by / d : 0 };
  };
}

// Puffs a flat outline up like a foil balloon. The height is the shape a stretched skin takes under
// even pressure, found on a small grid, so it is fullest where the outline is widest.
export function balloon(shapes, o) {
  const rings = [], bits = shapes.length > 3 ? 6 : 14;
  for (const shape of shapes) { const { shape: outer, holes } = shape.extractPoints(bits); rings.push(outer, ...holes); }
  const box = new T.Box2(); for (const ring of rings) for (const q of ring) box.expandByPoint(q);
  const size = box.getSize(new T.Vector2()), span = Math.max(size.x, size.y, 0.01);
  const cell = Math.sqrt((size.x * size.y) / 26000) || 1, cols = Math.ceil(size.x / cell) + 3, rows = Math.ceil(size.y / cell) + 3, inside = new Uint8Array(cols * rows), u = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    const y = box.min.y + (j - 1) * cell + cell * 1e-3, cuts = [];
    for (const ring of rings) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (a.y > y !== b.y > y) cuts.push([a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x), b.y > a.y ? 1 : -1]); }
    cuts.sort((a, b) => a[0] - b[0]);
    for (let c = 0, turn = 0; c < cuts.length - 1; c++) { turn += cuts[c][1]; if (turn) for (let i = Math.max(0, Math.ceil((cuts[c][0] - box.min.x) / cell + 1)); i < cols && box.min.x + (i - 1) * cell <= cuts[c + 1][0]; i++) inside[j * cols + i] = 1; }
  }
  // The grid is a staircase at the rim, so the cells beside it know how far off the true outline is.
  // Close to the outline the height is read further in and brought down evenly, and the triangles
  // there are finer and crowd towards the edge, so the seam runs clean.
  const lines = []; for (const ring of rings) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], x = b.x - a.x, y = b.y - a.y, l = x * x + y * y; if (l > 1e-12) lines.push(a.x, a.y, x, y, l); }
  const band = cell * 3.2, rimAt = nearestLine(lines);
  const pull = new Float32Array(cols * rows).fill(4), off = new Map(), away = (k) => { let d = off.get(k); if (d === undefined) off.set(k, d = Math.max(cell * 0.02, rimAt(box.min.x + ((k % cols) - 1) * cell, box.min.y + (Math.floor(k / cols) - 1) * cell).d)); return d; };
  for (let k = cols; k < inside.length - cols; k++) if (inside[k]) for (const m of [k - 1, k + 1, k - cols, k + cols]) if (!inside[m]) pull[k] += Math.min(6, away(m) / away(k));
  for (let pass = 0; pass < 260; pass++) for (let odd = 0; odd < 2; odd++) for (let j = 1; j < rows - 1; j++) for (let i = 1 + ((j + odd) & 1); i < cols - 1; i += 2) { const k = j * cols + i; if (inside[k]) u[k] += 1.93 * ((u[k - 1] + u[k + 1] + u[k - cols] + u[k + cols] + 1) / pull[k] - u[k]); }
  let top = 0; for (const v of u) top = Math.max(top, v);
  top = top || 1;
  const read = (x, y) => { const a = Math.min(cols - 2, Math.max(0, (x - box.min.x) / cell + 1)), b = Math.min(rows - 2, Math.max(0, (y - box.min.y) / cell + 1)), i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, k = j * cols + i; return ((u[k] * (1 - s) + u[k + 1] * s) * (1 - t) + (u[k + cols] * (1 - s) + u[k + cols + 1] * s) * t) / top; };
  const rise = (x, y, r = rimAt(x, y)) => { const here = read(x, y); if (r.d >= band) return here; const w = r.d / band, further = read(x + r.x * (band - r.d), y + r.y * (band - r.d)) * w; return here * w + Math.max(further, here * 0.5) * (1 - w); };
  const round = rings.reduce((n, ring) => n + ring.reduce((m, a, i) => m + a.distanceTo(ring[(i + 1) % ring.length]), 0), 0), coarse = Math.max(cell * 4.6, 1e-3); let finest = Math.max(cell * 2, round / 700, 1e-3);
  const flat = new T.ShapeGeometry(shapes, bits), mesh = () => subdivide(flat, (x, y) => Math.min(coarse, finest + rimAt(x, y).d * 0.7));
  let g = mesh(); while (g.attributes.position.count > 30000 && finest < coarse) { g.dispose(); finest *= 1.6; g = mesh(); }
  flat.dispose();
  let p = g.attributes.position; const key = (i) => p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4), sides = new Map(), rim = new Set();
  for (let i = 0; i < p.count; i += 3) for (let n = 0; n < 3; n++) { const e = [key(i + n), key(i + ((n + 1) % 3))].sort().join('|'); sides.set(e, (sides.get(e) || 0) + 1); }
  for (const [e, n] of sides) if (n === 1) for (const v of e.split('|')) rim.add(v);
  // An inside edge joining two rim points would lie flat and glue the front to the back, so it gets a raised middle.
  { const more = []; let split = false; for (let i = 0; i < p.count; i += 3) { const v = [0, 1, 2].map((n) => [p.getX(i + n), p.getY(i + n), 0]), m = [0, 1, 2].map((n) => { const a = key(i + n), b = key(i + ((n + 1) % 3)); return rim.has(a) && rim.has(b) && sides.get([a, b].sort().join('|')) > 1 ? v[n].map((c, k) => (c + v[(n + 1) % 3][k]) / 2) : null; });
      const ring = []; for (let n = 0; n < 3; n++) { ring.push(v[n]); if (m[n]) { ring.push(m[n]); split = true; } }
      const from = m.findIndex(Boolean), turn = from < 0 ? ring : (() => { const at = ring.indexOf(m[from]); return [...ring.slice(at), ...ring.slice(0, at)]; })();
      for (let n = 1; n < turn.length - 1; n++) more.push(...turn[0], ...turn[n], ...turn[n + 1]); }
    if (split) { g.dispose(); g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(more, 3)); p = g.attributes.position; } }
  // Rows of points that run along the outline, crowding towards it where the skin is steepest.
  for (const row of [0.22, 0.05, 0.52]) {
    if (p.count > 80000) break;
    const c = row * band, spot = new Map(), at = (i) => { const k = key(i); let s = spot.get(k); if (!s) { s = { x: p.getX(i), y: p.getY(i), k, d: rim.has(k) ? 0 : 1 }; if (s.d) { const r = rimAt(s.x, s.y); s.d = r.d; if (r.d > 1e-6 && Math.abs(r.d - c) < c * 0.3) { s.x += r.x * (c - r.d); s.y += r.y * (c - r.d); s.d = c; } } spot.set(k, s); } return s; };
    const cross = (a, b) => { if (a.k > b.k) [a, b] = [b, a]; let lo = 0, hi = 1; for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2, d = rimAt(a.x + (b.x - a.x) * m, a.y + (b.y - a.y) * m).d; if (d < c === a.d < c) lo = m; else hi = m; } return { x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo }; };
    const more = [], put = (...v) => { for (const q of v) more.push(q.x, q.y, 0); };
    for (let i = 0; i < p.count; i += 3) {
      const v = [at(i), at(i + 1), at(i + 2)], s = v.map((q) => (q.d === c ? 0 : q.d < c ? -1 : 1)), lone = [0, 1, 2].find((n) => s[n] && s[(n + 1) % 3] !== s[n] && s[(n + 2) % 3] !== s[n]);
      if (!s.includes(1) || !s.includes(-1)) { put(...v); continue; }
      const a = v[lone], b = v[(lone + 1) % 3], e = v[(lone + 2) % 3], ab = s[(lone + 1) % 3] ? cross(a, b) : b, ea = s[(lone + 2) % 3] ? cross(e, a) : e;
      put(a, ab, ea); if (ab !== b) put(ab, b, ea); if (ea !== e) put(ea, b, e);
    }
    const next = new T.BufferGeometry(); next.setAttribute('position', new T.Float32BufferAttribute(more, 3)); g.dispose(); g = next; p = g.attributes.position;
  }
  const pos = [], uv = [], normal = [], half = o.depth / 2, step = cell * 1.2;
  const skin = new Map(), at = (i) => { const k = key(i); let s = skin.get(k); if (s) return s; const x = p.getX(i), y = p.getY(i), edge = rim.has(k), r = edge ? null : rimAt(x, y), level = edge ? 0 : Math.max(1e-4, rise(x, y, r)), h = Math.sqrt(level), near = !edge && r.d < band * 0.5, reach = edge ? step : Math.min(step, r.d * 0.9), look = edge ? read : rise, dx = near ? (r.x * level) / r.d : (look(x + reach, y) - look(x - reach, y)) / (reach * 2), dy = near ? (r.y * level) / r.d : (look(x, y + reach) - look(x, y - reach)) / (reach * 2); let a = -half * dx, b = -half * dy, c = 2 * h; const l = Math.hypot(a, b, c) || 1; s = [x, y, half * h, a / l, b / l, c / l]; skin.set(k, s); return s; };
  for (const front of [1, -1]) for (let i = 0; i < p.count; i += 3) for (const j of front > 0 ? [0, 1, 2] : [0, 2, 1]) { const s = at(i + j); pos.push(s[0], s[1], front * s[2]); normal.push(s[3], s[4], front * s[5]); uv.push((s[0] - box.min.x) / span, (s[1] - box.min.y) / span); }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  out.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  out.addGroup(0, pos.length / 3, 0);
  g.dispose();
  return out;
}
