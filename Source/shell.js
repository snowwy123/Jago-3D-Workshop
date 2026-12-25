/* SPDX-License-Identifier: MIT · The page around the workshop: rail, object list, desks, menus and Find */
'use strict';
// Runs after the app, once every module has added its controls. It arranges them and keeps no second copy of a setting.
window.workshopShell = (() => {
const $ = (id) => document.getElementById(id), body = document.body, all = JagoLook.all;
const button = (text, run) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = text; b.onclick = run; return b; };
const icon = (b, name, art) => { b.title ||= b.textContent; b.setAttribute('aria-label', name); b.innerHTML = JagoLook.icon(art); };
const railItem = (b, name, art) => { b.title ||= b.textContent.replace('…', ''); b.className = ''; b.innerHTML = JagoLook.icon(art) + '<span>' + name + '</span>'; return b; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const closest = (id, q) => $(id).closest(q);

/* ---------- Menus built from what the modules add ---------- */
$('sheetMenu').append(...$('sheetShelf').childNodes);
$('sheetShelf').remove();
$('importSurface').parentElement.after($('surfaceDestination'));
$('draw').after(railItem($('creations'), 'Creations', '<path d="M12 20 4.500 12.500a4.500 4.500 0 0 1 7.500-5 4.500 4.500 0 0 1 7.500 5z"/>'));
$('rail').querySelector('[popovertarget=studyMenu]').after($('creations'));
const looks = $('lookShelf'), combine = closest('solidOperation', 'details');
$('lookMenu').append(...looks.childNodes);
looks.remove();
$('lookMenu').querySelector('summary').outerHTML = '<h2>Looks for the whole set</h2>';
// Looks you save belong with the looks you can apply.
$('lookMenu').append(closest('lookName', 'details'));
$('solidOpsMenu').append(...combine.childNodes);
combine.remove();
$('solidOpsMenu').querySelector('summary').outerHTML = '<h2>Combine solids</h2>';
// Studies are read when the menu opens, so the list always matches the app.
$('studyMenu').addEventListener('beforetoggle', () => {
  all('button', $('studyMenu')).forEach((b) => b.remove());
  for (const o of $('examples').options) if (o.value) { const b = button(o.textContent, () => JagoLook.choose($('examples'), o.value)); b.className = ''; const src = JagoWorkshop.pictures['study:' + o.value]; if (src) { const [title, rest] = o.textContent.split(' · '), img = new Image(), small = document.createElement('small'); img.alt = ''; img.src = src; small.textContent = rest || ''; b.replaceChildren(img, title, small); } $('studyMenu').append(b); }
});

// Escape closes a menu first, and only then clears the selection.
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('[popover]:popover-open')) e.stopImmediatePropagation(); }, true);

/* ---------- Canvas ---------- */
icon($('selectTool'), 'Select', '<path d="M5 3l14 7-6 2-2 6z"/>');
icon($('snapSettings'), 'Snap and align', '<path d="M5 12h.01M12 12h.01M19 12h.01"/>');
$('selectTool').classList.add('sq');
$('snapSettings').classList.add('sq');
const pick = document.querySelector('.selectionBar');
pick.id = 'pickPill';
pick.classList.add('pill');
$('groupObjects').textContent = 'Group';
icon($('clearSelection'), 'Clear selection', '<path d="M6 6l12 12M18 6 6 18"/>');
$('clearSelection').className = 'sq';
$('frameSelection').textContent = 'Frame';
$('frameSelection').title = 'Frame the selection (F)';
$('viewButton').append($('viewLabel'));
$('objectsToggle').onclick = () => objects(true);
$('closeObjects').onclick = () => objects(false);
function objects(open) { body.classList.toggle('no-objects', !open); $('objectsToggle').hidden = open; }
let narrow = innerWidth < 1180;
objects(!narrow);
addEventListener('resize', () => { const n = innerWidth < 1180; if (n !== narrow) { narrow = n; objects(!n); } });
// A message stays long enough to read, then clears the canvas. Pointing at it keeps it.
let quiet = 0;
const say = () => { $('status').classList.add('said'); clearTimeout(quiet); quiet = setTimeout(() => $('status').classList.remove('said'), 7000); };
new MutationObserver(say).observe($('status'), { childList: true, characterData: true, subtree: true });
say();

