import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
import {readFile} from 'node:fs/promises';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('global search reaches the requested icon from HTTP and local file documentation',async()=>{
 for(const source of [f.url.replace('index.html','navbar-variantes.html'),new URL('../Demo/navbar-variantes.html',import.meta.url).href]){
  const p=await f.browser.newPage({viewport:{width:1440,height:950}});
  try{await p.goto(source);const opener=p.locator('[data-es-doc-global-open]');await opener.click();const d=p.locator('#es-doc-search-dialog');assert.ok(await d.evaluate(e=>e.matches(':modal')));
  const input=d.locator('input');assert.ok(await input.evaluate(e=>document.activeElement===e));await input.fill('clé');const results=d.locator('[data-es-doc-results] a');const key=results.filter({hasText:'key'});assert.equal(await key.count(),1);
  await input.press('ArrowDown');assert.ok(await d.locator('[data-es-doc-results] a:focus').count());await key.click();await p.waitForURL(/icons\.html#es-find=key$/);await p.waitForFunction(()=>document.activeElement?.textContent.trim()==='key');assert.ok(await p.locator('[data-icon-name="key"]').isVisible());
  }finally{await p.close();}
 }
});
test('local gallery filtering is independent of the global search and restores all examples',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{await p.goto(f.url.replace('index.html','navbar-variantes.html'));const filter=p.locator('#es-doc-local-input');await filter.fill('logo');const visible=p.locator('.gallery-card:not([hidden])');assert.ok(await visible.count()>0&&await visible.count()<19);
 const count=await visible.count();await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('grille');assert.ok(await p.locator('[data-es-doc-results] a').count()>0);await p.keyboard.press('Escape');assert.equal(await visible.count(),count);
 await filter.fill('');await p.waitForFunction(()=>document.querySelectorAll('.gallery-card:not([hidden])').length===19);assert.equal(await visible.count(),19);await p.setViewportSize({width:320,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.locator('#doc-shell-navbar [data-es-navbar-toggle]').click();await p.locator('[data-es-doc-global-open]').click();assert.ok(await p.locator('#es-doc-search-dialog').isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('translation packs share keys and only external dictionaries contain the UI strings',async()=>{
 const en=JSON.parse(await readFile(new URL('../Src/Js/Documentation/EnderDocSearch.en.json',import.meta.url),'utf8'));const fr=JSON.parse(await readFile(new URL('../Src/Js/Documentation/EnderDocSearch.fr.json',import.meta.url),'utf8'));assert.deepEqual(Object.keys(en).sort(),Object.keys(fr).sort());
 const core=await readFile(new URL('../Src/Js/Documentation/EnderDocSearch.js',import.meta.url),'utf8');for(const value of [...Object.values(en),...Object.values(fr)])assert.ok(!core.includes(JSON.stringify(value))&&!core.includes("'"+value+"'"),value);
});
test('homepage has global search without documentation sidebars, including mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url);assert.equal(await p.locator('.es-doc-layout').count(),0);assert.equal(await p.locator('#es-doc-local-input').count(),0);await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('navbar');assert.ok(await p.locator('[data-es-doc-results] a').count()>0);await p.keyboard.press('Escape');await p.locator('#es-doc-search-dialog').waitFor({state:'hidden'});
 await p.setViewportSize({width:320,height:780});await p.reload();await p.locator('#doc-shell-navbar [data-es-navbar-toggle]').click();await p.locator('[data-es-doc-global-open]').click();assert.ok(await p.locator('#es-doc-search-dialog').isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}
});
