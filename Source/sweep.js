// SPDX-License-Identifier: MIT
// A tube, ribbon or moulding that follows a line you draw.
import * as T from 'three';
export const sections = [['round', 'Round tube'], ['square', 'Square bar'], ['soft', 'Soft bar'], ['half', 'Half round'], ['ridge', 'Ridge'], ['star', 'Fluted'], ['channel', 'Channel']];
export const ends = [['round', 'Rounded'], ['flat', 'Cut flat'], ['point', 'Pointed'], ['pen', 'Pen stroke · thin to thick']];
const clamp = (v, d, a, b) => Math.min(b, Math.max(a, Number.isFinite(+v) && v !== null && v !== '' ? +v : d));
export function normaliseSweep(o) {
  const raw = Array.isArray(o.path) ? o.path : [[20, 20], [70, 90], [110, 30], [160, 90]];
  if (raw.length < 2 || raw.length > 160) throw Error('Draw a line with 2–160 points.');
  o.path = raw.map((q) => [clamp(q?.[0], 0, 0, 180), clamp(q?.[1], 0, 0, 120)]);
  o.sweepWidth = clamp(o.sweepWidth, 8, 0.4, 120); o.sweepRise = clamp(o.sweepRise, 0, -300, 300); o.sweepRound = clamp(o.sweepRound, 100, 0, 100); o.sweepTurn = clamp(o.sweepTurn, 0, -1440, 1440);
  o.sweepSection = sections.some(([k]) => k === o.sweepSection) ? o.sweepSection : 'round';
  o.sweepEnds = ends.some(([k]) => k === o.sweepEnds) ? o.sweepEnds : 'round';
  o.sweepClosed = !!o.sweepClosed && o.path.length > 2;
  return o;
}
function outline(kind) {
  // Half-width units: u runs across the line, v runs front to back. Anticlockwise seen from ahead.
  const ring = (n, r) => [...Array(n)].map((_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r(a), Math.sin(a) * r(a)]; });
  if (kind === 'square') return [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  if (kind === 'soft') return ring(28, (a) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), 0.2));
  if (kind === 'half') return [...Array(15)].map((_, i) => [Math.cos((i / 14) * Math.PI), Math.sin((i / 14) * Math.PI) * 2 - 1]);
  if (kind === 'ridge') return [[1, -1], [0, 1], [-1, -1]];
  if (kind === 'star') return ring(40, (a) => 0.86 + 0.14 * Math.cos(a * 5));
  if (kind === 'channel') return [[1, -1], [1, 1], [0.6, 1], [0.6, -0.45], [-0.6, -0.45], [-0.6, 1], [-1, 1], [-1, -1]];
  return ring(24, () => 1);
}
// The drawn points as an even run of places along the line, with corners rounded as much as asked.
export function walk(o, w, h) {
  const p = o.path.map(([x, y]) => new T.Vector2(x, y)).filter((q, i, all) => !i || q.distanceTo(all[i - 1]) > 0.05), box = new T.Box2().setFromPoints(p), size = box.getSize(new T.Vector2()), sx = size.x > 0.5 ? w / size.x : 1, sy = size.y > 0.5 ? h / size.y : 1;
  for (const q of p) q.set((q.x - (box.min.x + box.max.x) / 2) * sx, (q.y - box.min.y) * sy);
  if (p.length < 2) throw Error('Draw a longer line.');
  if (o.sweepClosed && p.length > 2 && p[0].distanceTo(p.at(-1)) < 0.05) p.pop();
  const n = p.length, k = o.sweepRound / 100, out = [];
  if (n > 2 && k > 0.98) { const flat = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(q.x, q.y, 0)), o.sweepClosed, 'centripetal'); for (const q of flat.getSpacedPoints(Math.min(700, Math.max(160, n * 24)))) out.push(new T.Vector2(q.x, q.y)); }
  else {
    const last = o.sweepClosed ? n : n - 1, bend = (a, b, c) => { const e = Math.max(o.sweepWidth * 0.06, k * 0.5 * Math.min(a.distanceTo(b), b.distanceTo(c))), r = Math.min(e, 0.5 * a.distanceTo(b), 0.5 * b.distanceTo(c)), from = b.clone().add(a.clone().sub(b).setLength(r)), to = b.clone().add(c.clone().sub(b).setLength(r)); for (let i = 0; i <= 10; i++) { const t = i / 10; out.push(new T.Vector2((1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * b.x + t * t * to.x, (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * b.y + t * t * to.y)); } };
    if (!o.sweepClosed) out.push(p[0].clone());
    for (let i = o.sweepClosed ? 0 : 1; i < last; i++) bend(p[(i + n - 1) % n], p[i], p[(i + 1) % n]);
    if (!o.sweepClosed) out.push(p.at(-1).clone());
  }
  const neat = out.filter((q, i) => !i || q.distanceTo(out[i - 1]) > 1e-3);
  if (o.sweepClosed && neat[0].distanceTo(neat.at(-1)) < 1e-2) neat.pop();
  return neat;
}
export function sweepGeometry(o) {
  const a = o.sweepWidth / 2, b = Math.max(0.05, o.depth / 2), p = walk(o, Math.max(1, o.width - o.sweepWidth), Math.max(1, o.height - o.sweepWidth)), n = p.length, closed = o.sweepClosed, shape = outline(o.sweepSection), m = shape.length, along = [0];
  for (let i = 1; i < n; i++) along.push(along[i - 1] + p[i].distanceTo(p[i - 1]));
  const total = along.at(-1) || 1, stops = [];
  const place = (i) => { const from = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)], to = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], d = to.clone().sub(from).normalize(), t = along[i] / total; return { x: p[i].x, y: p[i].y, z: o.sweepRise * (t - 0.5) * (closed ? 0 : 1), dx: d.x, dy: d.y, t }; };
  const taper = (t) => { if (closed) return 1; if (o.sweepEnds === 'point') return Math.max(0.02, Math.min(1, Math.min(t, 1 - t) * 3.2)); if (o.sweepEnds === 'pen') return 0.16 + 0.84 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.92 + 0.04))), 0.8); return 1; };
  for (let i = 0; i < n; i++) stops.push({ ...place(i), s: taper(along[i] / total) });
  if (!closed && (o.sweepEnds === 'round' || o.sweepEnds === 'pen')) {
    // Half a ball on each end, made by carrying on along the line while the outline shrinks.
    const cap = (at, way) => [...Array(7)].map((_, i) => { const e = ((i + 1) / 7) * Math.PI / 2, reach = Math.sin(e) * a * at.s * way; return { ...at, x: at.x + at.dx * reach, y: at.y + at.dy * reach, s: at.s * Math.max(0.02, Math.cos(e)) }; });
    stops.unshift(...cap(stops[0], -1).reverse()); stops.push(...cap(stops.at(-1), 1));
  }
  const at = stops.map((q) => { const turn = T.MathUtils.degToRad(o.sweepTurn) * q.t, c = Math.cos(turn), s = Math.sin(turn); return shape.map(([u, v]) => { const x = u * a * q.s, y = v * b * q.s, side = x * c - y * s, front = x * s + y * c; return [q.x + q.dy * side, q.y - q.dx * side, q.z + front]; }); });
  const pos = [], uv = [], rows = stops.length, put = (r, c) => { pos.push(...at[r % rows][c % m]); uv.push(r / rows, c / m); };
  for (let r = 0; r < (closed ? rows : rows - 1); r++) for (let c = 0; c < m; c++) { put(r, c); put(r + 1, c); put(r, c + 1); put(r + 1, c); put(r + 1, c + 1); put(r, c + 1); }
  if (!closed) { const face = T.ShapeUtils.triangulateShape(shape.map(([u, v]) => new T.Vector2(u, v)), []); for (const [i, j, k] of face) { put(0, i); put(0, j); put(0, k); put(rows - 1, i); put(rows - 1, k); put(rows - 1, j); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  // Outward faces give a positive volume; a mirrored winding is simply turned round.
  let volume = 0; for (let i = 0; i < pos.length; i += 9) volume += pos[i] * (pos[i + 4] * pos[i + 8] - pos[i + 5] * pos[i + 7]) - pos[i + 1] * (pos[i + 3] * pos[i + 8] - pos[i + 5] * pos[i + 6]) + pos[i + 2] * (pos[i + 3] * pos[i + 7] - pos[i + 4] * pos[i + 6]);
  if (volume < 0) for (const k of ['position', 'uv']) { const q = g.attributes[k], s = q.itemSize; for (let i = 0; i < q.count; i += 3) for (let e = 0; e < s; e++) { const x = (i + 1) * s + e, y = (i + 2) * s + e, t = q.array[x]; q.array[x] = q.array[y]; q.array[y] = t; } }
  g.computeVertexNormals();
  return g;
}
