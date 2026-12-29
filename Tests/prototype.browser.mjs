import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture,openDemoTheme,closeDemoTheme } from './browser-fixture.mjs';

let f;
before(async () => { f = await fixture(); });
after(async () => { if (f) await f.close(); });

test('responsive grid has no horizontal overflow at five widths', async () => {
  const page = await f.browser.newPage();
  try {
    for (const width of [320,375,768,1024,1440]) {
      await page.setViewportSize({ width, height: 900 }); await page.goto(f.url.replace("index.html","grid.html"));
      const metrics = await page.evaluate(() => {
        const [a,b] = document.querySelectorAll('.es-grid > article');
        return { total: document.documentElement.scrollWidth, viewport: innerWidth, a: a.getBoundingClientRect().toJSON(), b: b.getBoundingClientRect().toJSON() };
      });
      assert.ok(metrics.total <= width, 'horizontal overflow at ' + width + ': ' + JSON.stringify(metrics));
      if (width < 768) assert.ok(metrics.b.top >= metrics.a.bottom, 'mobile columns stack');
      else { assert.ok(Math.abs(metrics.a.top - metrics.b.top) < 1); assert.ok(metrics.a.width > metrics.b.width); }
    }
  } finally { await page.close(); }
});

test('theme buttons update computed color scheme and native keyboard focus', async () => {
  const page = await f.browser.newPage({ colorScheme: 'dark', viewport: { width: 1200, height: 900 } });
  try {
    await page.goto(f.url.replace("index.html","grid.html")); await page.getByRole('button',{name:'Action',exact:true}).focus();
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Action');
    assert.ok(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'));
    await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Secondaire');
    const theme=await openDemoTheme(page);await theme.getByRole('button',{name:'Clair'}).focus();await page.keyboard.press('Enter');assert.equal(await page.locator('html').getAttribute('data-es-theme'),'light');
    await page.getByRole('button', { name: 'Clair' }).click();
    assert.equal(await page.getByRole('button', { name: 'Clair' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('button', { name: 'Sombre' }).getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'light');
    await page.getByRole('button', { name: 'Système' }).click();
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'dark');
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'light');
    assert.equal(await page.getByRole('button', { name:'Action' }).evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  } finally { await page.close(); }
});

test('Shrine Sans files load through local HTTP without network errors', async () => {
  const page = await f.browser.newPage();
  const failed = [];
  page.on('requestfailed', req => failed.push(req.url()));
  page.on('response', r => { if (r.status() >= 400) failed.push(r.url() + ': ' + r.status()); });
  try {
    await page.goto(f.url.replace("index.html","grid.html"));
    const fonts = await page.evaluate(async () => {
      const tested = [];
      for (const [weight,slant] of [[300,'normal'],[300,'italic'],[400,'normal'],[400,'italic'],[600,'normal'],[600,'italic'],[700,'normal'],[700,'italic']]) {
        const loaded = await document.fonts.load(slant + ' ' + weight + ' 16px "Shrine Sans"');
        tested.push(loaded.length > 0 && loaded.every(font => font.status === 'loaded'));
      }
      return tested;
    });
    assert.deepEqual(fonts, Array(8).fill(true));
    assert.deepEqual(failed, []);
  } finally { await page.close(); }
});