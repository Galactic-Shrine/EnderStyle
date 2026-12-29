import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';

test('framework typography is independent; official docs explicitly load Shrine Sans', async () => {
  const f=await fixture(); const page=await f.browser.newPage();
  try {
    const requests=[]; page.on('request',r=>requests.push(r.url()));
    const sample=f.url.replace('index.html','font-test.html');
    await page.route(sample,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><p>Text</p>'}));
    await page.goto(sample); await page.evaluate(()=>document.fonts.ready);
    assert.match(await page.evaluate(()=>getComputedStyle(document.body).fontFamily),/system-ui/);
    assert.ok(!requests.some(url=>url.includes('ShrineSans')));
    await page.addStyleTag({content:':root { --Es-Font-Family: Georgia, serif; }'});
    assert.match(await page.evaluate(()=>getComputedStyle(document.body).fontFamily),/Georgia/);
    for(const name of ['index.html','installation.html','components.html']) {
      requests.length=0; await page.goto(f.url.replace('index.html',name));
      const loaded=await page.evaluate(async()=>{const faces=await document.fonts.load('400 16px "Shrine Sans"');return {family:getComputedStyle(document.body).fontFamily,faces:faces.length,valid:faces.every(f=>f.status==='loaded')};});
      assert.match(loaded.family,/Shrine Sans/); assert.ok(loaded.faces>0&&loaded.valid);
      assert.ok(requests.some(url=>url.endsWith('ShrineSans-Regular.woff2')));
    }
  } finally {await page.close();await f.close();}
});
