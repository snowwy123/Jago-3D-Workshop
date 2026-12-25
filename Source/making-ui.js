// SPDX-License-Identifier: MIT
// Pictured choices for solids, outlines and finishes, plus lettering and reshaping controls.
import pictures from './pictures.json';
import { forms } from './forms.js';
import { outlines } from './outlines.js';
import { finishes, suggested } from './finishes.js';
import { reshapes, bends, reshaped } from './reshape.js';
import { shapeStarters } from './construction-starters.js';
import { sections, ends } from './sweep.js';
import { typefaces } from './geometry.js';
import { readTypeface } from './typeface.js';

const $ = (id) => document.getElementById(id);
export function grid(label, choices, kind, chosen, pick) {
  const host = document.createElement('div');
  host.className = 'pictureGrid';
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', label);
  for (const [value, name] of choices) {
    const b = document.createElement('button'), text = document.createElement('span');
    b.type = 'button'; b.dataset[kind] = value; b.title = name; text.textContent = name;
    if (pictures[kind + ':' + value]) { const img = new Image(); img.alt = ''; img.src = pictures[kind + ':' + value]; b.append(img); }
    b.append(text);
    if (chosen !== null) b.setAttribute('aria-pressed', String(value === chosen));
    b.onclick = () => pick(value, name, b);
    host.append(b);
  }
  return host;
}
const press = (b) => { for (const o of b.parentElement.children) o.setAttribute('aria-pressed', String(o === b)); };

