// SPDX-License-Identifier: MIT
// Ready-made cut-out silhouettes. Each returns shapes in a 1 x 1 box standing on y = 0.
import * as T from 'three';
export const outlines = [['arch', 'Hill'], ['circle', 'Ellipse'], ['star', 'Star'], ['leaf', 'Leaf'], ['rectangle', 'Rectangle'],
  ['heart', 'Heart'], ['cloud', 'Cloud'], ['moon', 'Moon'], ['bolt', 'Lightning'], ['flower', 'Flower'], ['burst', 'Burst'], ['drop', 'Drop'], ['cross', 'Plus'], ['ring', 'Flat ring'], ['gear', 'Gear'], ['hexagon', 'Hexagon'], ['triangle', 'Triangle'], ['arrow', 'Arrow'], ['bubble', 'Speech bubble'], ['ribbon', 'Ribbon banner'], ['crown', 'Crown'], ['tree', 'Pine tree'], ['house', 'House'], ['mushroom', 'Mushroom'], ['bottle', 'Bottle'],
  ['daisy', 'Daisy'], ['clover', 'Clover'], ['puffs', 'Fluffy cloud'], ['sparkle', 'Sparkle'], ['snowflake', 'Snowflake'], ['banner', 'Folded banner'], ['shield', 'Shield'], ['pin', 'Map pin'], ['fish', 'Fish'], ['cat', 'Cat'], ['bird', 'Bird'], ['butterfly', 'Butterfly']];
