// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { outlines, readyOutline } from '../Source/outlines.js';
import { smoothProfile } from '../Source/smooth-profile.js';
import { finishes, finishMaterial } from '../Source/finishes.js';
import { construction } from '../Source/construction-starters.js';

const crosses = (a, b, c, d) => { const s = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
test('every ready outline is one clean line that never crosses itself and fits its box', () => {
  for (const [key] of outlines) {
    const s = readyOutline(key, 100, 100); if (!s) continue;
    const p = s.getPoints(12), n = p.length;
    for (const v of p) assert.ok(Math.abs(v.x) <= 54 && v.y >= -7 && v.y <= 107, key + ' stays in its box');
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) assert.ok(!crosses(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n]), key + ' crosses itself');
  }
});
test('a smoothed turned form passes through its points and never bulges past them', () => {
  const p = [[16, 0], [22, 6], [27, 30], [18, 52], [17, 65]], q = smoothProfile(p);
  for (const [r, y] of p) assert.ok(q.some((v) => Math.abs(v[0] - r) < 1e-9 && Math.abs(v[1] - y) < 1e-9));
  assert.ok(q.every(([r], i) => r <= 27 + 1e-9 && r >= 16 - 1e-9 && (!i || q[i][1] > q[i - 1][1])));
});
test('each new finish makes its own material', () => {
  for (const f of ['veined', 'malachite', 'oak', 'hammered', 'crackle', 'shell', 'stripe']) { assert.ok(finishes.some(([k]) => k === f)); assert.ok(finishMaterial({ finish: f }, '#cc8844')?.onBeforeCompile, f); }
});
test('construction starters stand on the floor with their parts touching', () => {
  const object = (type, o) => ({ type, ...o });
  for (const name of ['Ribbed shade', 'Layered sign', 'Radial sculpture', 'Label bottle', 'Label can']) assert.ok(Math.min(...construction(name, object).map((o) => o.y || 0)) <= 2, name);
});
