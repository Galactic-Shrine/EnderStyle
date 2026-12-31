import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('overlay custom boundary and logical alignment keep real native overlays visible',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
 await p.goto(f.url.replace('index.html','overlays.html'));
 const tip=p.locator('#tip-boundary-text'),root=p.locator('#tip-boundary-frame'),button=root.locator('button');
 await button.focus();await tip.waitFor({state:'visible'});
 for(const dir of ['ltr','rtl']){
   await root.evaluate((e,dir)=>{e.dir=dir;window.dispatchEvent(new Event('resize'));},dir);
   const t=await tip.boundingBox(),b=await root.boundingBox(),a=await button.boundingBox();
   assert.ok(t.x>=b.x+7&&t.x+t.width<=b.x+b.width-7&&t.y>=b.y+7&&t.y+t.height<=b.y+b.height-7);
   assert.ok(dir==='ltr'?t.x<=a.x+1:t.x+t.width>=a.x+a.width-1);
 }
 await p.keyboard.press('Escape');await tip.waitFor({state:'hidden'});assert.equal(await tip.evaluate(e=>e.style.getPropertyValue('--es-overlay-max-width')),'');
 const pop=p.locator('#pop-boundary-demo'),frame=p.locator('#pop-boundary-frame'),anchor=frame.locator('button').first();
 await frame.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));await anchor.click();await pop.waitFor({state:'visible'});await p.waitForFunction(()=>document.querySelector('#pop-boundary-demo').hasAttribute('data-es-overlay-positioned'));
 const r=await pop.boundingBox(),b=await frame.boundingBox(),a=await anchor.boundingBox();assert.ok(r.x>=b.x+7&&r.x+r.width<=b.x+b.width-7);assert.ok(Math.abs(r.y-a.y-a.height-8)<2);
 await pop.locator('button').click();await pop.waitFor({state:'hidden'});
 assert.equal(await pop.evaluate(e=>e.style.getPropertyValue('--es-overlay-max-width')),'');
 const manual=p.locator('#pop-manual-demo');await p.locator('[popovertarget=pop-manual-demo][data-es-popover]').click();await manual.waitFor({state:'visible'});
 await p.mouse.click(1,1);assert.ok(await manual.isVisible());await manual.locator('input').fill('Test');await manual.locator('button').click();await manual.waitFor({state:'hidden'});
 }finally{await p.close();}
});
