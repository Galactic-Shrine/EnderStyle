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

async function goToOutlineHeading(p,href){
 await p.evaluate(href=>{const target=document.getElementById(decodeURIComponent(href.slice(1)));target.scrollIntoView({block:'start',behavior:'instant'});},href);
 await p.waitForFunction(href=>document.querySelector('.es-doc-toc a[aria-current="location"]')?.getAttribute('href')===href,href,{timeout:5000});
}
test('real document ScrollSpy follows headings, opens only the new group, and preserves focus and native anchor history',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{
  await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  const panel=p.locator('.es-doc-toc'),toc=panel.locator('[data-es-doc-toc]'),groups=toc.locator('details.es-doc-toc-group'),current=toc.locator('a[aria-current="location"]');
  assert.equal(await toc.getAttribute('data-es-scrollspy-ready'),'');
  assert.equal(await current.count(),1);
  const first=groups.first(),last=groups.last();
  const candidates=await last.locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')));
  assert.ok(candidates.length>=2);
  assert.ok(await p.locator('.es-doc-layout > main').evaluate(e=>{e.tabIndex=-1;e.focus({preventScroll:true});return document.activeElement===e;}));
  await goToOutlineHeading(p,candidates[0]);
  assert.ok(await last.evaluate(e=>e.open));assert.ok(await first.evaluate(e=>e.open));
  assert.equal(await last.getAttribute('data-es-doc-toc-current'),'');
  assert.equal(await p.locator('.es-doc-sidebar [aria-current="page"]').count(),1);
  assert.ok(await p.locator('.es-doc-layout > main').evaluate(e=>e===document.activeElement));
  assert.equal(await p.evaluate(()=>location.hash),'','scroll does not alter history');
  await last.locator('summary').click();assert.ok(!await last.evaluate(e=>e.open));
  await goToOutlineHeading(p,candidates[1]);assert.ok(!await last.evaluate(e=>e.open),'same group may stay manually closed');
  assert.equal(await last.getAttribute('data-es-doc-toc-current'),'');
  await last.locator('summary').click();
  const a=last.locator('a').first();await a.focus();await p.keyboard.press('Enter');
  await p.waitForFunction(h=>location.hash===h,candidates[0],{timeout:5000});
  await p.waitForFunction(h=>document.querySelector('.es-doc-toc a[aria-current="location"]')?.getAttribute('href')===h,candidates[0],{timeout:5000});
  await p.emulateMedia({forcedColors:'active'});
  const colors=await current.evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor,s.borderInlineStartColor]});
  assert.notEqual(colors[0],colors[1]);assert.notEqual(colors[2],'rgba(0, 0, 0, 0)');
  await p.reload();
  await p.waitForFunction(h=>document.querySelector('.es-doc-toc a[aria-current="location"]')?.getAttribute('href')===h,candidates[0],{timeout:5000});
  assert.equal(await p.evaluate(()=>location.hash),candidates[0]);
 }finally{await p.close();}
});
test('mobile and tablet outlines stay independently collapsible while tracking current section, including RTL',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:800}});
 try{
  await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  const panel=p.locator('.es-doc-toc'),outer=panel.locator(':scope > details.es-doc-disclosure'),last=panel.locator('details.es-doc-toc-group').last(),current=panel.locator('a[aria-current="location"]');
  const href=await last.locator('a').first().getAttribute('href');
  assert.ok(!await outer.evaluate(e=>e.open));
  await p.locator('html').evaluate(e=>e.dir='rtl');await goToOutlineHeading(p,href);
  assert.ok(!await outer.evaluate(e=>e.open),'scrolling must not suddenly expand the mobile outline');
  assert.equal(await current.getAttribute('href'),href);assert.ok(await last.evaluate(e=>e.open));
  assert.equal(await last.getAttribute('data-es-doc-toc-current'),'');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1024,height:800});assert.ok(await outer.evaluate(e=>e.open));
  const other=panel.locator('details.es-doc-toc-group').nth(2);
  await other.evaluate(e=>e.open=false);
  await goToOutlineHeading(p,await other.locator('a').first().getAttribute('href'));
  assert.ok(!await other.evaluate(e=>e.open),'expanded static outline must not resize the document on scroll');
  assert.equal(await other.getAttribute('data-es-doc-toc-current'),'');
  await p.setViewportSize({width:1440,height:900});await goToOutlineHeading(p,href);
  assert.ok(await last.evaluate(e=>e.open));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('long icon outline follows the active entry within its own sticky scroll container and ignores hidden results',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:800}});
 try{
  await p.goto(f.url.replace('index.html','icons.html'));
  const panel=p.locator('.es-doc-toc'),groups=panel.locator('details.es-doc-toc-group'),group=groups.nth(5),a=group.locator('a').last();
  const href=await a.getAttribute('href');
  assert.ok(await p.locator('.es-doc-layout > main').evaluate(e=>{e.tabIndex=-1;e.focus({preventScroll:true});return document.activeElement===e;}));
  await goToOutlineHeading(p,href);
  assert.equal(await group.getAttribute('data-es-doc-toc-current'),'');assert.ok(await group.evaluate(e=>e.open));
  const box=await a.evaluate(e=>{const a=e.getBoundingClientRect(),p=e.closest('aside'),b=p.getBoundingClientRect();return {top:a.top,bottom:a.bottom,panelTop:b.top,panelBottom:b.bottom,scroll:p.scrollTop};});
  assert.ok(box.scroll>0&&box.top>=box.panelTop-1&&box.bottom<=box.panelBottom+1,JSON.stringify(box));
  assert.ok(await p.locator('.es-doc-layout > main').evaluate(e=>document.activeElement===e));
  await p.locator('#icon-query').fill('key');
  await p.waitForFunction(()=>{const a=document.querySelector('.es-doc-toc a[aria-current="location"]');const target=a&&document.getElementById(decodeURIComponent(a.hash.slice(1)));return !a||target?.getClientRects().length>0;});
  assert.ok(await p.evaluate(()=>document.querySelectorAll('.es-doc-toc [aria-current="location"]').length<=1));
 }finally{await p.close();}
});

test('current section stays readable in all three themes on ultrawide documentation',async()=>{
 const p=await f.browser.newPage({viewport:{width:3440,height:1440}});
 try{
  await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  const panel=p.locator('.es-doc-toc'),href=await panel.locator('a').evaluateAll(nodes=>nodes.map(a=>[a.getAttribute('href'),document.getElementById(decodeURIComponent(a.hash.slice(1))).getBoundingClientRect().top]).sort((a,b)=>a[1]-b[1])[8][0]);
  await goToOutlineHeading(p,href);
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((e,t)=>e.setAttribute('data-es-theme',t),theme);
   const ratio=await panel.locator('[aria-current="location"]').evaluate(e=>{
    const css=getComputedStyle(e),c=document.createElement('canvas');c.width=c.height=1;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const luminance=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);const rgb=[...ctx.getImageData(0,0,1,1).data].slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];};
    const a=luminance(css.color),b=luminance(css.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   });
   assert.ok(ratio>=4.5,theme+' '+ratio);
  }
  assert.ok(await panel.evaluate(e=>getComputedStyle(e).position==='sticky'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
