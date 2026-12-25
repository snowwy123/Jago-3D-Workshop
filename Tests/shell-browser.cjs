// SPDX-License-Identifier: MIT
// The page around the workshop: rail, desks, menus, dragging numbers, Undo, Find, appearances and window sizes.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' }),
    checks = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    require('./answer.cjs')(p);p.on('dialog', (d) => d.accept());
    await p.goto('file:///' + path.resolve(__dirname, '../Jago-3D-Workshop.html').replaceAll('\\', '/'));
    await p.waitForFunction(() => window.workshopShell?.ready);
    const project = (f) => p.evaluate(f);
    const tiny = () => p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => !e.closest('svg,.objectRow') && e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.outerHTML.slice(0, 90)));

    for (const [button, desk] of [['[data-tab=scene]', 'light'], ['#cameraTab', 'camera'], ['[data-tab=object]', 'object']]) {
      await p.locator(button).click();
      assert.equal(await p.evaluate(() => document.body.dataset.desk), desk);
      assert.equal(await p.locator('#tasks [aria-current=true]').count(), 1);
      assert.deepEqual(await tiny(), [], desk);
    }
    for (const [part, id] of [['shape', 'obj-width'], ['finish', 'obj-renderStyle'], ['place', 'obj-x'], ['motion', 'obj-motion']]) {
      await p.locator(`[data-go=${part}]`).click();
      assert.ok(await p.locator('#' + id).isVisible(), id);
      assert.equal(await p.locator('#obj-width').isVisible(), part === 'shape');
      assert.deepEqual(await tiny(), [], part);
    }
    checks.push('Object, Light and Camera open; object settings are split four ways with readable text');

    await p.locator('#viewButton').click();
    await p.locator('#allSettings').check();
    await p.keyboard.press('Escape');
    assert.ok((await p.locator('#obj-width').isVisible()) && (await p.locator('#obj-x').isVisible()));
    assert.ok(await p.evaluate(() => JagoWorkshop.selected), 'Escape closes a menu without clearing the selection');
    await p.locator('#viewButton').click();
    await p.locator('#allSettings').uncheck();
    await p.keyboard.press('Escape');
    checks.push('All object settings can be shown together, and Escape leaves the selection alone');

    for (const [open, inside] of [['[popovertarget=solidMenu]', '[data-solid=box]'], ['[popovertarget=sheetMenu]', '#importSurface'], ['[popovertarget=lookMenu]', '#lookRecipes button'], ['[popovertarget=arrangeMenu]', '#compareArrangements'], ['[popovertarget=solidOpsMenu]', '#combineSolids'], ['[popovertarget=studyMenu]', '#studyMenu button'], ['#benchBtn', '#recover']]) {
      await p.locator(open).click();
      assert.ok(await p.locator(inside).first().isVisible(), inside);
      const r = await p.locator('[popover]:popover-open').boundingBox();
      assert.ok(r.y >= 0 && r.y + r.height <= 900, open + ' fits');
      assert.deepEqual(await tiny(), [], open);
      await p.keyboard.press('Escape');
    }
    checks.push('Every menu opens inside the window');

    // One drag on a number changes the model live, and is one Undo step.
    await p.locator('[data-go=shape]').click();
    const width = () => project(() => JagoWorkshop.project.objects[0].width),
      start = await width(),
      box = await p.locator('label:has(>#obj-width)').boundingBox();
    await p.mouse.move(box.x + 20, box.y + 18);
    await p.mouse.down();
    await p.mouse.move(box.x + 50, box.y + 18, { steps: 5 });
    const during = await width();
    await p.mouse.move(box.x - 40, box.y + 18, { steps: 8 });
    await p.mouse.up();
    const end = await width();
    assert.ok(during !== start && end !== during && end !== start, `${start} ${during} ${end}`);
    await p.locator('#undo').click();
    assert.equal(await width(), start);
    assert.ok(await p.locator('#undo').isDisabled().catch(() => true));
    await p.locator('#redo').click();
    assert.equal(await width(), end);
    checks.push('Dragging a number changes the model as you go and is one Undo step');

    await p.locator('[data-tab=scene]').click();
    const power = () => project(() => JagoWorkshop.project.lightPower),
      lit = await power(),
      row = await p.locator('.slide:has(#lightPower)').boundingBox();
    await p.mouse.move(row.x + 100, row.y + 18);
    await p.mouse.down();
    await p.mouse.move(row.x + 200, row.y + 18, { steps: 5 });
    await p.mouse.up();
    assert.notEqual(await power(), lit);
    await p.locator('#undo').click();
    assert.equal(await power(), lit);
    checks.push('A light slider is one Undo step');

    await p.locator('#closeObjects').click();
    assert.equal(await p.locator('#objects').isVisible(), false);
    await p.locator('#objectsToggle').click();
    assert.ok(await p.locator('#objects').isVisible());
    await p.locator('#focus').click();
    assert.equal(await p.locator('#rail').isVisible(), false);
    await p.keyboard.press('Escape');
    assert.ok(await p.locator('#rail').isVisible());
    checks.push('The object list and Focus canvas open and close');

    const find = async (text) => {
      await p.keyboard.press('Control+k');
      await p.keyboard.type(text);
      await p.waitForTimeout(120);
      await p.keyboard.press('Enter');
      await p.waitForTimeout(250);
    };
    await find('heart balloon');
    assert.equal(await project(() => JagoWorkshop.project.objects.find((o) => o.id === JagoWorkshop.selected).name), 'Heart balloon');
    await find('lens preset');
    assert.equal(await p.evaluate(() => document.body.dataset.desk), 'camera');
    await find('drawing style');
    assert.ok(await p.locator('#obj-renderStyle').isVisible());
    await find('export stl');
    if (await p.locator('#outputDialog').isVisible()) await p.locator('#outputClose').click();
    checks.push('Find reaches objects, settings and tools');

    const looks = await p.evaluate(() => {
      const out = {}, select = document.getElementById('theme');
      for (const o of [...select.options].reverse()) {
        JagoLook.choose(select, o.value);
        const lum = (c) => {
            const [r, g, b] = c.match(/[\d.]+/g).map((v) => ((v /= 255), v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          },
          ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05),
          css = (q) => getComputedStyle(document.querySelector(q)),
          panel = css('body').backgroundColor;
        out[o.value] = [ratio(css('body').color, panel), ratio(css('#make h2 small').color, panel), ratio(css('.objectRow.selected').color, css('.objectRow.selected').backgroundColor), ratio(css('#bar').color, css('#bar').backgroundColor), ratio(css('#partTabs [aria-pressed=true]').color, css('#partTabs [aria-pressed=true]').backgroundColor)];
      }
      return out;
    });
    for (const [key, v] of Object.entries(looks)) assert.ok(v[0] >= 7 && v.every((n) => n >= 4.5), key + ' ' + v.map((n) => n.toFixed(1)));
    checks.push(Object.keys(looks).length + ' appearances keep readable contrast');

    for (const [width, height] of [[1280, 720], [1024, 768], [760, 900]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(150);
      const v = await p.locator('#viewport').boundingBox(), i = await p.locator('#inspector').boundingBox();
      assert.ok(v.width > 400 && v.height > 300, 'canvas at ' + width);
      assert.ok(i.width > 200 && i.height > 200 && i.y + i.height <= height + 1, 'settings at ' + width);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const [a, b] = [await p.locator('#toolPill').boundingBox(), await p.locator('#pickPill').boundingBox()];
      assert.ok(a.x + a.width <= b.x || b.y >= a.y + a.height, 'canvas tools do not overlap at ' + width);
      assert.equal(await p.locator('#export,#output').isVisible(), true);
    }
    checks.push('The canvas and settings fit at 1280, 1024 and 760 wide');

    assert.deepEqual(errors, []);
    checks.push('No page errors');
    console.log(JSON.stringify({ ok: true, checks }, null, 1));
  } catch (e) {
    console.log(JSON.stringify({ ok: false, checks }), e.stack.slice(0, 900));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
