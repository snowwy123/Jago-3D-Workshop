import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { forms, formGeometry } from '../Source/forms.js';
import { outlines, readyOutline } from '../Source/outlines.js';
import { reshape, balloon, normaliseReshape, reshapes } from '../Source/reshape.js';
import { readTypeface, safeTypeface } from '../Source/typeface.js';
import { finishes } from '../Source/finishes.js';

function closed(g) {
  const p = g.attributes.position, index = g.index, edges = new Map(), n = index ? index.count : p.count, key = (i) => { const j = index ? index.getX(i) : i; return [p.getX(j), p.getY(j), p.getZ(j)].map((v) => Math.round(v * 1e4)).join(','); };
  let volume = 0;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < n; i += 3) {
    const k = [key(i), key(i + 1), key(i + 2)];
    if (k[0] === k[1] || k[1] === k[2] || k[2] === k[0]) continue;
    for (let j = 0; j < 3; j++) { const e = k[j] < k[(j + 1) % 3] ? k[j] + '|' + k[(j + 1) % 3] : k[(j + 1) % 3] + '|' + k[j]; edges.set(e, (edges.get(e) || 0) + (k[j] < k[(j + 1) % 3] ? 1 : -1)); }
    const at = (v, q) => v.fromBufferAttribute(p, index ? index.getX(q) : q);
    volume += at(a, i).dot(at(b, i + 1).cross(at(c, i + 2))) / 6;
  }
  return { open: [...edges.values()].filter(Boolean).length, volume, triangles: n / 3 };
}
const sizes = (key) => ({ form: key, width: forms[key][1], height: forms[key][2], depth: forms[key][3] });
for (const key of Object.keys(forms)) test(`${forms[key][0]} is a closed solid, before and after reshaping`, () => {
  const plain = closed(formGeometry(sizes(key)));
  assert.equal(plain.open, 0); assert.ok(plain.volume > 0, 'faces point outwards'); assert.ok(plain.triangles < 60000);
  const bent = closed(reshape(formGeometry(sizes(key)), normaliseReshape({ warpTwist: 60, warpTaper: 30, warpBend: 40, warpBendWay: 'lean', warpRough: 15 })));
  assert.equal(bent.open, 0); assert.ok(bent.volume > 0); assert.ok(bent.triangles < 80000, String(bent.triangles));
});
for (const [key, name] of outlines.slice(5)) test(`${name} puffs up into a closed balloon`, () => {
  const g = balloon([readyOutline(key, 80, 80)], { depth: 24 }), r = closed(g);
  assert.equal(r.open, 0); assert.ok(r.volume > 0); assert.ok(r.triangles < 90000, String(r.triangles));
  g.computeBoundingBox(); assert.ok(g.boundingBox.max.z > 11 && g.boundingBox.max.z < 12.1);
});
test('reshape settings are limited and optional', () => {
  assert.deepEqual(Object.keys(reshapes).map((k) => normaliseReshape({})[k]), [0, 0, 0, 0, 0, 5, 0]);
  assert.equal(normaliseReshape({ warpTwist: 1e9 }).warpTwist, 720);
  assert.equal(new Set(finishes.map(([k]) => k)).size, finishes.length);
});
test('typefaces are read from font files and checked when a project opens', () => {
  const b = fs.readFileSync(new URL('../Source/Type/Cinzel.ttf', import.meta.url)), face = readTypeface(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), 'Mine');
  assert.ok(face.glyphs.A.o.startsWith('m') && face.glyphs.A.ha > 200);
  assert.deepEqual(Object.keys(safeTypeface(face).glyphs), Object.keys(face.glyphs));
  assert.throws(() => safeTypeface({ glyphs: { A: { ha: 1, o: 'm 0 0 <script>' } } }), /Unsupported/);
  assert.throws(() => readTypeface(new ArrayBuffer(200)), /TrueType/);
});
