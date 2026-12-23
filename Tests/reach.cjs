// SPDX-License-Identifier: MIT
// Feature tests name a control; this opens the menu or desk that holds it, as a person would.
// Every object setting is shown in one list, so a test does not depend on the Shape / Finish / Place / Motion tabs.
module.exports = async (page) => {
  await page.addInitScript(() => { try { localStorage.setItem('jago-workshop-all-settings', '1'); } catch {} });
  const reveal = (e) => {
    const menu = e.closest('[popover]');
    for (const open of document.querySelectorAll('[popover]:popover-open')) if (open !== menu) open.hidePopover();
    if (menu && !menu.matches(':popover-open')) menu.showPopover();
    const desk = e.closest('#cameraDesk') ? 'camera' : e.closest('#lightDesk') ? 'light' : null;
    if (desk && document.body.dataset.desk !== desk) document.querySelector(desk === 'camera' ? '#cameraTab' : '[data-tab=scene]').click();
  };
  const wrap = (make) => (...args) => {
    const locator = make(...args);
    for (const name of ['click', 'check', 'uncheck', 'fill', 'selectOption', 'focus', 'scrollIntoViewIfNeeded']) {
      const act = locator[name].bind(locator);
      locator[name] = async (...rest) => { await locator.evaluate(reveal, null, { timeout: 5000 }).catch(() => {}); return act(...rest); };
    }
    return locator;
  };
  page.locator = wrap(page.locator.bind(page));
  page.getByText = wrap(page.getByText.bind(page));
  page.getByRole = wrap(page.getByRole.bind(page));
  // Feature tests share one plain set to begin from, whatever the studio opens on.
  const goto = page.goto.bind(page);
  page.goto = async (...args) => {
    const out = await goto(...args);
    await page.waitForFunction(() => window.JagoWorkshop?.ready);
    await page.evaluate(() => { JagoLook.choose(document.getElementById('examples'), 'shadow-relay'); });
    await page.waitForFunction(() => JagoWorkshop.project.name === 'Shadow Relay');
    return out;
  };
  return page;
};
