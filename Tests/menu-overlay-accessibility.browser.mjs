import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage({viewport:{width:950,height:600}});await p.setContent('<!doctype html><style>'+css+'</style>'+markup);await p.addScriptTag({content:js});return p;
}
test('disposing an old tooltip instance cannot remove an active replacement',async()=>{
 const p=await page('<div id="tipRoot" class="es-tooltip" data-es-tooltip><button id="target" data-es-tooltip-target>Trigger</button><span id="tip" class="es-tooltip__bubble" role="tooltip">Help</span></div>');
 try{
  await p.evaluate(()=>{const dispose=EnderStyle.overlay.initTooltip(tipRoot);dispose();EnderStyle.overlay.initTooltip(tipRoot);dispose();});
  assert.equal(await p.locator('#target').getAttribute('aria-describedby'),'tip');
  await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible',timeout:2000});
  assert.equal(await p.locator('#tipRoot').getAttribute('data-es-tooltip-ready'),'');
 }finally{await p.close();}
});
test('tooltip teardown restores an authored native popover attribute and description',async()=>{
 const p=await page('<div id="tipRoot" class="es-tooltip" data-es-tooltip><button id="target" aria-describedby="other" data-es-tooltip-target>Trigger</button><span id="tip" class="es-tooltip__bubble" role="tooltip" popover="manual">Help</span></div><span id="other">Description</span>');
 try{
  assert.equal(await p.locator('#target').getAttribute('aria-describedby'),'other tip');
  await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible',timeout:2000});
  await p.evaluate(()=>EnderStyle.overlay.initTooltip(tipRoot)());
  assert.equal(await p.locator('#target').getAttribute('aria-describedby'),'other');
  assert.equal(await p.locator('#tip').getAttribute('popover'),'manual');
  assert.equal(await p.locator('#tip').evaluate(e=>e.matches(':popover-open')),false);
 }finally{await p.close();}
});
const context='<div id="context" class="es-context" data-es-context><div class="es-context__area" tabindex="0" data-es-context-area>Zone <label>Rename<input id="rename"></label></div><details data-es-context-details><summary class="es-context__trigger">Actions</summary><div class="es-context__panel" data-es-context-panel><a id="off" href="#blocked" aria-disabled="true">Unavailable</a><button type="button" id="edit">Rename</button><a id="on" href="#allowed">Valid link</a></div></details></div><div id="blocked">Blocked</div><div id="allowed">Allowed</div>';
test('aria-disabled context-menu links cannot activate by mouse, keyboard or middle click',async()=>{
 const p=await page(context);
 try{
  await p.locator('#context summary').click();assert.ok(await p.locator('#edit').evaluate(e=>document.activeElement===e));
  await p.evaluate(()=>{window.count=0;off.addEventListener('click',()=>window.count++);});
  await p.locator('#off').hover();assert.equal(await p.locator('#off').evaluate(e=>getComputedStyle(e).opacity),'0.55');assert.equal(await p.locator('#off').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  await p.locator('#off').click({force:true});
  await p.locator('#off').focus();await p.keyboard.press('Enter');
  const middle=await p.locator('#off').evaluate(e=>e.dispatchEvent(new MouseEvent('auxclick',{button:1,bubbles:true,cancelable:true})));
  assert.equal(middle,false);assert.equal(await p.evaluate(()=>window.count),0);assert.equal(await p.evaluate(()=>location.hash),'');
  assert.ok(await p.locator('#context details').evaluate(e=>e.open));
  await p.locator('#on').click();assert.equal(await p.evaluate(()=>location.hash),'#allowed');
 }finally{await p.close();}
});
test('a context action that moves focus to a field does not lose it when the menu closes',async()=>{
 const p=await page(context);
 try{
  await p.evaluate(()=>edit.addEventListener('click',()=>rename.focus()));
  await p.locator('#context summary').click();await p.locator('#edit').click();
  assert.ok(await p.locator('#rename').evaluate(e=>document.activeElement===e));
  assert.equal(await p.locator('#context details').evaluate(e=>e.open),false);
 }finally{await p.close();}
});
test('disabled dropdown actions cannot navigate or invoke app handlers while enabled links remain native',async()=>{
 const p=await page('<details data-es-dropdown class="es-dropdown"><summary>Open</summary><div class="es-dropdown__panel"><a class="es-dropdown__item" href="#blocked" id="off" aria-disabled="true">Unavailable</a><a class="es-dropdown__item" href="#allowed" id="on" aria-current="page">Available</a></div></details><div id="blocked">Blocked</div><div id="allowed">Allowed</div>');
 try{
  await p.locator('summary').click();await p.evaluate(()=>{window.count=0;off.addEventListener('click',()=>window.count++);});
  const active=p.locator('#on');const before=await active.evaluate(e=>getComputedStyle(e).backgroundColor);await active.hover();assert.equal(await active.evaluate(e=>getComputedStyle(e).backgroundColor),before);
  await p.locator('#off').hover();assert.equal(await p.locator('#off').evaluate(e=>getComputedStyle(e).opacity),'0.65');assert.equal(await p.locator('#off').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
  await p.locator('#off').click({force:true});await p.locator('#off').focus();await p.keyboard.press('Enter');
  assert.equal(await p.locator('#off').evaluate(e=>e.dispatchEvent(new MouseEvent('auxclick',{bubbles:true,cancelable:true,button:1}))),false);
  assert.equal(await p.evaluate(()=>window.count),0);assert.equal(await p.evaluate(()=>location.hash),'');
  await p.locator('#on').click();assert.equal(await p.evaluate(()=>location.hash),'#allowed');
 }finally{await p.close();}
});
