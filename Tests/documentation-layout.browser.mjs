import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('documentation has native EnderStyle sidebars and a working table of contents, homepage remains separate',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{await p.goto(f.url);assert.equal(await p.locator('.es-doc-layout').count(),0);await p.goto(f.url.replace('index.html','navbar-variantes.html'));
 const left=p.locator('.es-doc-sidebar'),main=p.locator('.es-doc-layout > main'),right=p.locator('.es-doc-toc');
 const l=await left.boundingBox(),m=await main.boundingBox(),r=await right.boundingBox();assert.ok(l.x+l.width<=m.x&&m.x+m.width<=r.x);assert.equal(await left.locator('[aria-current=page]').count(),1);
 assert.equal(await right.locator('a').count(),19);await right.locator('a').last().click();assert.ok(await p.evaluate(()=>location.hash.length>1&&!!document.getElementById(decodeURIComponent(location.hash.slice(1)))));
 for(const width of [1024,390,320]){await p.setViewportSize({width,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'width '+width);}
 await p.reload();assert.equal(await left.locator('details').getAttribute('open'),null);await left.locator('summary').click();assert.equal(await left.locator('a').first().isVisible(),true);
 }finally{await p.close();}
});