/* ---------- Light and Camera desks ---------- */
const scene = $('scenePanel'), light = document.createElement('div'), camera = document.createElement('div');
light.id = 'lightDesk';
camera.id = 'cameraDesk';
{
  const kids = [...scene.childNodes], at = (text) => kids.findIndex((n) => n.nodeName === 'H2' && n.textContent.startsWith(text)),
    map = kids.slice(at('Projection mapping'), at('Light your set')), named = closest('cameraName', 'details'), output = closest('lensPreset', 'section');
  const staging = closest('productStage', 'section'), water = $('waterStagePanel');
  const mapping = document.createElement('details');
  mapping.innerHTML = '<summary>Projection mapping</summary>';
  mapping.append(...map.slice(1));
  map[0].remove();
  camera.append(output, named, mapping);
  // The sea is a thing you add, so it has a place on the rail. Its settings stay under Light.
  const add = document.createElement('button');
  add.type = 'button'; add.id = 'openWater'; add.title = 'A sea around the set, with sky, sun and moon';
  add.onclick = () => { if (!$('waterStageEnabled').checked) $('waterStageEnabled').click(); sceneTab.click(); water.open = true; requestAnimationFrame(() => water.scrollIntoView({ block: 'start', behavior: 'smooth' })); };
  $('rail').querySelector('[popovertarget=sheetMenu]').after(railItem(add, 'Water', '<path d="M2 8c3-3 5-3 7 0s4 3 6.500 0 4.500-3 6.500 0M2 15c3-3 5-3 7 0s4 3 6.500 0 4.500-3 6.500 0"/>'));
  water.querySelector('summary').textContent = 'Water, sky and weather';
  $('waterStageEnabled').parentElement.lastChild.data = ' Show the water';
  light.append(...[...scene.childNodes].filter((n) => ![staging, water].includes(n)), water);
  water.open = false;
  named.open = true;
  scene.append(light, camera);
  closest('grid', 'label').after(staging);
}

