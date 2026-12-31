import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup='<div id="scroll" data-es-scroll-region><div data-es-scroll-viewport id="port" style="overflow:auto;width:150px;height:60px"><div data-es-scroll-track style="width:700px;height:500px">Track</div></div><div id="controls" data-es-scroll-controls hidden="until-found"><button type="button" id="prev" data-es-scroll-prev>Prev</button><div id="original"><button type="button" id="next" data-es-scroll-next aria-controls="authored">Next</button></div><fieldset id="blocked" disabled></fieldset></div><output id="progress" data-es-scroll-progress hidden="until-found">Authored</output></div>';
async function page(){const p=await f.browser.newPage();await p.setContent('<!doctype html><meta charset="utf-8">'+markup);await p.addScriptTag({content:js});return p;}
test('scroll commands respect authored aria-disabled, inert and hidden ancestors of viewport and buttons',async()=>{const p=await page();try{
 for(const id of ['port','original'])for(const attr of ['inert','aria-disabled','hidden']){
  await p.evaluate(({id,attr})=>{document.getElementById(id).setAttribute(attr,attr==='aria-disabled'?'true':'');next.dispatchEvent(new MouseEvent('click',{bubbles:true}));},{id,attr});
  assert.equal(await p.locator('#port').evaluate(e=>e.scrollLeft),0);
  await p.evaluate(({id,attr})=>document.getElementById(id).removeAttribute(attr),{id,attr});
 }
 await p.evaluate(()=>{next.setAttribute('aria-disabled','true');next.dispatchEvent(new MouseEvent('click',{bubbles:true}));});await p.waitForTimeout(80);
 assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'true');assert.equal(await p.locator('#port').evaluate(e=>e.scrollLeft),0);
 await p.evaluate(()=>next.removeAttribute('aria-disabled'));await p.waitForTimeout(80);
 await p.locator('#next').click();assert.ok(await p.locator('#port').evaluate(e=>e.scrollLeft)>50);
}finally{await p.close();}});
test('scroll commands follow moved fieldsets and renamed viewport IDs',async()=>{const p=await page();try{
 await p.evaluate(()=>blocked.append(next));await p.waitForTimeout(80);assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'true');
 await p.evaluate(()=>original.append(next));await p.waitForTimeout(80);assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'false');
 await p.evaluate(()=>port.id='new-port');await p.waitForTimeout(80);assert.equal(await p.locator('#next').getAttribute('aria-controls'),'new-port');assert.equal(await p.locator('#prev').getAttribute('aria-controls'),'new-port');
}finally{await p.close();}});
test('scroll region follows live axis without requiring reinitialization',async()=>{const p=await page();try{
 await p.evaluate(()=>document.getElementById('scroll').dataset.esScrollAxis='block');await p.waitForTimeout(80);
 await p.locator('#next').click();await p.waitForTimeout(80);
 assert.ok(await p.locator('#port').evaluate(e=>e.scrollTop)>20);assert.equal(await p.locator('#port').evaluate(e=>e.scrollLeft),0);
}finally{await p.close();}});
test('detaching scroll region restores authored fallback and permits fresh initialization',async()=>{const p=await page();try{
 await p.evaluate(()=>{window.detached=document.getElementById('scroll');detached.remove();});await p.waitForTimeout(80);
 assert.deepEqual(await p.evaluate(()=>[detached.hasAttribute('data-es-scroll-ready'),detached.querySelector('#controls').getAttribute('hidden'),detached.querySelector('#progress').getAttribute('hidden'),detached.querySelector('#progress').textContent,detached.querySelector('#next').getAttribute('aria-controls')]),[false,'until-found','until-found','Authored','authored']);
 await p.evaluate(()=>{document.body.append(detached);EnderStyle.scrollregion.init(detached);});
 await p.locator('#next').click();assert.ok(await p.locator('#port').evaluate(e=>e.scrollLeft)>50);
}finally{await p.close();}});

test('an authored same-value aria-disabled at a boundary survives leaving the boundary',async()=>{const p=await page();try{
 await p.evaluate(()=>{port.scrollLeft=port.scrollWidth;});
 await p.waitForFunction(()=>next.getAttribute('aria-disabled')==='true');
 await p.evaluate(()=>{next.setAttribute('aria-disabled','true');port.scrollLeft=0;});
 await p.waitForTimeout(100);
 assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'true');
 await p.evaluate(()=>next.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(await p.locator('#port').evaluate(e=>e.scrollLeft),0);
 await p.evaluate(()=>next.removeAttribute('aria-disabled'));await p.waitForFunction(()=>next.getAttribute('aria-disabled')==='false');
 await p.locator('#next').click();assert.ok(await p.locator('#port').evaluate(e=>e.scrollLeft)>50);
}finally{await p.close();}});
