import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('fixed floating bars remain at viewport edges, reserve space and round only appropriate corners',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{await p.goto(f.url.replace('index.html','navbar-edges.html'));
 const top=p.locator('#edge-top-nav'),bottom=p.locator('#edge-bottom-nav');
 let geometry=await p.evaluate(()=>{const info=id=>{const el=document.getElementById(id),s=getComputedStyle(el),b=el.getBoundingClientRect();return {position:s.position,x:b.x,y:b.y,bottom:b.bottom,width:b.width,height:b.height,radius:[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius]};};return [info('edge-top-nav'),info('edge-bottom-nav')];});
 assert.equal(geometry[0].position,'fixed');assert.equal(geometry[1].position,'fixed');assert.ok(geometry[0].y<1);assert.ok(Math.abs(geometry[1].bottom-900)<1);assert.ok(geometry[0].x>=15&&geometry[0].width<1440);
 assert.deepEqual(geometry[0].radius,['0px','0px','13.6px','13.6px']);assert.deepEqual(geometry[1].radius,['13.6px','13.6px','0px','0px']);
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await top.boundingBox()).y<1);assert.ok(Math.abs((await bottom.boundingBox()).y+(await bottom.boundingBox()).height-900)<1);
 assert.ok(Math.abs((await p.locator('#edge-bottom-spacer').boundingBox()).height-(await bottom.boundingBox()).height)<1);
 await bottom.locator('summary').click();await p.waitForFunction(()=>document.querySelector('#edge-bottom-nav details').dataset.esDropdownPlacement==='above');
 assert.ok((await bottom.locator('.es-dropdown__panel').boundingBox()).y<(await bottom.boundingBox()).y);
 }finally{await p.close();}
});
test('mobile bottom bar opens upward and preserves focus and viewport width',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{await p.goto(f.url.replace('index.html','navbar-edges.html'));const n=p.locator('#edge-bottom-nav'),toggle=n.locator('[data-es-navbar-toggle]');
 await toggle.click();await n.locator('.es-navbar__panel').waitFor({state:'visible'});const panel=await n.locator('.es-navbar__panel').boundingBox(),brand=await n.locator('.es-navbar__brand').boundingBox();assert.ok(panel.y+panel.height<=brand.y+1);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await n.locator('summary').click();await p.keyboard.press('Escape');await p.keyboard.press('Escape');assert.equal(await n.locator('.es-navbar__panel').isVisible(),false);assert.equal(await toggle.evaluate(e=>document.activeElement===e),true);
 }finally{await p.close();}
});
test('normal floating bar scrolls out of view, sticky bar sticks inside its scroll region',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{await p.goto(f.url.replace('index.html','navbar-edges.html'));
 const flow=p.locator('#flow-scroll'),sticky=p.locator('#sticky-scroll');
 await flow.scrollIntoViewIfNeeded();
 const before=await p.locator('#flow-nav').boundingBox();
 await flow.evaluate(e=>e.scrollTop=100);const after=await p.locator('#flow-nav').boundingBox();assert.ok(before.y-after.y>=95);
 await sticky.evaluate(e=>e.scrollTop=160);
 const bar=await p.locator('#sticky-nav').boundingBox(),region=await sticky.boundingBox();assert.ok(Math.abs(bar.y-region.y-1)<2);
 }finally{await p.close();}
});
