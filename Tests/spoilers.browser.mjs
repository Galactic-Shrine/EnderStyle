import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('hover spoiler reveals on hover and keyboard focus, re-masks after leaving',async()=>{const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url.replace('index.html','spoilers.html'));const wrap=p.locator('#spoiler-hover .es-spoiler'),content=wrap.locator('.es-spoiler__content');const filter=()=>content.evaluate(e=>getComputedStyle(e).filter);assert.match(await filter(),/blur\(3px\)/);await wrap.hover();assert.equal(await filter(),'none');await p.mouse.move(2,2);assert.match(await filter(),/blur\(3px\)/);await wrap.focus();assert.equal(await filter(),'none');await p.locator('h1').click();assert.match(await filter(),/blur\(3px\)/);assert.equal(await content.evaluate(e=>getComputedStyle(e).position),'static');}finally{await p.close();}});
test('click spoiler stays blurred on hover, toggles with keyboard and touch, protects focus while closed',async()=>{const p=await f.browser.newPage({viewport:{width:390,height:844},hasTouch:true});try{await p.goto(f.url.replace('index.html','spoilers.html'));const d=p.locator('details[data-es-spoiler]'),c=d.locator('[data-es-spoiler-content]'),summary=d.locator('summary');assert.equal(await d.evaluate(e=>e.open),false);assert.equal(await c.getAttribute('aria-hidden'),'true');assert.equal(await c.evaluate(e=>e.inert),true);await summary.hover();assert.equal(await d.evaluate(e=>e.open),false);assert.match(await c.evaluate(e=>getComputedStyle(e).filter),/blur\(3px\)/);await summary.tap();await p.waitForFunction(()=>document.querySelector('[data-es-spoiler-content]').inert===false);assert.equal(await d.evaluate(e=>e.open),true);assert.equal(await c.evaluate(e=>getComputedStyle(e).filter),'none');assert.equal(await c.getAttribute('aria-hidden'),null);await summary.focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('[data-es-spoiler-content]').inert===true);assert.equal(await d.evaluate(e=>e.open),false);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}});
test('native click spoiler remains usable without JavaScript and code matches actual HTML',async()=>{const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});try{await p.goto(f.url.replace('index.html','spoilers.html'));const d=p.locator('details[data-es-spoiler]'),content=d.locator('[data-es-spoiler-content]');assert.equal(await content.isVisible(),false);await d.locator('summary').click();assert.equal(await content.isVisible(),true);await d.locator('summary').click();assert.equal(await content.isVisible(),false);const code=await p.locator('#source-spoiler-click').textContent();assert.match(code,/<details class="es-spoiler es-spoiler--click"/);assert.match(code,/data-es-spoiler-content/);}finally{await p.close();}});


test('programmatic closure returns focus from revealed content to summary without trapping outside focus',async()=>{
 const p=await f.browser.newPage({viewport:{width:950,height:700}});
 try{
  await p.goto(f.url.replace('index.html','spoilers.html'));
  const d=p.locator('details[data-es-spoiler]'),c=d.locator('[data-es-spoiler-content]'),summary=d.locator('summary'),link=c.locator('a');
  await summary.click();await p.waitForFunction(()=>!document.querySelector('[data-es-spoiler-content]').inert);
  await link.focus();assert.ok(await link.evaluate(e=>document.activeElement===e));
  await d.evaluate(e=>e.open=false);await p.waitForFunction(()=>document.querySelector('[data-es-spoiler-content]').inert);
  assert.ok(await summary.evaluate(e=>document.activeElement===e));
  await link.evaluate(e=>e.focus());assert.ok(await summary.evaluate(e=>document.activeElement===e));
  await summary.click();await p.waitForFunction(()=>!document.querySelector('[data-es-spoiler-content]').inert);
  const external=p.locator('#spoiler-hover .es-spoiler');await external.focus();await d.evaluate(e=>e.open=false);
  await p.waitForFunction(()=>document.querySelector('[data-es-spoiler-content]').inert);assert.ok(await external.evaluate(e=>document.activeElement===e));
 }finally{await p.close();}
});
