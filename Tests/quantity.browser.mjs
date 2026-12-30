import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const group=(id,attr)=>'<div id="'+id+'" class="es-quantity" data-es-quantity><button type="button" data-es-quantity-step="down" hidden>−</button><input type="number" id="input-'+id+'" '+attr+'><button type="button" data-es-quantity-step="up" hidden>+</button></div>';
test('quantity uses native steps, bounds, events, disabled states, reset and disposal',async()=>{
 const p=await f.browser.newPage();
 try{
  await p.route('**/Demo/quantity-fixture.html',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><link rel="stylesheet" href="../Dist/Css/EnderStyle.css"><form>'+group('q','min="0.5" max="2.5" step="0.5" value="1.5"')+group('other','min="0" max="10" step="2" value="4"')+group('any','step="any" value="2.2"')+'<button type="reset">Reset</button></form><script type="module">import Quantity from "../Dist/Js/Modules/Quantity.mjs";window.api=Quantity;window.events=[];document.querySelector("#input-q").addEventListener("input",e=>events.push(e.type));document.querySelector("#input-q").addEventListener("change",e=>events.push(e.type));</script>'}));
  await p.goto(f.url.replace('index.html','quantity-fixture.html'));
  await p.locator('#q[data-es-quantity-ready]').waitFor();
  const input=p.locator('#input-q'),up=p.locator('#q [data-es-quantity-step=up]'),down=p.locator('#q [data-es-quantity-step=down]');
  assert.equal(await up.getAttribute('aria-controls'),'input-q');
  await up.click();assert.equal(await input.inputValue(),'2');await up.click();assert.equal(await input.inputValue(),'2.5');
  assert.equal(await up.getAttribute('aria-disabled'),'true');await up.evaluate(e=>e.click());assert.equal(await input.inputValue(),'2.5');
  assert.deepEqual(await p.evaluate(()=>events),['input','change','input','change']);
  assert.equal(await p.locator('#input-other').inputValue(),'4');
  await down.click();assert.equal(await input.inputValue(),'2');
  await input.fill('1.2');await up.click();assert.equal(await input.inputValue(),'1.5');
  await input.evaluate(e=>e.readOnly=true);await p.waitForFunction(()=>document.querySelector('#q [data-es-quantity-step=down]').getAttribute('aria-disabled')==='true');
  await down.evaluate(e=>e.click());assert.equal(await input.inputValue(),'1.5');
  await input.evaluate(e=>{e.readOnly=false;e.disabled=true;});await p.waitForFunction(()=>document.querySelector('#q [data-es-quantity-step=down]').disabled);
  await input.evaluate(e=>{e.disabled=false;e.step='any';});await p.waitForFunction(()=>!document.querySelector('#q').hasAttribute('data-es-quantity-ready'));assert.ok(await up.isHidden());
  assert.ok(await p.locator('#any button').first().isHidden());
  await input.evaluate(e=>{e.step='.5';e.value='2.5';e.dispatchEvent(new Event('input',{bubbles:true}));});
  await p.getByRole('button',{name:'Reset'}).click();await p.waitForFunction(()=>document.querySelector('#q [data-es-quantity-step=up]').getAttribute('aria-disabled')==='false');assert.equal(await input.inputValue(),'1.5');
  await p.evaluate(()=>{const root=document.querySelector('#q');const dispose=api.init(root);if(dispose!==api.init(root))throw Error('Not idempotent');dispose();});
  assert.ok(await up.isHidden());assert.equal(await up.getAttribute('aria-disabled'),null);
 }finally{await p.close();}
});
