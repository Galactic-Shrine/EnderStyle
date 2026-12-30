import {readFile} from 'node:fs/promises';
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
const categories=JSON.parse(await readFile(new URL('../Src/Icons/categories.json',import.meta.url),'utf8'));
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('documentation has native EnderStyle sidebars and a working table of contents, homepage remains separate',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{await p.goto(f.url);assert.equal(await p.locator('.es-doc-layout').count(),0);await p.goto(f.url.replace('index.html','navbar-variantes.html'));
 const left=p.locator('.es-doc-sidebar'),main=p.locator('.es-doc-layout > main'),right=p.locator('.es-doc-toc');
 const l=await left.boundingBox(),m=await main.boundingBox(),r=await right.boundingBox();assert.ok(l.x+l.width<=m.x&&m.x+m.width<=r.x);assert.equal(await left.locator('[aria-current=page]').count(),1);
 assert.equal(await right.locator('a').count(),await main.locator('.gallery-card').count());const categories=right.locator('[data-es-doc-toc-category]');assert.equal(await categories.count(),6);const first=categories.first(),last=categories.last();assert.equal(await first.evaluate(e=>e.open),true);assert.equal(await last.evaluate(e=>e.open),false);await last.locator('summary').click();assert.equal(await first.evaluate(e=>e.open),true);await first.locator('summary').click();assert.equal(await last.evaluate(e=>e.open),true);await last.locator('a').last().click();assert.ok(await p.evaluate(()=>location.hash.length>1&&!!document.getElementById(decodeURIComponent(location.hash.slice(1)))));
 for(const width of [1024,390,320]){await p.setViewportSize({width,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+width);}
 await p.reload();assert.equal(await left.locator('details').getAttribute('open'),null);await left.locator('summary').click();assert.equal(await left.locator('a').first().isVisible(),true);
 }finally{await p.close();}
});
test('icon outline has one independently collapsible panel per existing category',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url.replace('index.html','icons.html'));assert.equal(await p.locator('main nav.doc-index').count(),0);assert.equal(await p.locator('#catalog-search').isVisible(),true);const right=p.locator('.es-doc-toc'),groups=right.locator('[data-es-doc-toc-category]');assert.equal(await groups.count(),categories.length+1);assert.equal(await groups.locator('a').count(),categories.reduce((n,c)=>n+c.icons.length,0)+9);const nav=groups.first(),security=groups.filter({has:p.locator('summary',{hasText:'Identité et sécurité'})});assert.equal(await nav.evaluate(e=>e.open),true);assert.equal(await security.evaluate(e=>e.open),false);await security.locator('summary').focus();await p.keyboard.press('Enter');assert.equal(await security.evaluate(e=>e.open),true);assert.equal(await nav.evaluate(e=>e.open),true);await security.getByRole('link',{name:'key',exact:true}).click();assert.ok(await p.evaluate(()=>document.getElementById(decodeURIComponent(location.hash.slice(1)))?.textContent==='key'));
 }finally{await p.close();}
});
test('documentation fills ultrawide viewports while preserving the original home layout',async()=>{
 const p=await f.browser.newPage({viewport:{width:3440,height:1440}});try{await p.goto(f.url.replace('index.html','navbar-variantes.html'));const layout=p.locator('.es-doc-layout');const size=await layout.boundingBox();assert.ok(Math.abs(size.width-3440)<1);const middle=await layout.locator(':scope > main').boundingBox();assert.ok(middle.width>2500);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.goto(f.url);assert.equal(await p.locator('.es-doc-layout').count(),0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}
});
