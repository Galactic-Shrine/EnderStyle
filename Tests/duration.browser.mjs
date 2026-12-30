import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('duration totals reflect native validity, independent units, reset and disposal',async()=>{
 const p=await f.browser.newPage();
 try{
  await p.route('**/Demo/duration-fixture.html',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><html lang="en"><form><fieldset id="d" data-es-duration data-es-duration-output-unit="seconds"><input id="h" type="number" min="0" step="1" value="2" data-es-duration-unit="hours"><input id="m" type="number" min="0" max="59" step=".5" value="30" data-es-duration-unit="minutes"><div data-es-duration-result hidden><output data-es-duration-empty="—">—</output></div></fieldset><fieldset id="other" data-es-duration data-es-duration-output-unit="hours"><input type="number" min="0" value="1" data-es-duration-unit="days"><input type="number" min="0" value="2" data-es-duration-unit="hours"><div data-es-duration-result hidden><output>—</output></div></fieldset><button type="reset">Reset</button></form><script type="module">import Duration from "../Dist/Js/Modules/Duration.mjs";window.api=Duration;</script></html>'}));
  await p.goto(f.url.replace('index.html','duration-fixture.html'));await p.locator('#d[data-es-duration-ready]').waitFor();
  const total=p.locator('#d output'),m=p.locator('#m'),h=p.locator('#h');assert.equal(await total.innerText(),'9000');assert.equal(await p.locator('#other output').innerText(),'26');
  await m.fill('30.5');assert.equal(await total.innerText(),'9030');
  await m.fill('60');assert.equal(await total.innerText(),'—');
  await m.fill('10');await h.fill('');assert.equal(await total.innerText(),'600');
  await m.fill('');assert.equal(await total.innerText(),'—');
  await h.fill('27');assert.equal(await total.innerText(),'97200');
  await h.evaluate(e=>e.disabled=true);await p.waitForFunction(()=>document.querySelector('#d output').value==='—');
  await h.evaluate(e=>e.disabled=false);await p.getByRole('button',{name:'Reset'}).click();await p.waitForFunction(()=>document.querySelector('#d output').value==='9000');
  await p.evaluate(()=>{const root=document.querySelector('#d'),dispose=api.init(root);if(dispose!==api.init(root))throw Error('Not idempotent');dispose();});
  assert.ok(await p.locator('#d [data-es-duration-result]').isHidden());assert.equal(await total.textContent(),'—');
 }finally{await p.close();}
});
