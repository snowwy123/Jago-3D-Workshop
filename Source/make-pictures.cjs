// Draws the little pictures used in the Solids, Outline and Finish choices. Needs Playwright and Edge.
// Run after adding a form, outline or finish, then build again: node Source/make-pictures.cjs
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright'), fs = require('fs'), path = require('path'), url = require('url');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', (e) => console.log(e.message)); p.on('dialog', (d) => d.accept());
  await p.goto(url.pathToFileURL(path.resolve(__dirname, '../index.html')).href);
  await p.waitForFunction(() => window.JagoWorkshop?.ready);
  const out = await p.evaluate(async () => {
    const W = JagoWorkshop, made = {}, base = W.project, sizes = { box: [70, 70, 70], sphere: [70, 70, 70], cylinder: [68, 85, 68], cone: [72, 95, 72], torus: [85, 85, 22], capsule: [45, 105, 45], wedge: [80, 50, 65], tube: [75, 90, 75], lathe: [70, 90, 70] };
    const shot = async (o, front) => {
      const camera = { position: front ? [0, 50, 400] : [230, 210, 330], target: [0, 50, 0], projection: 'orthographic', zoom: front ? 2.9 : 2.15, fov: 38 };
      const scale = 100 / Math.max(o.width, o.height, front ? 0 : o.depth * 0.9), size = { width: o.width * scale, height: o.height * scale, depth: o.depth * scale };
      await W.load({ ...base, name: 'Picture', objects: [{ id: 'one', name: 'One', visible: true, dimensionsXYZ: true, bevel: 1.5, ...o, ...size, x: 0, y: o.type === 'torus' || front ? 0 : 0, z: 0 }], camera, outputCamera: null, projection: 'orthographic', floor: false, transparent: true, seamless: false, waterStage: undefined, background: '#ffffff', light: 'studio', keyColour: '#fff4df', fillColour: '#badcde', rimColour: '#ffffff', lightPower: 1.1, lightAngle: -35, lightElevation: 48, fillPower: 0.8, rimPower: 1, ambientPower: 0.9, environmentPower: 1, exposure: 1.05, bloom: 0 });
      return W.picture(112, 112);
    };
    const colour = '#e0a13c', edge = '#b3722b';
    for (const b of document.querySelectorAll('#solidMenu [data-solid]')) {
      const key = b.dataset.solid, form = key.startsWith('form-') ? key.slice(5) : '', f = form && W.forms[form];
      const [width, height, depth] = form ? [f[1], f[2], f[3]] : sizes[key];
      made['solid:' + key] = await shot({ type: form ? 'form' : key, form, formAmount: f?.[7], width, height, depth, wall: 8, colour, edge, finish: 'enamel' });
    }
    for (const [k] of W.finishes) made['finish:' + k] = await shot({ type: 'sphere', width: 90, height: 90, depth: 90, colour: W.suggested[k]?.[0] || '#cf6a45', edge, finish: k });
    for (const [k] of W.outlines) made['outline:' + k] = await shot({ type: 'shape', shape: k, width: k === 'bottle' || k === 'bolt' || k === 'tree' ? 60 : 96, height: ['ribbon', 'cloud', 'puffs', 'banner', 'fish'].includes(k) ? 62 : k === 'arch' ? 66 : 92, depth: 9, colour: '#23434a', edge: '#23434a', finish: 'ink' }, true);
    for (const o of document.getElementById('examples').options) if (o.value) {
      const was = W.project.name; JagoLook.choose(document.getElementById('examples'), o.value);
      for (let i = 0; i < 100 && W.project.name === was; i++) await new Promise((r) => setTimeout(r, 50));
      await new Promise((r) => setTimeout(r, 300));
      made['study:' + o.value] = W.picture(248, 160);
    }
    return made;
  });
  fs.writeFileSync(path.join(__dirname, 'pictures.json'), JSON.stringify(out));
  console.log(Object.keys(out).length + ' pictures, ' + Math.round(JSON.stringify(out).length / 1024) + ' KB');
  await b.close();
})();
