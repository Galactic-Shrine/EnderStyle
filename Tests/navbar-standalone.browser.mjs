import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
async function isolated(p,body){
 const url=f.url.replace('index.html','standalone-test.html');
 const content=`<!doctype html><html lang="fr" data-es-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script></head><body style="margin:0">${body}</body></html>`;
 await p.route(url,route=>route.fulfill({contentType:'text/html; charset=utf-8',body:content}));
 await p.goto(url,{waitUntil:'load'});
 await p.waitForFunction(()=>!!globalThis.EnderStyle?.navbar,null,{timeout:5000});
}
test('a copied navbar example is usable in an independent document with only Dist and documented logo asset',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});try{
  await p.goto(f.url.replace('index.html','navbar-variantes.html'));const search=await p.locator('#code-search-account').inputValue(),logo=await p.locator('#code-logo-text').inputValue();
  await isolated(p,search+logo);assert.equal(await p.locator('link[rel=stylesheet]').count(),1);assert.equal(await p.locator('script[src]').count(),1);
  assert.ok(await p.locator('img').first().evaluate(async e=>{await e.decode();return e.naturalWidth>0;}));
  const nav=p.locator('nav').first();await nav.locator('summary').click();assert.ok(await nav.locator('.es-dropdown__panel').isVisible());await p.keyboard.press('Escape');assert.equal(await nav.locator('.es-dropdown').evaluate(e=>e.open),false);
  await p.setViewportSize({width:320,height:780});await nav.locator('[data-es-navbar-toggle]').click();assert.ok(await nav.locator('.es-navbar__panel').isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('a copied fixed bottom navbar leaves the last focused content link above it',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:780}});try{
  await p.goto(f.url.replace('index.html','navbar-edges.html'));const raw=await(await p.request.get(p.url())).text();const snippet=await p.evaluate(raw=>{const doc=new DOMParser().parseFromString(raw,'text/html');return doc.querySelector('#edge-bottom-spacer').outerHTML+doc.querySelector('#edge-bottom-nav').outerHTML;},raw);
  await isolated(p,'<main><div style="height:130vh"></div><p style="margin:0"><a id="last-link" href="#last-link">Dernier lien</a></p></main>'+snippet);
  const n=p.locator('#edge-bottom-nav');await p.locator('#last-link').focus();const last=await p.locator('#last-link').boundingBox(),bar=await n.boundingBox();assert.ok(last.y>=0&&last.y+last.height<=bar.y+1,JSON.stringify({last,bar}));
  await n.locator('[data-es-navbar-toggle]').click();await n.locator('summary').click();assert.equal(await n.locator('.es-dropdown__panel').isVisible(),true);await p.keyboard.press('Escape');await p.keyboard.press('Escape');assert.ok(await n.locator('[data-es-navbar-toggle]').evaluate(e=>document.activeElement===e));
 }finally{await p.close();}
});