export function installMaking({ current, getProject, object, commit, setSelection, frameSelection, clearSpot, keepInView, field, selectField, status, openDrawing }) {
  /* The Solids menu: everything you can start from, as pictures. */
  const picker = $('primitivePicker'), basic = $('solidMenu').querySelector('.addGrid'), add = $('addPrimitive');
  picker.closest('label').hidden = add.hidden = true;
  const more = basic.nextElementSibling;
  const place = (key) => {
    const [name, width, height, depth] = forms[key], next = object('form', { form: key, name, width, height, depth, y: getProject().surfaceHeight || 0, bevel: 0 });
    clearSpot(next);
    if (commit(() => getProject().objects.push(next))) { setSelection([next.id], next.id); keepInView(); }
  };
  basic.hidden = true;
  const choices = [...shapeStarters, ['lathe', 'Turned form'], ['sweep', 'Drawn line'], ...Object.entries(forms).map(([k, f]) => ['form-' + k, f[0]])];
  basic.after(grid('Solids', choices, 'solid', null, (value) => {
    if (value === 'lathe') basic.querySelector('[data-add=lathe]').click();
    else if (value === 'sweep') openDrawing('path');
    else if (value.startsWith('form-')) place(value.slice(5));
    else { picker.value = value; add.click(); }
    $('solidMenu').hidePopover?.();
  }));
  if (more?.matches('h3')) more.textContent = 'Ready-made groups';

  const file = document.createElement('input');
  file.type = 'file'; file.accept = '.ttf'; file.hidden = true; document.body.append(file);
  file.onchange = async () => {
    try {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 12000000) throw Error('Use a font under 12 MB.');
      const face = readTypeface(await f.arrayBuffer(), f.name.replace(/\.ttf$/i, '')), id = 'own-' + crypto.randomUUID().slice(0, 8);
      if (commit(() => { const p = getProject(), o = p.objects.find((q) => q.id === current().id); p.typefaces = { ...p.typefaces, [id]: face }; o.typeface = id; })) status(face.familyName + ' is stored in this project.');
    } catch (e) { status(e.message); } finally { file.value = ''; }
  };

  const check = (label, key) => {
    const wrap = document.createElement('label'), input = document.createElement('input');
    wrap.className = 'inline'; input.type = 'checkbox'; input.id = 'obj-' + key; input.checked = !!current()[key];
    input.onchange = () => commit(() => { current()[key] = input.checked; });
    wrap.append(input, label);
    return wrap;
  };
  const pair = (...kids) => { const row = document.createElement('div'); row.className = 'pair'; row.append(...kids); return row; };

  function inspector() {
    const o = current(), body = $('objectPanel').querySelector(':scope > div');
    if (!o || !body) return;
    const head = [...body.querySelectorAll(':scope > h3')].find((h) => h.textContent === 'Construction'), sizes = $('obj-width')?.closest('.pair');
    if (o.type === 'text') {
      const old = $('obj-text'), area = document.createElement('textarea');
      Object.assign(area, { id: 'obj-text', rows: 2, maxLength: 80, value: o.text, spellcheck: false });
      area.onchange = old.onchange; old.parentElement.firstChild.data = 'Lettering'; old.replaceWith(area);
      area.onchange = () => commit(() => { if (current().locked) throw Error('Unlock this object to edit it.'); current().text = area.value; });
      const own = Object.entries(getProject().typefaces || {}).map(([id, f]) => [id, f.familyName + ' · yours']);
      const face = selectField('Typeface', 'typeface', [...typefaces, ...own]), load = document.createElement('button');
      load.type = 'button'; load.textContent = 'Use your own font…'; load.title = 'Choose a .ttf file. Its letters are stored in the project.'; load.onclick = () => file.click();
      area.parentElement.after(face, load, pair(field('Letter gap · %', 'letterGap', 'number', -30, 100, 1), field('Line gap', 'lineGap', 'number', 0.6, 2.5, 0.05)), selectField('Line up', 'textAlign', [['left', 'Left'], ['centre', 'Centre'], ['right', 'Right']]));
    }
    if (o.type === 'shape') {
      const select = $('obj-shape');
      select.replaceChildren(...outlines.map(([v, n]) => new Option(n, v))); select.value = o.shape;
      select.closest('label').hidden = true;
      if (!o.outline && !o.outlineContours) select.closest('label').after(grid('Outline', outlines, 'outline', o.shape, (value, name, b) => { if (commit(() => { const c = current(), was = outlines.find(([k]) => k === c.shape)?.[1]; if (['Cut-out', was].includes(c.name)) c.name = name; c.shape = value; })) press(b); }));
    }
    if (['shape', 'text', 'svg'].includes(o.type)) sizes.after(check('Puffed up, like a balloon', 'puffy'));
    if (o.type === 'form') {
      const f = forms[o.form], rows = [selectField('Form', 'form', Object.entries(forms).map(([k, v]) => [k, v[0]]))];
      rows[0].querySelector('select').onchange = (e) => commit(() => { const c = current(), next = forms[e.target.value]; if (c.name === forms[c.form][0]) c.name = next[0]; c.form = e.target.value; c.formAmount = next[7]; });
      if (f[4]) rows.push(field(f[4], 'formAmount', 'number', f[5], f[6], 1));
      head.after(...rows);
    }
    if (o.type === 'sweep') {
      const redraw = document.createElement('button');
      redraw.type = 'button'; redraw.id = 'editPath'; redraw.textContent = 'Edit drawn line…'; redraw.onclick = () => openDrawing('edit-path');
      head.after(redraw, selectField('Outline', 'sweepSection', sections), field('Thickness · mm', 'sweepWidth', 'number', 0.4, 120, 0.5), selectField('Ends', 'sweepEnds', ends), pair(field('Climb · mm', 'sweepRise', 'number', -300, 300, 1), field('Turn · °', 'sweepTurn', 'number', -1440, 1440, 5)), field('Round the corners · %', 'sweepRound', 'number', 0, 100, 1), check('Join the ends', 'sweepClosed'));
    }
    if (o.type !== 'sheet') {
      const box = document.createElement('details');
      box.id = 'reshapeTools'; box.open = reshaped(o) || ['form', 'text', 'shape'].includes(o.type);
      box.innerHTML = '<summary>Reshape</summary>';
      const f = (key) => field(reshapes[key][0], key, 'number', ...reshapes[key].slice(1)), clear = document.createElement('button');
      clear.type = 'button'; clear.textContent = 'Back to the plain shape'; clear.id = 'reshapeClear';
      clear.onclick = () => commit(() => { for (const key of Object.keys(reshapes)) if (key !== 'warpWaves') current()[key] = 0; });
      box.append(pair(f('warpTwist'), f('warpTaper')), pair(f('warpBend'), f('warpBulge')), selectField('Bend direction', 'warpBendWay', bends), pair(f('warpRipple'), f('warpWaves')), pair(f('warpRough'), field('Variation', 'warpSeed', 'number', 1, 999, 1)), clear);
      body.append(box);
    }
    const finish = $('obj-finish');
    if (finish) {
      finish.replaceChildren(...finishes.map(([v, n]) => new Option(n, v))); finish.value = o.finish;
      finish.onchange = () => commit(() => { const c = current(), tint = suggested[finish.value]; c.finish = finish.value; if (tint) [c.colour, c.edge] = tint; });
      const swatches = grid('Finishes', finishes, 'finish', o.finish, (value, name, b) => { finish.value = value; finish.onchange(); press(b); });
      finish.closest('label').after(swatches);
      finish.closest('label').hidden = true;
    }
  }
  return { inspector };
}
