import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('standalone example directory links to real demos without documentation layout',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{await p.goto(f.url.replace('index.html','examples.html'));assert.equal(await p.locator('.es-doc-layout').count(),0);assert.equal(await p.locator('main article').count(),3);for(const img of await p.locator('main img').all())assert.ok(await img.evaluate(async e=>{await e.decode();return e.naturalWidth===960;}));
 for(const demo of ['navbar.html','navbar-edges.html']){await p.goto(f.url.replace('index.html',demo));assert.equal(await p.locator('.es-doc-layout').count(),0);assert.equal(await p.locator('body > main').count(),1);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await p.goto(f.url.replace('index.html','catalogue.html'));const link=p.locator('main a.doc-tile').filter({hasText:'Positionnement'});assert.equal(await link.getAttribute('href'),'positionnement.html');await link.click();assert.equal(await p.locator('.es-doc-layout').count(),1);assert.equal(await p.locator('.doc-card').count(),7);
 }finally{await p.close();}
});
test('positioning page has seven genuine isolated previews with exact HTML and responsive bounds',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url.replace('index.html','positionnement.html'));const cards=p.locator('.doc-card');assert.equal(await cards.count(),7);
 for(const card of await cards.all()){const iframe=card.locator('iframe'),code=await card.locator('code').textContent();assert.ok((await iframe.getAttribute('srcdoc')).includes(code));await iframe.scrollIntoViewIfNeeded();const frame=card.frameLocator('iframe'),nav=frame.locator('nav');await nav.waitFor();assert.equal(await nav.getAttribute('data-es-navbar-ready'),'');const top=await nav.evaluate(el=>({top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom,h:innerHeight,position:getComputedStyle(el).position,cls:el.className}));if(top.cls.includes('es-navbar--fixed')){assert.equal(top.position,'fixed');if(top.cls.includes('es-navbar--bottom'))assert.ok(top.h-top.bottom<2);else if(!top.cls.includes('es-navbar--floating')||top.cls.includes('es-navbar--flush'))assert.ok(top.top<2);}}
 await p.setViewportSize({width:320,height:780});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
