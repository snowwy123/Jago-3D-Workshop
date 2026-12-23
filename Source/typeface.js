// SPDX-License-Identifier: MIT
// Reads a TrueType font into the outline format the lettering tool uses. Works on bundled
// faces when the studio is built, and on a person's own .ttf while it runs. Nothing is sent anywhere.
const LATIN = [...Array(95)].map((_, i) => i + 32).concat([...Array(96)].map((_, i) => i + 160), [0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026, 0x20ac, 0x152, 0x153, 0x160, 0x161, 0x178, 0x17d, 0x17e]);

export function readTypeface(buffer, name = 'Your typeface', codes = LATIN) {
  const v = new DataView(buffer), tag = (at) => String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3));
  if (buffer.byteLength < 100 || !['\0\x01\0\0', 'true'].includes(tag(0))) throw Error('Choose a TrueType font (.ttf). OpenType .otf outlines cannot be read yet.');
  const tables = {};
  for (let i = 0; i < v.getUint16(4); i++) tables[tag(12 + i * 16)] = v.getUint32(12 + i * 16 + 8);
  for (const need of ['head', 'cmap', 'loca', 'glyf', 'hhea', 'hmtx', 'maxp']) if (!tables[need]) throw Error('This font has no TrueType outlines.');
  const unitsPerEm = v.getUint16(tables.head + 18), long = v.getInt16(tables.head + 50) === 1, metrics = v.getUint16(tables.hhea + 34), glyphCount = v.getUint16(tables.maxp + 4);
  // Every size is rewritten to 1000 units so faces can share spacing rules.
  const k = 1000 / unitsPerEm, r = (n) => Math.round(n * k);
  let sub = 0;
  for (let i = 0, n = v.getUint16(tables.cmap + 2); i < n; i++) {
    const at = tables.cmap + v.getUint32(tables.cmap + 4 + i * 8 + 4), platform = v.getUint16(tables.cmap + 4 + i * 8);
    if (v.getUint16(at) === 4 && (platform === 3 || !sub)) sub = at;
  }
  if (!sub) throw Error('This font has no Unicode letters.');
  const seg = v.getUint16(sub + 6) / 2;
  const glyphFor = (code) => {
    for (let i = 0; i < seg; i++) {
      if (code > v.getUint16(sub + 14 + i * 2)) continue;
      const start = v.getUint16(sub + 16 + seg * 2 + i * 2);
      if (code < start) return 0;
      const delta = v.getInt16(sub + 16 + seg * 4 + i * 2), rangeAt = sub + 16 + seg * 6 + i * 2, range = v.getUint16(rangeAt);
      if (!range) return (code + delta) & 0xffff;
      const g = v.getUint16(rangeAt + range + (code - start) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
  const offset = (g) => tables.glyf + (long ? v.getUint32(tables.loca + g * 4) : v.getUint16(tables.loca + g * 2) * 2);
  const contours = (g, depth = 0) => {
    if (g >= glyphCount || depth > 5) return [];
    let at = offset(g);
    if (at === offset(g + 1)) return [];
    const n = v.getInt16(at);
    at += 10;
    if (n < 0) {
      const out = [];
      for (let flags = 32; flags & 32;) {
        flags = v.getUint16(at);
        const child = v.getUint16(at + 2);
        at += 4;
        let dx, dy, a = 1, b = 0, c = 0, d = 1;
        if (flags & 1) { dx = v.getInt16(at); dy = v.getInt16(at + 2); at += 4; } else { dx = v.getInt8(at); dy = v.getInt8(at + 1); at += 2; }
        if (!(flags & 2)) dx = dy = 0;
        const f = () => { const x = v.getInt16(at) / 16384; at += 2; return x; };
        if (flags & 8) a = d = f(); else if (flags & 64) { a = f(); d = f(); } else if (flags & 128) { a = f(); b = f(); c = f(); d = f(); }
        for (const ring of contours(child, depth + 1)) out.push(ring.map((p) => ({ x: a * p.x + c * p.y + dx, y: b * p.x + d * p.y + dy, on: p.on })));
      }
      return out;
    }
    const ends = [...Array(n)].map((_, i) => v.getUint16(at + i * 2)), total = n ? ends[n - 1] + 1 : 0, flags = [];
    at += n * 2;
    at += 2 + v.getUint16(at);
    while (flags.length < total) { const f = v.getUint8(at++); flags.push(f); if (f & 8) for (let c = v.getUint8(at++); c--;) flags.push(f); }
    const axis = (short, same) => { let value = 0; return flags.map((f) => { if (f & short) { const d = v.getUint8(at++); value += f & same ? d : -d; } else if (!(f & same)) { value += v.getInt16(at); at += 2; } return value; }); };
    const xs = axis(2, 16), ys = axis(4, 32);
    let from = 0;
    return ends.map((end) => { const ring = []; for (let i = from; i <= end; i++) ring.push({ x: xs[i], y: ys[i], on: !!(flags[i] & 1) }); from = end + 1; return ring; });
  };
  const outline = (g) => {
    const out = [];
    for (const ring of contours(g)) {
      if (ring.length < 3) continue;
      const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true }), pts = [];
      ring.forEach((p, i) => { pts.push(p); const next = ring[(i + 1) % ring.length]; if (!p.on && !next.on) pts.push(mid(p, next)); });
      const first = pts.findIndex((p) => p.on);
      if (first < 0) continue;
      const loop = [...pts.slice(first), ...pts.slice(0, first), pts[first]];
      out.push('m', r(loop[0].x), r(loop[0].y));
      for (let i = 1; i < loop.length; i++) {
        if (loop[i].on) out.push('l', r(loop[i].x), r(loop[i].y));
        else { out.push('q', r(loop[i + 1].x), r(loop[i + 1].y), r(loop[i].x), r(loop[i].y)); i++; }
      }
    }
    return out.join(' ');
  };
  const glyphs = {};
  for (const code of codes) {
    const g = glyphFor(code);
    if (!g && code !== 32) continue;
    glyphs[String.fromCharCode(code)] = { ha: r(v.getUint16(tables.hmtx + Math.min(g, metrics - 1) * 4)), o: outline(g) };
  }
  if (!glyphs.A && !glyphs.a) throw Error('This font has no Latin letters.');
  glyphs['?'] ??= { ha: 500, o: '' };
  return { familyName: String(name).slice(0, 80), resolution: 1000, ascender: r(v.getInt16(tables.hhea + 4)), descender: r(v.getInt16(tables.hhea + 6)), boundingBox: { xMin: 0, xMax: 1000, yMin: -200, yMax: 1000 }, underlineThickness: 50, glyphs };
}

// A project carries the typefaces it uses, so it opens the same on any computer.
export function safeTypeface(face) {
  if (!face || typeof face !== 'object' || !face.glyphs || Object.keys(face.glyphs).length > 400) throw Error('Unsupported typeface in this project.');
  const glyphs = {};
  let size = 0;
  for (const [key, g] of Object.entries(face.glyphs)) {
    const o = String(g?.o || '');
    size += o.length;
    if ([...key].length !== 1 || !/^[mlqb\d\s.-]*$/i.test(o) || !Number.isFinite(+g?.ha)) throw Error('Unsupported typeface in this project.');
    glyphs[key] = { ha: +g.ha, o };
  }
  if (size > 1500000) throw Error('This typeface is too detailed to store in a project.');
  return { ...readable(face), glyphs };
}
const readable = (f) => ({ familyName: String(f.familyName || 'Your typeface').slice(0, 80), resolution: 1000, ascender: +f.ascender || 800, descender: +f.descender || -200, boundingBox: { xMin: 0, xMax: 1000, yMin: -200, yMax: 1000 }, underlineThickness: 50 });
