import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function open(motion='reduce'){
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:motion});
 await p.goto(f.url.replace('index.html','media.html'));return p;
}
test('visible windows, variable widths and inert partial next slide preserve responsive geometry and disposal',async()=>{
 const p=await open();try{
 const group=p.locator('#carousel-group-demo');
 assert.equal(await group.locator('[data-es-carousel-active]').count(),2);
 assert.equal(await group.locator('[data-es-carousel-go]:not([hidden])').count(),3);
 await group.locator('[data-es-carousel-next]').click();assert.equal(await group.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'1');
 await group.locator('[data-es-carousel-next]').focus();await p.keyboard.press('End');
 assert.equal(await group.locator('[data-es-carousel-next]').getAttribute('aria-disabled'),'true');
 assert.deepEqual(await group.locator('[data-es-carousel-active]').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('aria-label'))),['Avertissement','Confirmation']);
 const c=p.locator('#carousel-peek-demo'),items=c.locator('[data-es-carousel-active]');
 assert.equal(await items.count(),2);assert.equal(await c.locator('[data-es-carousel-partial][inert][aria-hidden=true]').count(),1);
 const widths=await items.evaluateAll(nodes=>nodes.map(e=>e.getBoundingClientRect().width));
 assert.ok(widths[0]>widths[1]*1.8);
 const partial=c.locator('[data-es-carousel-partial]'),track=c.locator('.es-carousel__slides');
 const bounds=await partial.boundingBox(),box=await track.boundingBox();
 assert.ok(bounds.x<box.x+box.width&&bounds.x+bounds.width>box.x+box.width);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await c.evaluate(el=>el.dir='rtl');await c.locator('[data-es-carousel-next]').focus();await p.keyboard.press('ArrowLeft');
 assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'1');
 await c.evaluate(el=>EnderStyle.carousel.init(el)());
 assert.equal(await c.locator('[data-es-carousel-slide]:not([hidden])').count(),4);
 assert.equal(await c.locator('[data-es-carousel-slide][inert]').count(),0);
 assert.equal(await c.locator('[data-es-carousel-active]').count(),0);
 }finally{await p.close();}
});
test('fade opt-in and manual wrap retain a finite accessible window',async()=>{
 const p=await open('no-preference');try{
 const c=p.locator('#carousel-fade-demo');
 await c.locator('[data-es-carousel-prev]').click();
 assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'3');
 assert.equal(await c.locator('[data-es-carousel-active]').count(),1);
 assert.ok(await c.locator('[data-es-carousel-active]').evaluate(e=>getComputedStyle(e).transitionProperty.includes('opacity')));
 await c.locator('[data-es-carousel-next]').click();assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'0');
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await c.locator('[data-es-carousel-active]').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 }finally{await p.close();}
});
test('per-slide intervals, terminal stop and manual wrap are independent',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950},reducedMotion:'no-preference'});
 try{
 await p.clock.install();await p.goto(f.url.replace('index.html','media.html'));const c=p.locator('#carousel-interval-demo');
 await c.scrollIntoViewIfNeeded();await p.waitForFunction(()=>document.querySelector('#carousel-interval-demo').dataset.esCarouselRotating==='true');
 await p.clock.fastForward(2000);assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'1');
 await p.clock.fastForward(2000);assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'1');
 await p.clock.fastForward(2000);assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'2');
 await p.clock.fastForward(3000);assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'3');
 assert.equal(await c.getAttribute('data-es-carousel-playing'),'false');
 await c.locator('[data-es-carousel-next]').click();assert.equal(await c.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'0');
 }finally{await p.close();}
});
