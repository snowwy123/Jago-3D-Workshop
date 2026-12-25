// SPDX-License-Identifier: MIT
// The making tools: pictured solids, outlines and finishes, balloon lettering, reshaping, own fonts.
const { chromium } = require(process.env.PLAYWRIGHT_PATH), assert = require('node:assert/strict'), path = require('path'), url = require('url');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }), errors = [];
    p.on('pageerror', (e) => errors.push(e.message)); require('./answer.cjs')(p);p.on('dialog', (d) => d.accept());
    await require('./reach.cjs')(p);
    await p.goto(url.pathToFileURL(path.resolve(__dirname, '../index.html')).href);
    const last = () => p.evaluate(() => JagoWorkshop.project.objects.at(-1)), set = async (id, value) => { await p.locator('#' + id).fill(String(value)); await p.locator('#' + id).dispatchEvent('change'); };
    const count = await p.evaluate(() => JagoWorkshop.project.objects.length), solids = await p.locator('#solidMenu [data-solid]').evaluateAll((l) => l.map((e) => [e.dataset.solid, !!e.querySelector('img')]));
    assert.ok(solids.length >= 22 && solids.every(([, picture]) => picture));
    for (const key of ['form-gem', 'form-spring', 'form-column']) await p.locator(`[data-solid=${key}]`).click();
    assert.equal((await last()).form, 'column');
    const flat = await p.evaluate(() => JagoWorkshop.meshReport());
    assert.equal(flat.boundary, 0);
    await set('obj-warpTwist', 90); await set('obj-warpBend', 45);
    assert.equal((await last()).warpTwist, 90);
    assert.equal((await p.evaluate(() => JagoWorkshop.meshReport())).boundary, 0);
    await p.locator('#reshapeClear').click();
    assert.equal((await last()).warpBend, 0);
    await p.locator('[data-finish=polished]').click();
    assert.deepEqual(await last().then((o) => [o.finish, o.colour]), ['polished', '#e0b04c']);
    await p.locator('#undo').click();
    assert.equal((await last()).finish, 'paper');
    await p.locator('[data-add=text]').click();
    await set('obj-text', 'TWO\nLINES');
    await p.locator('#obj-typeface').selectOption('bowlby');
    await p.locator('#obj-puffy').check();
    assert.deepEqual(await last().then((o) => [o.text, o.typeface, o.puffy]), ['TWO\nLINES', 'bowlby', true]);
    const chooser = p.waitForEvent('filechooser');
    await p.getByRole('button', { name: 'Use your own font…' }).click();
    await (await chooser).setFiles(path.resolve(__dirname, '../Source/Type/Rajdhani.ttf'));
    await p.waitForFunction(() => JagoWorkshop.project.typefaces);
    const own = await last();
    assert.match(own.typeface, /^own-/);
    await p.evaluate(() => JagoWorkshop.load(JSON.parse(JSON.stringify(JagoWorkshop.project))));
    assert.equal(await p.evaluate(() => Object.values(JagoWorkshop.project.typefaces)[0].familyName), 'Rajdhani');
    await p.locator('[data-add=shape]').click();
    await p.locator('[data-outline=heart]').click();
    assert.deepEqual(await last().then((o) => [o.shape, o.name]), ['heart', 'Heart']);
    assert.ok((await p.evaluate(() => JagoWorkshop.project.objects.length)) === count + 5);
    /* Every study opens and draws. */
    for (const key of await p.locator('#examples option').evaluateAll((l) => l.map((o) => o.value).filter(Boolean))) {
      const name = await p.evaluate(() => JagoWorkshop.project.name);
      await p.evaluate((k) => JagoLook.choose(document.getElementById('examples'), k), key);
      await p.waitForFunction((n) => JagoWorkshop.project.name !== n, name);
      assert.ok(await p.evaluate((k) => !!JagoWorkshop.pictures['study:' + k], key), key + ' has a picture');
    }
    assert.deepEqual(errors, []);
    console.log('ok: solids, outlines, finishes, balloon lettering, reshaping, own fonts and studies');
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
