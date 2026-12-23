// SPDX-License-Identifier: MIT
// Solid forms beyond the basic blocks. Every one is a closed solid, ready to combine, print or reshape.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise3 } from './reshape.js';
// id: [name, width, height, depth, second setting's name, smallest, largest, starting value]
export const forms = {
  rounded: ['Soft block', 80, 60, 80, 'Roundness · %', 2, 100, 45], pyramid: ['Pyramid', 80, 75, 80, 'Sides', 3, 12, 4], prism: ['Prism', 70, 80, 70, 'Sides', 3, 16, 6],
  crystal: ['Crystal', 44, 105, 44, 'Sides', 4, 12, 6], gem: ['Cut gem', 80, 62, 80, 'Sides', 5, 20, 10], dome: ['Dome', 90, 50, 90], egg: ['Egg', 62, 82, 62], pebble: ['Pebble', 90, 52, 74, 'Unevenness · %', 0, 100, 45],
  spring: ['Spring', 60, 90, 60, 'Turns', 2, 12, 5], knot: ['Knot', 90, 90, 40, 'Loops', 2, 7, 3], stairs: ['Stairs', 70, 70, 80, 'Steps', 2, 16, 6], doorway: ['Archway', 80, 100, 26, 'Opening · %', 20, 85, 62], ringblock: ['Half arch ring', 110, 55, 30, 'Opening · %', 20, 85, 60], column: ['Fluted column', 48, 130, 48, 'Flutes', 6, 24, 14]
};
export const formSetting = (o) => { const f = forms[o.form] || forms.rounded, n = Number(o.formAmount); return f[4] ? Math.min(f[6], Math.max(f[5], Number.isFinite(n) ? n : f[7])) : 0; };
const flat = (g) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
const lathe = (points, sides, facets) => { const g = new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides); return facets ? flat(g) : g; };
const slab = (points, depth, holes = []) => { const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))); s.holes = holes.map((h) => new T.Path(h.map(([x, y]) => new T.Vector2(x, y)))); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 }); };
const half = (r, n = 28) => [...Array(n + 1)].map((_, i) => [Math.cos((i / n) * Math.PI) * r, Math.sin((i / n) * Math.PI) * r]);
export function formGeometry(o) {
  const kind = forms[o.form] ? o.form : 'rounded', n = formSetting(o), sides = Math.round(n);
  let g;
  if (kind === 'rounded') return new RoundedBoxGeometry(o.width, o.height, o.depth, 6, Math.min(o.width, o.height, o.depth) * 0.499 * (n / 100));
  if (kind === 'pyramid') { g = lathe([[0, 0], [0.5, 0], [0, 1]], sides, true); g.rotateY(Math.PI / sides); }
  else if (kind === 'prism') g = lathe([[0, 0], [0.5, 0], [0.5, 1], [0, 1]], sides, true);
  else if (kind === 'crystal') g = lathe([[0, 0], [0.34, 0], [0.5, 0.16], [0.42, 0.7], [0, 1]], sides, true);
  else if (kind === 'gem') g = lathe([[0, 0], [0.5, 0.62], [0.47, 0.7], [0.3, 1], [0, 1]], sides, true);
  else if (kind === 'dome') g = lathe([[0, 0], [0.5, 0], ...[...Array(17)].map((_, i) => [Math.cos((i / 16) * Math.PI / 2) * 0.5, Math.sin((i / 16) * Math.PI / 2)])], 56);
  else if (kind === 'egg') g = lathe([...Array(33)].map((_, i) => { const a = -Math.PI / 2 + (i / 32) * Math.PI, y = Math.sin(a); return [Math.max(0, Math.cos(a) * (0.5 - y * 0.09)), y]; }), 56);
  else if (kind === 'pebble') {
    g = new T.IcosahedronGeometry(1, 14);
    const p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = 1 + (n / 100) * 1.5 * noise3(v.x * 0.95 + 9, v.y * 0.95, v.z * 0.95 + (o.warpSeed || 1) * 7.3); p.setXYZ(i, v.x * s, v.y * s, v.z * s); }
  } else if (kind === 'spring') {
    class Coil extends T.Curve { getPoint(t, into = new T.Vector3()) { const a = t * sides * Math.PI * 2; return into.set(Math.cos(a) * 0.42, t, Math.sin(a) * 0.42); } }
    const wire = new T.Shape(); wire.absellipse(0, 0, 0.08, 0.08 * Math.min(1.4, o.width / o.height), 0, Math.PI * 2);
    g = new T.ExtrudeGeometry(wire, { steps: Math.min(420, sides * 44), extrudePath: new Coil(), curveSegments: 8, bevelEnabled: false });
  } else if (kind === 'knot') g = new T.TorusKnotGeometry(0.34, 0.1, 220, 18, 2, sides % 2 ? sides : sides + 1);
  else if (kind === 'stairs') { const pts = [[0, 0]]; for (let i = 0; i < sides; i++) pts.push([i / sides, (i + 1) / sides], [(i + 1) / sides, (i + 1) / sides]); pts.push([1, 0]); g = slab(pts.reverse(), 1); g.rotateY(Math.PI / 2); }
  else if (kind === 'doorway') { const r = n / 200, foot = 0.62; g = slab([[-0.5, 0], [-r, 0], [-r, foot], ...half(r).reverse().map(([x, y]) => [x, y * 0.8 + foot]), [r, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], 1); }
  else if (kind === 'ringblock') { const r = n / 200; g = slab([...half(0.5), ...half(r).reverse()], 1); }
  else { // column: rings of points from the floor up, so base, flutes and cap are one closed surface
    const round = sides * 8, flute = (a) => 0.42 - 0.035 * Math.abs(Math.sin((a * sides) / 2)), plain = (r) => () => r;
    const levels = [[plain(0), 0], [plain(0.5), 0], [plain(0.5), 0.08], [flute, 0.1], [flute, 0.9], [plain(0.5), 0.92], [plain(0.5), 1], [plain(0), 1]], pos = [], uv = [];
    const at = ([r, y], i) => { const a = (i / round) * Math.PI * 2; return [Math.sin(a) * r(a), y, Math.cos(a) * r(a), i / round, y]; };
    for (let l = 0; l < levels.length - 1; l++) for (let i = 0; i < round; i++) { const [p, q, u, v] = [at(levels[l], i), at(levels[l], (i + 1) % round), at(levels[l + 1], i), at(levels[l + 1], (i + 1) % round)]; for (const c of [p, q, v, p, v, u]) { pos.push(c[0], c[1], c[2]); uv.push(c[3], c[4]); } }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    g = toCreasedNormals(g, 0.5);
  }
  g.computeBoundingBox();
  const s = g.boundingBox.getSize(new T.Vector3());
  g.scale(o.width / Math.max(s.x, 1e-6), o.height / Math.max(s.y, 1e-6), o.depth / Math.max(s.z, 1e-6));
  if (['pyramid', 'prism', 'crystal', 'gem'].includes(kind)) g.computeVertexNormals();
  return clean(g);
}
// Shapes turned around an axis have triangles with no area at the poles; printing needs them gone.
function clean(source) {
  const g = source.index ? source.toNonIndexed() : source, p = g.attributes.position, keep = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-10) keep.push(i, i + 1, i + 2); }
  const out = new T.BufferGeometry();
  for (const [k, at] of Object.entries(g.attributes)) { const v = new Float32Array(keep.length * at.itemSize); keep.forEach((i, j) => { for (let n = 0; n < at.itemSize; n++) v[j * at.itemSize + n] = at.array[i * at.itemSize + n]; }); out.setAttribute(k, new T.BufferAttribute(v, at.itemSize)); }
  return out;
}