/* ---------- Object settings ---------- */
const PARTS = [[/^(Creative rendering|Surface|Material surface|Surface detail)/, 'finish'], [/^(Position|Rotation|Place)/, 'place'], [/^(Object motion|Motion timing)/, 'motion'], [/./, 'shape']];
const partOf = (text) => PARTS.find(([r]) => r.test(text))[1];
const headed = (e) => (e.matches('h3') ? e : e.querySelector('h3,summary'))?.textContent.trim() || 'Shape';
function sort() {
  const host = $('objectPanel').querySelector(':scope>div');
  if (!host) return;
  let part = 'shape';
  for (const e of host.children) {
    if (e.matches('h3')) part = partOf(headed(e));
    if (/^(Editable construction|Repeat this)/.test(headed(e))) e.style.order = 1;
    const known = e.dataset.part;
    e.dataset.part = e.matches('details,section') ? partOf(headed(e)) : part;
    if (!known && e.dataset.part === 'motion') e.open = true;
  }
}
function units(root) {
  for (const label of all('label:not([data-unit],.check)', root)) {
    const text = [...label.childNodes].find((n) => n.nodeType === 3 && n.data.trim()), m = text?.data.match(/^(.*?)\s*(?:·\s*|\()?(mm|°|degrees|seconds|%)\)?\s*$/);
    if (!m || !label.querySelector(':scope>input[type=number]')) continue;
    text.data = m[1];
    label.dataset.unit = { degrees: '°', seconds: 's' }[m[2]] || m[2];
  }
}
// Dragging covers a useful range; typing still reaches the full one.
const SOFT = { x: '-200,200', y: '-50,250', z: '-200,200', rx: '-180,180', ry: '-180,180', rz: '-180,180', scale: '0.05,3', width: '1,300', height: '1,300', depth: '0.1,100', spacing: '1,150', spread: '1,250' };
function tidy(root) {
  for (const label of all('label:has(>input[type=checkbox])', root)) label.classList.add('check');
  units(root);
  for (const [key, range] of Object.entries(SOFT)) { const i = $('obj-' + key); if (i) i.dataset.soft = range; }
  JagoLook.dress(root);
  JagoLook.slides(root);
  JagoLook.fill(root);
}
const part = (name) => { body.dataset.part = name; all('#partTabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.go === name)); };
all('#partTabs button').forEach((b) => (b.onclick = () => { part(b.dataset.go); $('inspector').scrollTop = 0; }));
part('shape');
// A new object opens on its shape.
for (const id of ['rail', 'solidMenu', 'sheetMenu']) $(id).addEventListener('click', (e) => { if (e.target.closest('[data-add],#addPrimitive,#addConstruction,#addSheet')) part('shape'); });
$('allSettings').checked = store.get('jago-workshop-all-settings') === '1';
const together = () => body.classList.toggle('all-settings', $('allSettings').checked);
$('allSettings').onchange = () => { store.set('jago-workshop-all-settings', $('allSettings').checked ? '1' : '0'); together(); };
together();

/* ---------- Desks. The app opens Object or the scene; Camera is the second half of the scene ---------- */
const objectTab = document.querySelector('[data-tab=object]'), sceneTab = document.querySelector('[data-tab=scene]');
function desk() {
  const name = objectTab.classList.contains('active') ? 'object' : body.dataset.desk === 'camera' ? 'camera' : 'light';
  body.dataset.desk = name;
  for (const [b, n] of [[objectTab, 'object'], [sceneTab, 'light'], [$('cameraTab'), 'camera']]) b.setAttribute('aria-current', n === name);
}
sceneTab.addEventListener('click', () => { body.dataset.desk = 'light'; desk(); });
$('cameraTab').onclick = () => { sceneTab.click(); body.dataset.desk = 'camera'; desk(); $('inspector').scrollTop = 0; };
new MutationObserver(desk).observe(objectTab, { attributes: true, attributeFilter: ['class'] });
desk();

/* ---------- Dragging a number shows the result as you go, and is one Undo step ---------- */
let live = false;
const LIVE = /^(obj-|detail-|step-|sheet-|tubeWall$|creaseAngle$|surfaceHeight$|sceneBloom$|bloomRadius$)/;
JagoLook.hooks.start = (input) => { live = LIVE.test(input.id) && !input.closest('[inert]') && JagoWorkshop.live.begin(); };
addEventListener('input', (e) => { if (live && !e.isTrusted) e.target.onchange?.(e); });
addEventListener('change', () => { if (live) { live = false; JagoWorkshop.live.end(); } }, true);

/* ---------- Dialogs ---------- */
for (const d of all('dialog')) for (const label of all('label:has(>input[type=checkbox])', d)) label.classList.add('check');
{
  const image = $('out-image'), sheet = image.querySelector('details');
  image.append(sheet);
  $('helpDialog').querySelector('h2').textContent = 'Help and shortcuts';
}

/* ---------- Find ---------- */
const open = {
  object: (name) => { objectTab.click(); part(name); },
  menu: (menu) => { menu.togglePopover(true); },
};
function reveal(e) {
  const menu = e.closest('[popover]'), dialog = e.closest('dialog');
  if (menu) open.menu(menu);
  else if (dialog === $('outputDialog')) { $('output').click(); document.querySelector(`[data-out="${e.closest('section[id^=out-]')?.id.slice(4)}"]`)?.click(); }
  else if (e.closest('#cameraDesk')) $('cameraTab').click();
  else if (e.closest('#lightDesk')) sceneTab.click();
  else if (e.closest('#inspector')) open.object(e.closest('[data-part]:not(body)')?.dataset.part || 'shape');
  requestAnimationFrame(() => JagoLook.flash(e));
}
const PLACES = [['#appMenu', 'Menu'], ['#rail', 'Add'], ['#solidMenu', 'Solids'], ['#sheetMenu', 'Sheet'], ['#lookMenu', 'Looks'], ['#arrangeMenu', 'Arrange'], ['#mouldMenu', 'Mould'], ['#solidOpsMenu', 'Combine'], ['#viewMenu', 'View'], ['#toolPill,#pickPill,#viewPill,#timeStrip', 'Canvas'], ['#make', 'Objects'], ['#objectPanel,#objectTools', 'Object'], ['#lightDesk', 'Light'], ['#cameraDesk', 'Camera'], ['#outputDialog', 'Export']];
const find = JagoLook.finder((add) => {
  for (const o of JagoWorkshop.project.objects) add(o.name, 'Object in this set', () => $('objects').querySelector(`[data-object-id="${CSS.escape(o.id)}"] button`)?.click());
  for (const o of $('examples').options) if (o.value) add(o.textContent, 'Study', () => JagoLook.choose($('examples'), o.value));
  for (const [q, where] of PLACES) for (const root of all(q)) {
    for (const b of all('button', root)) {
      if (b.disabled || b.hidden || b.closest('[hidden]:not(section,dialog)') || b.closest('.objectRow')) continue;
      const name = b.getAttribute('aria-label') || (b.textContent.trim() || b.title).replace(/…$/, '');
      add(name, where, () => (b.closest('dialog,#objectTools,#scenePanel,#objectPanel') ? reveal(b) : b.hasAttribute('popovertarget') ? $(b.getAttribute('popovertarget')).togglePopover(true) : b.click()));
    }
    for (const label of all('label', root)) if (!label.hidden && JagoLook.own(label)) add(JagoLook.own(label), where, () => reveal(label));
  }
  for (const b of all('#specialistDialog [data-lab-tab]')) add(b.textContent, 'Paper kit', () => { $('openSpecialist').click(); b.click(); });
}, () => body.classList.contains('cloth-session'));
$('findTool').onclick = find;

/* ---------- Kept current by the app after every change ---------- */
let sea = false;
function refresh() {
  if ($('waterStageEnabled').checked && !sea) $('waterStagePanel').open = true;
  sea = $('waterStageEnabled').checked;
  sort();
  tidy($('inspector'));
  tidy($('viewMenu'));
  $('pickPill').hidden = !JagoWorkshop.selection.length && !JagoWorkshop.isolation;
  body.classList.toggle('nothing', !$('objectPanel').querySelector(':scope>div'));
}
for (const id of ['solidMenu', 'sheetMenu', 'arrangeMenu', 'lookMenu', 'mouldMenu', 'solidOpsMenu']) tidy($(id));
JagoLook.menus();
refresh();
return { refresh, part, ready: true };
})();
