// Turns the bundled font files into lettering outlines. Run after changing Source/Type.
import fs from 'node:fs';
import { readTypeface } from './typeface.js';
const here = new URL('./Type/', import.meta.url), faces = { bowlby: ['Bowlby One', '../Look/fonts/BowlbyOne-Regular.ttf'], cinzel: ['Cinzel', 'Cinzel.ttf'], rajdhani: ['Rajdhani', 'Rajdhani.ttf'], mono: ['IBM Plex Mono', 'IBMPlexMono-Regular.ttf'] };
const out = {};
for (const [id, [name, file]] of Object.entries(faces)) { const b = fs.readFileSync(new URL(file, here)); out[id] = readTypeface(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), name); console.log(name, Object.keys(out[id].glyphs).length + ' letters', Math.round(JSON.stringify(out[id]).length / 1024) + ' KB'); }
fs.writeFileSync(new URL('./typefaces.json', import.meta.url), JSON.stringify(out));
