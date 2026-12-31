import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function open(){
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 await p.route('**/Demo/component-parity-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script>
 <a href="#panel-a" role="button" id="link" data-es-toggler data-es-toggler-collapse>Open</a><button type="button" id="both" data-es-toggler data-es-toggler-collapse data-es-toggler-target=".panel">Both</button>
 <div id="panel-a" class="es-collapse panel" hidden><button type="button" id="inside">Inside</button></div><div id="panel-b" class="es-collapse es-collapse--horizontal panel" hidden>Content</div>
 <button id="all" type="button" data-es-toggler data-es-toggler-target="#accord details" data-es-toggler-attribute="open" data-es-toggler-action="on">Expand</button><button type="button" id="none" data-es-toggler data-es-toggler-target="#accord details" data-es-toggler-attribute="open" data-es-toggler-action="off">Collapse</button>
 <div class="es-accordion es-accordion--compact es-accordion--flush" data-es-accordion="multiple" id="accord"><details class="es-disclosure es-disclosure--custom-marker"><summary>A<span class="es-disclosure__marker--closed">+</span><span class="es-disclosure__marker--open">−</span></summary>One</details><details class="es-disclosure"><summary>B</summary>Two</details></div>
 <div id="sizes">${['xs','sm','md','lg','xl'].map(size=>`<button class="es-button es-button--${size}" type="button">${size}</button>`).join('')}</div>
 <label class="es-button-toggle"><input type="checkbox" id="checkbox"><span class="es-button">Check</span></label>
 <span class="es-avatar-frame"><span class="es-avatar es-avatar--hexagon" role="img" aria-label="User">U</span><span class="es-avatar-status es-avatar-status--success" role="img" aria-label="Online"></span></span>
 <button type="button" class="es-close-button" aria-label="Close"></button>`}));
 await p.goto(f.url.replace('index.html','component-parity-fixture.html'));return p;
}
test('external collapse synchronizes expanded state, hash trigger, multiple and focus',async()=>{
 const p=await open();try{
  assert.equal(await p.locator('#link').getAttribute('aria-expanded'),'false');
  await p.locator('#link').click();assert.ok(await p.locator('#panel-a').isVisible());assert.equal(await p.locator('#link').getAttribute('aria-expanded'),'true');
  assert.equal(await p.evaluate(()=>location.hash),'');
  await p.locator('#inside').focus();
  await p.locator('#both').evaluate(e=>EnderStyle.toggler.toggle(e));
  assert.ok(await p.locator('#panel-a').isHidden());assert.ok(await p.locator('#both').evaluate(e=>document.activeElement===e));
  assert.equal(await p.locator('#link').getAttribute('aria-expanded'),'false');
  await p.locator('#both').click();
  assert.ok(await p.locator('#panel-a').isVisible());assert.ok(await p.locator('#panel-b').isVisible());
 }finally{await p.close();}
});
test('accordion actions, button sizes and toggles, avatar presence and generic close',async()=>{
 const p=await open();try{
  await p.locator('#all').click();assert.equal(await p.locator('#accord details[open]').count(),2);
  assert.ok(await p.locator('.es-disclosure__marker--closed').isHidden());
  await p.locator('#none').click();assert.equal(await p.locator('#accord details[open]').count(),0);
  assert.ok(await p.locator('.es-disclosure__marker--closed').isVisible());
  const heights=await p.locator('#sizes button').evaluateAll(nodes=>nodes.map(e=>parseFloat(getComputedStyle(e).minBlockSize)));
  assert.equal(heights.length,5);
  // Preserve published sm/lg dimensions; direct XS must be smaller and XL larger.
  assert.ok(heights[0]<heights[1]&&heights[1]<heights[2]&&heights[2]<heights[3]&&heights[3]<heights[4],String(heights));
  await p.locator('#checkbox').focus();await p.keyboard.press('Space');assert.ok(await p.locator('#checkbox').isChecked());
  assert.notEqual(await p.locator('.es-button-toggle .es-button').evaluate(e=>getComputedStyle(e).boxShadow),'none');
  assert.ok(await p.getByRole('img',{name:'Online'}).isVisible());
  assert.equal(await p.getByRole('button',{name:'Close',exact:true}).evaluate(e=>getComputedStyle(e).color),await p.locator('body').evaluate(e=>getComputedStyle(e).color));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