const TAU = Math.PI * 2;
const poly = (points) => { const s = new T.Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const polar = (n, radius, turn = Math.PI / 2) => poly([...Array(n)].map((_, i) => { const a = turn + (i / n) * TAU, r = radius(i); return [Math.cos(a) * r, 0.5 + Math.sin(a) * r]; }));
const hole = (s, r, x = 0, y = 0.5) => { const p = new T.Path(); p.absellipse(x, y, r, r, 0, TAU, true); s.holes.push(p); return s; };
const drawn = (start, ...steps) => { const s = new T.Shape(); s.moveTo(...start); for (const p of steps) p.length === 2 ? s.lineTo(...p) : p.length === 4 ? s.quadraticCurveTo(...p) : s.bezierCurveTo(...p); s.closePath(); return s; };
// The outside edge of overlapping circles seen from one point, then sized to the box.
const blobs = (circles, cx, cy, floor = -9, n = 168) => { const pts = [...Array(n)].map((_, i) => { const a = -Math.PI / 2 + (i / n) * TAU, x = Math.cos(a), y = Math.sin(a); let far = 0; for (const [u, v, r] of circles) { const b = (u - cx) * x + (v - cy) * y, c = (u - cx) ** 2 + (v - cy) ** 2 - r * r, q = b * b - c; if (q >= 0) far = Math.max(far, b + Math.sqrt(q)); } if (y < 0) far = Math.min(far, (floor - cy) / y); return [cx + x * far, cy + y * far]; }); return boxed(pts); };
const boxed = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0; return poly(pts.map(([x, y]) => [(x - x0) / w - 0.5, (y - y0) / h])); };
const mirrored = (half) => boxed([...half, ...half.slice().reverse().filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y])]);
const curve = (s, n = 10) => s.getPoints(n).map((p) => [p.x, p.y]);
const make = {
  daisy: () => hole(polar(200, (i) => 0.24 + 0.26 * Math.pow(Math.abs(Math.cos((i / 200) * TAU * 4)), 0.55)), 0.1),
  clover: () => { const stem = [], leaves = [0, 1, 2].flatMap((k) => { const a = Math.PI / 2 + (k * TAU) / 3, x = Math.cos(a), y = Math.sin(a); return [[x * 0.26 - y * 0.11, 0.62 + y * 0.26 + x * 0.11, 0.155], [x * 0.26 + y * 0.11, 0.62 + y * 0.26 - x * 0.11, 0.155], [x * 0.13, 0.62 + y * 0.13, 0.13]]; }); for (let i = 0; i < 14; i++) stem.push([0.05 * Math.sin(i * 0.12), 0.62 - i * 0.045, 0.032]); return blobs([...leaves, ...stem], 0, 0.62, -9, 240); },
  puffs: () => blobs([[-0.33, 0.2, 0.2], [-0.16, 0.42, 0.23], [0.1, 0.5, 0.27], [0.33, 0.3, 0.2], [0.42, 0.15, 0.15], [-0.17, 0.14, 0.2], [0, 0.14, 0.2], [0.17, 0.14, 0.2], [0.29, 0.12, 0.17]], 0.02, 0.22, 0),
  sparkle: () => { const pts = []; for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4 + Math.PI / 2, b = a + TAU / 4, tip = [Math.cos(a) * 0.5, Math.sin(a) * 0.5], next = [Math.cos(b) * 0.5, Math.sin(b) * 0.5]; for (let i = 0; i < 14; i++) { const u = i / 14, v = 1 - u, c = 0.12; pts.push([v * v * tip[0] + u * u * next[0] + 2 * u * v * c * (tip[0] + next[0]) * 0.5, 0.5 + v * v * tip[1] + u * u * next[1] + 2 * u * v * c * (tip[1] + next[1]) * 0.5]); } } return poly(pts); },
  snowflake: () => { const w = 0.034, pts = [], arm = (u, side) => [[u, side * w], [u + 0.06, side * (w + 0.104)], [u + 0.116, side * (w + 0.088)], [u + 0.072, side * w]]; const one = [[w * 1.732, -w], ...arm(0.19, -1), ...arm(0.315, -1), [0.48, -w], [0.5, 0], [0.48, w], ...arm(0.315, 1).reverse(), ...arm(0.19, 1).reverse()]; for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + (k * TAU) / 6; for (const [u, v] of one) pts.push([u * Math.cos(a) - v * Math.sin(a), 0.5 + u * Math.sin(a) + v * Math.cos(a)]); } return boxed(pts); },
  banner: () => { const s = new T.Shape(); s.moveTo(-0.34, 0.2); s.quadraticCurveTo(0, 0.38, 0.34, 0.2); s.lineTo(0.34, 0.06); s.lineTo(0.5, 0.0); s.lineTo(0.43, 0.24); s.lineTo(0.5, 0.52); s.lineTo(0.34, 0.6); s.lineTo(0.34, 0.72); s.quadraticCurveTo(0, 0.9, -0.34, 0.72); s.lineTo(-0.34, 0.6); s.lineTo(-0.5, 0.52); s.lineTo(-0.43, 0.24); s.lineTo(-0.5, 0); s.lineTo(-0.34, 0.06); s.closePath(); return boxed(curve(s, 16).slice(0, -1)); },
  shield: () => drawn([0, 0], [0.3, 0.14, 0.46, 0.36, 0.46, 0.66], [0.46, 0.88], [0.3, 0.87, 0.12, 0.9, 0, 1], [-0.12, 0.9, -0.3, 0.87, -0.46, 0.88], [-0.46, 0.66], [-0.46, 0.36, -0.3, 0.14, 0, 0]),
  pin: () => hole(drawn([0, 0], [0.1, 0.24, 0.36, 0.42, 0.36, 0.66], [0.36, 0.86, 0.2, 1, 0, 1], [-0.2, 1, -0.36, 0.86, -0.36, 0.66], [-0.36, 0.42, -0.1, 0.24, 0, 0]), 0.14, 0, 0.66),
  fish: () => hole(drawn([-0.5, 0.52], [-0.4, 0.78, -0.12, 0.92, 0.08, 0.82], [0.18, 0.77, 0.24, 0.68, 0.3, 0.62], [0.36, 0.74, 0.44, 0.84, 0.5, 0.86], [0.44, 0.66, 0.44, 0.38, 0.5, 0.18], [0.44, 0.2, 0.36, 0.3, 0.3, 0.42], [0.24, 0.36, 0.18, 0.27, 0.08, 0.22], [-0.12, 0.12, -0.4, 0.26, -0.5, 0.52]), 0.035, -0.29, 0.58),
  cat: () => drawn([0, 0], [0.2, 0, 0.4, 0.1, 0.44, 0.32], [0.48, 0.5, 0.46, 0.8, 0.45, 1], [0.36, 0.95, 0.26, 0.86, 0.2, 0.78], [0.08, 0.82, -0.08, 0.82, -0.2, 0.78], [-0.26, 0.86, -0.36, 0.95, -0.45, 1], [-0.46, 0.8, -0.48, 0.5, -0.44, 0.32], [-0.4, 0.1, -0.2, 0, 0, 0]),
  bird: () => hole(drawn([-0.5, 0.66], [-0.38, 0.74], [-0.36, 0.9, -0.2, 0.98, -0.08, 0.9], [0.0, 0.84, 0.02, 0.74, 0.08, 0.7], [0.22, 0.66, 0.34, 0.58, 0.5, 0.62], [0.42, 0.5, 0.36, 0.42, 0.28, 0.36], [0.2, 0.2, 0.02, 0.12, -0.12, 0.18], [-0.3, 0.26, -0.4, 0.42, -0.38, 0.6]), 0.03, -0.2, 0.78),
  butterfly: () => mirrored([[0, 0.2], ...curve(drawn([0.03, 0.22], [0.1, 0.02, 0.3, -0.04, 0.36, 0.12], [0.4, 0.26, 0.3, 0.4, 0.2, 0.44], [0.42, 0.46, 0.54, 0.72, 0.48, 0.92], [0.44, 1.04, 0.18, 0.92, 0.05, 0.62])).filter(([x], i, all) => i < all.length - 1), [0.05, 0.62], [0.035, 0.76], [0, 0.79]]),
  heart: () => drawn([0, 0], [-0.16, 0.16, -0.5, 0.38, -0.5, 0.68], [-0.5, 0.86, -0.38, 1, -0.23, 1], [-0.12, 1, -0.04, 0.93, 0, 0.84], [0.04, 0.93, 0.12, 1, 0.23, 1], [0.38, 1, 0.5, 0.86, 0.5, 0.68], [0.5, 0.38, 0.16, 0.16, 0, 0]),
  cloud: () => drawn([-0.32, 0], [-0.44, 0, -0.5, 0.12, -0.5, 0.25], [-0.5, 0.42, -0.42, 0.52, -0.31, 0.53], [-0.32, 0.8, -0.18, 1, 0, 1], [0.14, 1, 0.23, 0.88, 0.26, 0.7], [0.4, 0.74, 0.5, 0.56, 0.5, 0.36], [0.5, 0.14, 0.42, 0, 0.3, 0]),
  moon: () => drawn([0.2, 0.96], [-0.2, 1.06, -0.5, 0.8, -0.5, 0.5], [-0.5, 0.2, -0.2, -0.06, 0.2, 0.04], [0, 0.12, -0.13, 0.3, -0.13, 0.5], [-0.13, 0.7, 0, 0.88, 0.2, 0.96]),
  bolt: () => poly([[0.06, 1], [-0.34, 0.44], [-0.05, 0.44], [-0.16, 0], [0.34, 0.6], [0.06, 0.6], [0.26, 1]]),
  flower: () => hole(polar(96, (i) => 0.37 + 0.13 * Math.cos((i / 96) * TAU * 6)), 0.11),
  burst: () => polar(32, (i) => (i % 2 ? 0.37 : 0.5)),
  drop: () => drawn([0, 1], [-0.1, 0.78, -0.38, 0.56, -0.38, 0.34], [-0.38, 0.14, -0.2, 0, 0, 0], [0.2, 0, 0.38, 0.14, 0.38, 0.34], [0.38, 0.56, 0.1, 0.78, 0, 1]),
  cross: () => poly([[-0.17, 0], [0.17, 0], [0.17, 0.33], [0.5, 0.33], [0.5, 0.67], [0.17, 0.67], [0.17, 1], [-0.17, 1], [-0.17, 0.67], [-0.5, 0.67], [-0.5, 0.33], [-0.17, 0.33]]),
  ring: () => { const s = new T.Shape(); s.absellipse(0, 0.5, 0.5, 0.5, 0, TAU); return hole(s, 0.32); },
  gear: () => { const pts = []; for (let i = 0; i < 12; i++) for (const [d, r] of [[-0.32, 0.38], [-0.2, 0.5], [0.2, 0.5], [0.32, 0.38]]) { const a = ((i + d) / 12) * TAU; pts.push([Math.cos(a) * r, 0.5 + Math.sin(a) * r]); } return hole(poly(pts), 0.16); },
  hexagon: () => polar(6, () => 0.5, 0),
  triangle: () => poly([[-0.5, 0], [0.5, 0], [0, 1]]),
  arrow: () => poly([[-0.5, 0.34], [0.05, 0.34], [0.05, 0.08], [0.5, 0.5], [0.05, 0.92], [0.05, 0.66], [-0.5, 0.66]]),
  bubble: () => drawn([-0.36, 0.24], [-0.45, 0.24, -0.5, 0.31, -0.5, 0.4], [-0.5, 0.84], [-0.5, 0.94, -0.44, 1, -0.35, 1], [0.35, 1], [0.44, 1, 0.5, 0.94, 0.5, 0.84], [0.5, 0.4], [0.5, 0.31, 0.45, 0.24, 0.36, 0.24], [-0.04, 0.24], [-0.26, 0], [-0.22, 0.24]),
  ribbon: () => poly([[-0.5, 0.1], [-0.4, 0.42], [-0.5, 0.74], [-0.3, 0.74], [-0.3, 0.9], [0.3, 0.9], [0.3, 0.74], [0.5, 0.74], [0.4, 0.42], [0.5, 0.1], [0.24, 0.1], [0.24, 0.26], [-0.24, 0.26], [-0.24, 0.1]]),
  crown: () => poly([[-0.42, 0], [0.42, 0], [0.5, 0.86], [0.23, 0.46], [0, 1], [-0.23, 0.46], [-0.5, 0.86]]),
  tree: () => poly([[-0.07, 0], [0.07, 0], [0.07, 0.15], [0.42, 0.15], [0.2, 0.43], [0.32, 0.43], [0.13, 0.7], [0.21, 0.7], [0, 1], [-0.21, 0.7], [-0.13, 0.7], [-0.32, 0.43], [-0.2, 0.43], [-0.42, 0.15], [-0.07, 0.15]]),
  house: () => { const s = poly([[-0.38, 0], [0.38, 0], [0.38, 0.55], [0.5, 0.55], [0.27, 0.77], [0.27, 0.95], [0.15, 0.95], [0.15, 0.88], [0, 1], [-0.5, 0.55], [-0.38, 0.55]]); const w = new T.Path(); [[0.08, 0.28], [0.08, 0.46], [0.26, 0.46], [0.26, 0.28]].forEach(([x, y], i) => (i ? w.lineTo(x, y) : w.moveTo(x, y))); w.closePath(); s.holes.push(w); return s; },
  mushroom: () => drawn([-0.15, 0], [0.15, 0], [0.2, 0.18, 0.13, 0.3, 0.14, 0.42], [0.42, 0.42], [0.52, 0.42, 0.52, 0.56, 0.46, 0.68], [0.36, 0.88, 0.18, 1, 0, 1], [-0.18, 1, -0.36, 0.88, -0.46, 0.68], [-0.52, 0.56, -0.52, 0.42, -0.42, 0.42], [-0.14, 0.42], [-0.13, 0.3, -0.2, 0.18, -0.15, 0]),
  bottle: () => drawn([-0.26, 0], [0.26, 0], [0.3, 0, 0.3, 0.04], [0.3, 0.5], [0.3, 0.61, 0.1, 0.68, 0.1, 0.82], [0.1, 1], [-0.1, 1], [-0.1, 0.82], [-0.1, 0.68, -0.3, 0.61, -0.3, 0.5], [-0.3, 0.04], [-0.3, 0, -0.26, 0])
};
export function readyOutline(kind, width, height) {
  const source = make[kind]?.();
  if (!source) return null;
  // Built from points so the silhouette can be sized without redrawing its curves.
  const fit = (path, into) => { const pts = path.getPoints(kind === 'flower' ? 1 : 14), same = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-5; pts.filter((q, i) => !(i ? same(q, pts[i - 1]) || same(q, pts[0]) : false)).forEach((p, i) => (i ? into.lineTo(p.x * width, p.y * height) : into.moveTo(p.x * width, p.y * height))); return into; };
  const out = fit(source, new T.Shape());
  for (const h of source.holes) out.holes.push(fit(h, new T.Path()));
  return out;
}
