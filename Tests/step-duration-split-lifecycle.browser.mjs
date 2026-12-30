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
const stepper=(value='',attr='data-es-stepper')=>`<form id="form"><div id="steps" ${attr}><ol class="es-stepper__steps"><li id="mark1" aria-current="location" data-es-step-completed="authored">One</li><li id="mark2">Two</li></ol><section data-es-step id="first"><h2 id="heading1">One</h2><input id="a" required value="${value}"></section><section data-es-step id="second" hidden="until-found"><h2 id="heading2">Two</h2><input id="b" required></section><div class="es-stepper__actions"><button type="button" data-es-step-prev>Prev</button><button type="button" data-es-step-next>Next</button><button type="submit" data-es-step-complete hidden>Done</button></div></div></form>`;
test('native multi-step submission exposes the first invalid step and lets the browser focus its actual field',async()=>{
 const p=await page(stepper());
 try{
  await p.evaluate(()=>form.requestSubmit());await p.waitForTimeout(100);
  assert.ok(await p.locator('#first').isVisible());assert.ok(await p.locator('#second').isHidden());
  assert.ok(await p.locator('#a').evaluate(e=>e===document.activeElement));
  await p.locator('#a').fill('valid');
  await p.evaluate(()=>form.requestSubmit());await p.waitForTimeout(100);
  assert.ok(await p.locator('#first').isHidden());assert.ok(await p.locator('#second').isVisible());
  assert.ok(await p.locator('#b').evaluate(e=>e===document.activeElement));
  await p.locator('#a').evaluate(e=>e.value='');
  await p.locator('[data-es-step-complete]').click();await p.waitForTimeout(100);
  assert.ok(await p.locator('#first').isVisible());assert.ok(await p.locator('#a').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
test('a canceled native form reset leaves the current step and field value intact',async()=>{
 const p=await page(stepper('filled'));
 try{
  await p.locator('[data-es-step-next]').click();await p.locator('#b').fill('changed');
  await p.evaluate(()=>{form.addEventListener('reset',e=>e.preventDefault(),{once:true});form.reset();});
  await p.waitForTimeout(100);
  assert.equal(await p.locator('#second').isVisible(),true);assert.equal(await p.locator('#b').inputValue(),'changed');
  await p.evaluate(()=>form.reset());await p.waitForTimeout(100);
  assert.equal(await p.locator('#first').isVisible(),true);assert.equal(await p.locator('#b').inputValue(),'');
 }finally{await p.close();}
});
test('initial stepchange is safely reentrant and does not install a second set of handlers',async()=>{
 const p=await page(stepper('filled',''));
 try{
  const result=await p.evaluate(()=>{steps.setAttribute('data-es-stepper','');let inner,count=0;steps.addEventListener('es:stepchange',()=>{if(count++===0)inner=EnderStyle.stepper.init(steps);});const outer=EnderStyle.stepper.init(steps);steps.querySelector('[data-es-step-next]').click();return {same:inner===outer,count,visible:!second.hidden};});
  assert.deepEqual(result,{same:true,count:2,visible:true});
 }finally{await p.close();}
});
test('stepper disposal restores authored step markers, exact hidden attributes and enhancement-added heading tabindex',async()=>{
 const p=await page(stepper('filled'));
 try{
  await p.locator('[data-es-step-next]').click();assert.equal(await p.locator('#heading2').getAttribute('tabindex'),'-1');
  await p.evaluate(()=>EnderStyle.stepper.init(steps)());
  assert.equal(await p.locator('#mark1').getAttribute('aria-current'),'location');
  assert.equal(await p.locator('#mark1').getAttribute('data-es-step-completed'),'authored');
  assert.equal(await p.locator('#second').getAttribute('hidden'),'until-found');
  assert.equal(await p.locator('#heading2').getAttribute('tabindex'),null);
  assert.equal(await p.locator('[data-es-step-prev]').getAttribute('hidden'),null);
  assert.equal(await p.locator('[data-es-step-complete]').getAttribute('hidden'),'');
 }finally{await p.close();}
});
test('an obsolete stepper disposer cannot erase a newly initialized stepper',async()=>{
 const p=await page(stepper('filled'));
 try{
  await p.evaluate(()=>{const stop=EnderStyle.stepper.init(steps);stop();EnderStyle.stepper.init(steps);stop();});
  assert.equal(await p.locator('#steps').getAttribute('data-es-stepper-ready'),'');
  await p.locator('[data-es-step-next]').click();assert.ok(await p.locator('#second').isVisible());
 }finally{await p.close();}
});
test('stepper teardown during heading focus does not emit a stale stepchange',async()=>{
 const p=await page(stepper('filled'));
 try{
  await p.evaluate(()=>{window.changes=0;steps.addEventListener('es:stepchange',()=>changes++);heading2.addEventListener('focus',EnderStyle.stepper.init(steps),{once:true});});
  await p.locator('[data-es-step-next]').click();
  assert.equal(await p.evaluate(()=>changes),0);
  assert.equal(await p.locator('#steps').getAttribute('data-es-stepper-ready'),null);
 }finally{await p.close();}
});
const nestedDuration=(parentResult)=>`<div id="outer" data-es-duration><input id="outerField" type="number" data-es-duration-unit="hours" value="2"><div id="inner" data-es-duration><input id="innerField" type="number" data-es-duration-unit="seconds" value="1"><div data-es-duration-result><output id="innerOutput">Empty</output></div></div>${parentResult?'<div data-es-duration-result><output id="outerOutput">Empty</output></div>':''}</div>`;
test('a duration parent without its own result does not initialize against a nested duration output',async()=>{
 const p=await page(nestedDuration(false));
 try{
  assert.equal(await p.locator('#outer').getAttribute('data-es-duration-ready'),null);
  await p.locator('#outerField').fill('3');assert.equal(await p.locator('#innerOutput').textContent(),'1');
  await p.locator('#innerField').fill('7');assert.equal(await p.locator('#innerOutput').textContent(),'7');
 }finally{await p.close();}
});
test('nested valid duration widgets with separately owned fields and results calculate independently',async()=>{
 const p=await page(nestedDuration(true));
 try{
  assert.equal(await p.locator('#outerOutput').textContent(),'7200');assert.equal(await p.locator('#innerOutput').textContent(),'1');
  await p.locator('#outerField').fill('3');assert.equal(await p.locator('#outerOutput').textContent(),'10800');assert.equal(await p.locator('#innerOutput').textContent(),'1');
  await p.locator('#innerField').fill('5');assert.equal(await p.locator('#innerOutput').textContent(),'5');assert.equal(await p.locator('#outerOutput').textContent(),'10800');
 }finally{await p.close();}
});
test('destroying a split pane during pointerdown focus cancels the old capture and a new instance can drag normally',async()=>{
 const p=await page('<div class="es-split" style="width:480px;max-width:100%" id="split" data-es-split><section class="es-split__pane" data-es-split-pane>A</section><div id="handle" class="es-split__handle" data-es-split-handle aria-label="Resize"></div><section class="es-split__pane" data-es-split-pane>B</section></div>');
 try{
  await p.evaluate(()=>handle.addEventListener('focus',EnderStyle.splitpane.init(split),{once:true}));
  const handle=p.locator('#handle'),first=await handle.boundingBox();await p.mouse.move(first.x+first.width/2,first.y+first.height/2);await p.mouse.down();
  assert.equal(await p.locator('#split').getAttribute('data-es-split-ready'),null);
  assert.equal(await p.locator('#split').getAttribute('data-es-split-dragging'),null);
  await p.mouse.up();
  await p.evaluate(()=>EnderStyle.splitpane.init(split));
  const box=await handle.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+70,box.y+box.height/2,{steps:5});await p.mouse.up();
  assert.ok(Number(await handle.getAttribute('aria-valuenow'))>55);
  assert.equal(await p.locator('#split').getAttribute('data-es-split-dragging'),null);
 }finally{await p.close();}
});
