// Draws the little pictures used in the Solids, Outline and Finish choices. Needs Playwright and Edge.
// Run after adding a form, outline or finish, then build again: node Source/make-pictures.cjs
// Add a kind to redo only that one: node Source/make-pictures.cjs mould
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright'), fs = require('fs'), path = require('path'), url = require('url');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', (e) => console.log(e.message)); p.on('dialog', (d) => d.accept());
  await p.goto(url.pathToFileURL(path.resolve(__dirname, '../index.html')).href);
  await p.waitForFunction(() => window.JagoWorkshop?.ready);
  const out = await p.evaluate(async (only) => {
    const W = JagoWorkshop, made = {}, base = W.project, sizes = { box: [70, 70, 70], sphere: [70, 70, 70], cylinder: [68, 85, 68], cone: [72, 95, 72], torus: [85, 85, 22], capsule: [45, 105, 45], wedge: [80, 50, 65], tube: [75, 90, 75], lathe: [70, 90, 70], sweep: [100, 76, 13] };
    const shot = async (o, front) => {
      const camera = { position: front ? [0, 50, 400] : [230, 210, 330], target: [0, 50, 0], projection: 'orthographic', zoom: front ? 2.9 : 2.15, fov: 38 };
      const scale = 100 / Math.max(o.width, o.height, front ? 0 : o.depth * 0.9), size = { width: o.width * scale, height: o.height * scale, depth: o.depth * scale };
      await W.load({ ...base, name: 'Picture', objects: [{ id: 'one', name: 'One', visible: true, dimensionsXYZ: true, bevel: 1.5, ...o, ...size, x: 0, y: o.type === 'torus' || front ? 0 : 0, z: 0 }], camera, outputCamera: null, projection: 'orthographic', floor: false, transparent: true, seamless: false, waterStage: undefined, background: '#ffffff', light: 'studio', keyColour: '#fff4df', fillColour: '#badcde', rimColour: '#ffffff', lightPower: 1.1, lightAngle: -35, lightElevation: 48, fillPower: 0.8, rimPower: 1, ambientPower: 0.9, environmentPower: 1, exposure: 1.05, bloom: 0 });
      return W.picture(112, 112);
    };
    const colour = '#e0a13c', edge = '#b3722b';
    if (!only || only === 'solid') for (const b of document.querySelectorAll('#solidMenu [data-solid]')) {
      const key = b.dataset.solid, form = key.startsWith('form-') ? key.slice(5) : '', f = form && W.forms[form];
      const [width, height, depth] = form ? [f[1], f[2], f[3]] : sizes[key];
      made['solid:' + key] = await shot({ type: form ? 'form' : key, form, formAmount: f?.[7], width, height, depth, wall: 8, ...(key === 'sweep' ? { path: [[10, 30], [40, 90], [62, 40], [92, 88], [118, 38], [150, 92], [172, 60]], sweepWidth: 13 } : {}), colour, edge, finish: 'enamel' });
    }
    if (!only || only === 'finish') for (const [k] of W.finishes) made['finish:' + k] = await shot({ type: 'sphere', width: 90, height: 90, depth: 90, colour: W.suggested[k]?.[0] || '#cf6a45', edge, finish: k });
    if (!only || only === 'outline') for (const [k] of W.outlines) made['outline:' + k] = await shot({ type: 'shape', shape: k, width: k === 'bottle' || k === 'bolt' || k === 'tree' ? 60 : 96, height: ['ribbon', 'cloud', 'puffs', 'banner', 'fish'].includes(k) ? 62 : k === 'arch' ? 66 : 92, depth: 9, colour: '#23434a', edge: '#23434a', finish: 'ink' }, true);
    // Each moulding tool is run for real on a small starting shape.
    const camera = { position: [230, 210, 330], target: [0, 50, 0], projection: 'orthographic', zoom: 2.2, fov: 38 }, ball = { type: 'sphere', width: 88, height: 88, depth: 88, y: 6 }, block = { type: 'box', width: 72, height: 72, depth: 72, y: 12 };
    const pairs = { melt: [{ ...ball, width: 62, height: 62, depth: 62, x: -24, y: 4 }, { ...ball, width: 54, height: 54, depth: 54, x: 26, y: 38 }], carve: [block, { ...ball, width: 66, height: 66, depth: 66, x: 24, y: 52, z: 34 }], overlap: [block, { ...ball, width: 90, height: 90, depth: 90, y: 3 }], morph: [{ ...block }, { ...ball, y: 4 }] };
    const starts = { soften: [block], facet: [ball], shell: [ball], relief: [{ type: 'capsule', width: 66, height: 100, depth: 66 }], layers: [ball], grow: [{ type: 'torus', width: 90, height: 90, depth: 22, y: 5 }] };
    const how = { melt: { blend: 14 }, carve: { blend: 6 }, soften: { round: 18 }, shell: { wall: 8, cut: 42 }, lattice: { way: 'gyroid', cell: 34, strut: 5 }, cage: { cell: 30, strut: 6, wall: 5 }, relief: { way: 'studs', cell: 15, height: 5 }, layers: { cell: 6, gap: 3 }, blocks: { cell: 8 }, facet: { cell: 12 }, grow: { offset: 6 }, morph: { mix: 55 } };
    if (!only || only === 'mould') for (const b of document.querySelectorAll('#mouldMenu [data-mould]')) {
      const tool = b.dataset.mould, parts = pairs[tool] || starts[tool] || [ball];
      await W.load({ ...base, name: 'Picture', objects: parts.map((o, i) => ({ id: 'p' + i, name: 'P', visible: true, dimensionsXYZ: true, bevel: 0, colour: '#5f9ea0', edge: '#3c7072', finish: 'enamel', x: 0, z: 0, ...o })), camera, outputCamera: null, projection: 'orthographic', floor: false, transparent: true, seamless: false, waterStage: undefined, background: '#ffffff', light: 'studio', keyColour: '#fff4df', fillColour: '#badcde', rimColour: '#ffffff', lightPower: 1.1, lightAngle: -35, lightElevation: 48, fillPower: 0.8, rimPower: 1, ambientPower: 0.9, environmentPower: 1, exposure: 1.05, bloom: 0 });
      W.choose(parts.map((_, i) => 'p' + i)); await W.solids.run(null, { tool, detail: 'normal', ...how[tool] }); W.choose([]);
      made['mould:' + tool] = W.picture(152, 152);
    }
    if (!only || only === 'study') for (const o of document.getElementById('examples').options) if (o.value) {
      const was = W.project.name; JagoLook.choose(document.getElementById('examples'), o.value);
      for (let i = 0; i < 100 && W.project.name === was; i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 300));
      made['study:' + o.value] = W.picture(248, 160);
    }
    return made;
  }, process.argv[2] || '');
  const file = path.join(__dirname, 'pictures.json');
  fs.writeFileSync(file, JSON.stringify(process.argv[2] ? { ...JSON.parse(fs.readFileSync(file)), ...out } : out));
  console.log(Object.keys(out).length + ' pictures, ' + Math.round(JSON.stringify(out).length / 1024) + ' KB');
  await b.close();
})();
