// The quick search must give exactly what looking at every line gives, or saved puffy lettering would change shape.
import test from 'node:test'; import assert from 'node:assert/strict'; import { nearestLine } from '../Source/reshape.js';
const every = (lines) => (x, y) => { let best = Infinity, bx = 0, by = 0; for (let i = 0; i < lines.length; i += 5) { const s = Math.max(0, Math.min(1, ((x - lines[i]) * lines[i + 2] + (y - lines[i + 1]) * lines[i + 3]) / lines[i + 4])), dx = x - lines[i] - lines[i + 2] * s, dy = y - lines[i + 1] - lines[i + 3] * s, d = dx * dx + dy * dy; if (d < best) { best = d; bx = dx; by = dy; } } const d = Math.sqrt(best); return { d, x: d > 1e-6 ? bx / d : 0, y: d > 1e-6 ? by / d : 0 }; };
const ring = (points) => points.flatMap(([x, y], i) => { const [a, b] = points[(i + 1) % points.length], dx = a - x, dy = b - y; return dx * dx + dy * dy > 1e-12 ? [x, y, dx, dy, dx * dx + dy * dy] : []; });
let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
test('the quick search matches looking at every line', () => {
  const round = Array.from({ length: 90 }, (_, i) => [40 * Math.cos(i / 90 * 2 * Math.PI) * (1 + .3 * Math.sin(i)), 25 * Math.sin(i / 90 * 2 * Math.PI)]);
  for (const lines of [ring([[0, 0], [100, 0], [100, 40], [0, 40]]), ring(round), [...ring(round), ...ring([[300, 2], [301, 2], [301, 90]])], ring([[0, 0], [500, 0], [500, .01]]), ring([[5, 5], [5, 60]])]) {
    const quick = nearestLine(lines), slow = every(lines);
    for (let n = 0; n < 4000; n++) { const x = random() * 700 - 150, y = random() * 200 - 60; assert.deepEqual(quick(x, y), slow(x, y)); }
    for (let x = -10; x <= 110; x += 5) for (let y = -10; y <= 50; y += 5) assert.deepEqual(quick(x, y), slow(x, y));
  }
});
