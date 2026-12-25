// SPDX-License-Identifier: MIT
// Combining and moulding solids. Sources stay in the set, hidden behind the result, and every setting can be changed later.
import * as T from 'three';
import workerSource from './print-worker-source.js';
import { normalisePegs, pegShapes, pegAxes, pegLimits } from './pegs.js';
import { mouldTools, mouldWays, mouldDetail, normaliseMould } from './mould.js';

const OPERATIONS = [['union', 'Join shapes'], ['difference', 'Subtract cutters from first'], ['intersection', 'Keep shared overlap']];
const NAMES = { union: 'Joined shapes', difference: 'Cut solid', intersection: 'Shared solid' };

export function installSolids({ getProject, getSelected, current, commit, groups, object, addObject, select, status, pause, grid }) {
  const $ = (id) => document.getElementById(id);
  let worker = null, url = null, rejectPending = null, again = null;
  const section = document.createElement('details');
  section.innerHTML = '<summary>Combine solid shapes</summary><p class="hint">Select two or more unlocked solids. Subtract keeps the first object in the object list and cuts the others from it. Sources remain editable, hidden behind the result.</p><select id="solidOperation" aria-label="Solid operation">' + OPERATIONS.map(([v, n]) => `<option value="${v}">${n}</option>`).join('') + '</select><button id="combineSolids">Make combined object</button><button id="cancelCombine" hidden>Cancel solid operation</button>';
  $('objects').parentElement.append(section);

  function cancel() {
    worker?.terminate(); worker = null;
    if (url) URL.revokeObjectURL(url);
    url = null;
    rejectPending?.(Error('Solid operation cancelled.')); rejectPending = null;
    $('cancelCombine').hidden = true; $('combineSolids').disabled = false;
    document.body.classList.remove('moulding');
  }
  function meshesFor(o) {
    const list = [], root = groups.get(o.id);
    root.updateWorldMatrix(true, true);
    root.traverse((m) => {
      if (!m.isMesh || m.userData.decoration) return;
      const pos = m.geometry.attributes.position, index = m.geometry.index, count = index ? index.count : pos.count, v = new Float32Array(pos.count * 3), t = new Uint32Array(count), at = new T.Vector3();
      for (let i = 0; i < pos.count; i++) v.set(at.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).toArray(), i * 3);
      for (let i = 0; i < count; i++) t[i] = index ? index.getX(i) : i;
      list.push({ vertices: v, triangles: t });
    });
    return list;
  }
  async function run(existing = null, wanted = null) {
    if (worker) { if (existing && wanted) again = [existing.id, wanted]; return; }
    pause();
    const owner = getProject(), target = existing?.id, was = existing?.solidRecipe, ids = was?.sources || owner.objects.filter((o) => getSelected().has(o.id)).map((o) => o.id);
    const mould = wanted ? normaliseMould(wanted) : was?.operation === 'mould' ? was.mould : null, operation = mould ? 'mould' : was?.operation || $('solidOperation').value, sources = ids.map((id) => owner.objects.find((o) => o.id === id)), signature = JSON.stringify(owner.objects);
    let made = false;
    try {
      const need = mould ? mouldTools[mould.tool][1] : 2;
      if (sources.some((o) => !o)) throw Error('A source object has been deleted. Undo, or make this again.');
      if (sources.length < need || sources.some((o) => ['image', 'sheet'].includes(o.type) || (o.locked && !target))) throw Error(need === 2 ? 'Choose at least two unlocked solids. Hold Shift and click to add to a selection.' : 'Choose an unlocked solid first.');
      const parts = sources.map(meshesFor), data = parts.flat(), counts = parts.map((p) => p.length);
      if (data.reduce((n, m) => n + m.triangles.length / 3, 0) > (mould ? 400000 : 150000)) throw Error('These shapes are too detailed. Use a plainer source.');
      url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
      worker = new Worker(url);
      $('cancelCombine').hidden = false; $('combineSolids').disabled = true; document.body.classList.add('moulding');
      status(mould ? mouldTools[mould.tool][0] + '…' : 'Building combined shape locally…');
      const result = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => { worker?.terminate(); reject(Error('That took more than 45 seconds, so it was stopped.')); }, 45000);
        rejectPending = (e) => { clearTimeout(timeout); reject(e); };
        worker.onmessage = (e) => { clearTimeout(timeout); rejectPending = null; e.data.ok ? resolve(e.data) : reject(Error(e.data.error)); };
        worker.onerror = (e) => { clearTimeout(timeout); rejectPending = null; reject(Error(e.message)); };
        worker.postMessage({ meshes: data, join: true, operation, counts, ...(mould ? { mould } : {}) }, data.flatMap((m) => [m.vertices.buffer, m.triangles.buffer]));
      });
      if (owner !== getProject() || JSON.stringify(owner.objects) !== signature) throw Error('The scene changed; the solid result was discarded.');
      const v = Array.from(result.vertices), t = Array.from(result.triangles), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[i + k]); hi[k] = Math.max(hi[k], v[i + k]); }
      const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
      for (let i = 0; i < v.length; i += 3) for (let k = 0; k < 3; k++) v[i + k] = Math.round((v[i + k] - origin[k]) * 1000) / 1000;
      const size = hi.map((h, k) => (mould ? Math.round((h - lo[k]) * 100) / 100 : h - lo[k]));
      made = commit(() => {
        const p = getProject(), first = sources[0], recipe = { sources: ids, operation, ...(mould ? { mould, origin } : {}) }, shape = { vertices: v, triangles: t, width: size[0], height: size[1], depth: size[2], solidRecipe: recipe, visible: true };
        const old = target && p.objects.find((o) => o.id === target);
        if (old && mould && was.origin) {
          // Changing a setting keeps the colour, name and wherever the piece has been moved to.
          const auto = old.name === mouldTools[was.mould.tool][0];
          Object.assign(old, shape, { x: old.x + origin[0] - was.origin[0], y: old.y + origin[1] - was.origin[1], z: old.z + origin[2] - was.origin[2] }, auto ? { name: mouldTools[mould.tool][0] } : {});
        } else {
          const o = object('solid', { name: mould ? mouldTools[mould.tool][0] : NAMES[operation], colour: first.colour, edge: first.edge, finish: first.finish, ...shape, x: origin[0], y: origin[1], z: origin[2] });
          if (old) Object.assign(old, o, { id: target, name: old.name }); else addObject(o);
        }
        for (const id of ids) p.objects.find((o) => o.id === id).visible = false;
      });
      status(mould ? mouldTools[mould.tool][0] + ' ready. Change its settings in Shape, or edit the original.' : 'Combined shape ready. Source objects are kept; use Edit sources to revise and Rebuild to update.');
    } catch (e) { status(e.message); } finally {
      cancel();
      if (again) { const [id, next] = again, o = getProject().objects.find((q) => q.id === id); again = null; if (o) run(o, next); }
    }
    return made;
  }
  $('combineSolids').onclick = () => run();

  // Pegs on one piece, holes in the other. Each half is its own object, and either one's settings change both.
  const half = (p, recipe, role) => p.objects.find((o) => o.solidRecipe?.operation === 'pegs' && o.solidRecipe.role === role && o.solidRecipe.sources.join() === recipe.sources.join());
  async function peg(existing = null, wanted = null) {
    if (worker) return;
    pause();
    const owner = getProject(), was = existing?.solidRecipe, ids = was?.sources || owner.objects.filter((o) => getSelected().has(o.id)).map((o) => o.id), sources = ids.map((id) => owner.objects.find((o) => o.id === id)), signature = JSON.stringify(owner.objects), pegs = normalisePegs(wanted || was?.pegs);
    try {
      if (sources.some((o) => !o)) throw Error('A source object has been deleted. Undo, or make this again.');
      if (sources.length !== 2 || sources.some((o) => ['image', 'sheet'].includes(o.type) || (o.locked && !was))) throw Error('Choose two unlocked solids that touch. Shift+click adds the second.');
      const parts = sources.map(meshesFor), data = parts.flat();
      if (data.reduce((n, m) => n + m.triangles.length / 3, 0) > 150000) throw Error('These shapes are too detailed. Use a plainer source.');
      url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
      worker = new Worker(url);
      $('cancelCombine').hidden = false; $('combineSolids').disabled = $('pegSolids').disabled = true; document.body.classList.add('moulding');
      status('Fitting pegs…');
      const result = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => { worker?.terminate(); reject(Error('That took more than 45 seconds, so it was stopped.')); }, 45000);
        rejectPending = (e) => { clearTimeout(timeout); reject(e); };
        worker.onmessage = (e) => { clearTimeout(timeout); rejectPending = null; e.data.ok ? resolve(e.data) : reject(Error(e.data.error)); };
        worker.onerror = (e) => { clearTimeout(timeout); rejectPending = null; reject(Error(e.message)); };
        worker.postMessage({ meshes: data, join: true, counts: parts.map((p) => p.length), pegs });
      });
      if (owner !== getProject() || JSON.stringify(owner.objects) !== signature) throw Error('The scene changed, so the pegs were left out.');
      const made = [];
      commit(() => {
        const p = getProject();
        result.pieces.forEach((piece, role) => {
          const v = Array.from(piece.vertices), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
          for (let i = 0; i < v.length; i++) { lo[i % 3] = Math.min(lo[i % 3], v[i]); hi[i % 3] = Math.max(hi[i % 3], v[i]); }
          const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
          for (let i = 0; i < v.length; i++) v[i] = Math.round((v[i] - origin[i % 3]) * 10000) / 10000;
          const from = sources[role], old = was && half(p, was, role), recipe = { sources: ids, operation: 'pegs', pegs, role, origin, along: result.axis, up: result.up, apart: !!old?.solidRecipe.apart };
          const shape = { vertices: v, triangles: Array.from(piece.triangles), width: hi[0] - lo[0], height: hi[1] - lo[1], depth: hi[2] - lo[2], solidRecipe: recipe, visible: true };
          if (old) { const o0 = old.solidRecipe.origin; Object.assign(old, shape, { x: old.x + origin[0] - o0[0], y: old.y + origin[1] - o0[1], z: old.z + origin[2] - o0[2] }); made.push(old.id); }
          else { const o = object('solid', { name: from.name + ((role === 1) !== pegs.swap ? ' · holes' : ' · pegs'), colour: from.colour, edge: from.edge, finish: from.finish, ...shape, x: origin[0], y: origin[1], z: origin[2] }); addObject(o); made.push(o.id); }
        });
        for (const id of ids) p.objects.find((o) => o.id === id).visible = false;
      });
      if (!was) select(made[0]);
      status(result.count + (result.count === 1 ? ' peg' : ' pegs') + ' fitted' + (result.count < pegs.count ? '; there was no room for more' : '') + '. Slide them apart in Shape to look.');
      return true;
    } catch (e) { status(e.message); return false; } finally { cancel(); $('pegSolids').disabled = false; }
  }
  const pegBox = document.createElement('div');
  pegBox.innerHTML = '<h3>Print in two, push together</h3><p class="hint">Select two solids that touch. One gets pegs and the other gets matching holes, with a gap so they fit off the printer.</p><button type="button" id="pegSolids">Peg two pieces together</button>';
  section.append(pegBox);
  $('pegSolids').onclick = () => { $('solidOpsMenu').hidePopover?.(); peg(); };
  function pegPanel(o) {
    const r = o.solidRecipe, m = r.pegs, s = document.createElement('section'), h = document.createElement('h3'), change = (key, value) => peg(current(), { ...current().solidRecipe.pegs, [key]: value });
    s.id = 'pegPanel'; h.textContent = 'Pegs and holes'; s.append(h);
    const choice = (label, key, options) => { const l = document.createElement('label'), pick = document.createElement('select'); pick.id = 'peg-' + key; pick.append(...options.map(([v, n]) => new Option(n, v))); pick.value = m[key]; pick.onchange = () => change(key, pick.value); l.append(label, pick); return l; };
    const box = (label, key) => { const l = document.createElement('label'), i = document.createElement('input'), [min, max, step] = pegLimits[key]; Object.assign(i, { type: 'number', min, max, step, value: m[key], id: 'peg-' + key }); i.onchange = () => change(key, +i.value); l.append(label, i); return l; };
    const row = document.createElement('div'); row.className = 'pair';
    row.append(button('pegApart', r.apart ? 'Push together' : 'Slide apart', () => commit(() => {
      const p = getProject(), way = r.apart ? -1 : 1, other = half(p, r, 1);
      other[r.along] += way * r.up * (m.depth + 15);
      for (const role of [0, 1]) { const x = half(p, r, role); if (x) x.solidRecipe.apart = !r.apart; }
    })), button('pegSwap', 'Swap pegs and holes', () => change('swap', !m.swap)));
    const row2 = document.createElement('div'); row2.className = 'pair';
    row2.append(button('editSolidSources', 'Edit originals', () => editSources(o)), button('rebuildSolid', 'Update', () => peg(current())));
    s.append(box('Pegs', 'count'), box('Across · mm', 'width'), box('Length · mm', 'depth'), box('Gap all round · mm', 'gap'), choice('Shape', 'shape', pegShapes), choice('They push together', 'axis', pegAxes), row, row2);
    return s;
  }
  $('cancelCombine').onclick = cancel;

  /* The Mould menu: every tool as a picture. */
  const menu = $('mouldMenu'), note = document.createElement('p');
  note.className = 'hint'; note.id = 'mouldNote';
  const cards = (tools) => grid('Mould', tools.map((k) => [k, mouldTools[k][0]]), 'mould', null, (tool) => { menu.hidePopover?.(); run(null, { tool }); });
  const keys = Object.keys(mouldTools), one = cards(keys.filter((k) => mouldTools[k][1] === 1)), two = cards(keys.filter((k) => mouldTools[k][1] === 2)), title = (text) => { const h = document.createElement('h3'); h.textContent = text; return h; };
  menu.append(note, title('Rework a shape'), one, title('Blend two or more'), two);
  for (const b of menu.querySelectorAll('[data-mould]')) b.title = mouldTools[b.dataset.mould][2];
  menu.addEventListener('beforetoggle', () => {
    const n = getProject().objects.filter((o) => getSelected().has(o.id) && !['image', 'sheet'].includes(o.type)).length;
    note.textContent = n ? n + (n > 1 ? ' solids' : ' solid') + ' selected. The original is kept behind the result.' : 'Select a solid first. Shift+click adds another.';
    for (const b of menu.querySelectorAll('[data-mould]')) b.disabled = n < mouldTools[b.dataset.mould][1];
  });

  const button = (id, text, act) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = text; b.onclick = act; return b; };
  function editSources(o) {
    const ids = o.solidRecipe.sources;
    commit(() => { const p = getProject(); p.objects.find((v) => v.id === o.id).visible = false; if (o.solidRecipe.operation === 'pegs') for (const role of [0, 1]) { const x = half(p, o.solidRecipe, role); if (x) x.visible = false; } for (const id of ids) { const part = p.objects.find((v) => v.id === id); if (part) part.visible = true; } });
    select(ids[0]);
  }
  function mouldPanel(o) {
    const m = o.solidRecipe.mould, [name, , about, settings] = mouldTools[m.tool], s = document.createElement('section'), h = document.createElement('h3'), p = document.createElement('p');
    s.id = 'mouldPanel'; h.textContent = name; p.className = 'hint'; p.textContent = about;
    const change = (key, value) => run(current(), { ...current().solidRecipe.mould, [key]: value });
    const choice = (label, key, options) => { const l = document.createElement('label'), pick = document.createElement('select'); pick.id = 'mould-' + key; pick.append(...options.map(([v, n]) => new Option(n, v))); pick.value = m[key]; pick.onchange = () => change(key, pick.value); l.append(label, pick); return l; };
    s.append(h, p);
    if (mouldWays[m.tool]) s.append(choice(m.tool === 'lattice' ? 'Structure' : 'Pattern', 'way', mouldWays[m.tool]));
    for (const [key, label, min, max, step] of settings) {
      const l = document.createElement('label'), box = document.createElement('input');
      Object.assign(box, { type: 'number', min, max, step, value: m[key], id: 'mould-' + key });
      box.onchange = () => change(key, +box.value);
      l.append(label, box); s.append(l);
    }
    const row = document.createElement('div'); row.className = 'pair';
    row.append(button('editSolidSources', o.solidRecipe.sources.length > 1 ? 'Edit originals' : 'Edit original', () => editSources(o)), button('rebuildSolid', 'Update', () => run(current())));
    s.append(choice('Detail', 'detail', mouldDetail), row);
    return s;
  }
  function inspector() {
    const o = current();
    if (!o?.solidRecipe) return;
    const body = $('objectPanel').querySelector(':scope > div');
    if (o.solidRecipe.operation === 'pegs') { body.prepend(pegPanel(o)); return; }
    if (o.solidRecipe.operation === 'mould') { body.prepend(mouldPanel(o)); return; }
    const s = document.createElement('section'), text = document.createElement('p');
    text.className = 'hint';
    text.textContent = 'Saved operation: ' + o.solidRecipe.operation + ' · ' + o.solidRecipe.sources.length + ' editable source objects. Rebuild explicitly after editing sources; manual result transforms reset on rebuild.';
    s.append(text, button('editSolidSources', 'Edit sources', () => editSources(o)), button('rebuildSolid', 'Rebuild from sources', () => run(current())));
    body.prepend(s);
  }
  return { inspector, run, cancel };
}
