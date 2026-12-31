import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup='<form id="form1"></form><form id="form2"></form><div id="compare" data-es-compare><div id="stage" data-es-compare-stage style="--es-compare-position:30% !important"><div data-es-compare-layer></div><div data-es-compare-layer></div></div><div id="controls" data-es-compare-controls hidden="until-found"><div id="original"><input id="range" type="range" value="50" form="form1" data-es-compare-range></div><fieldset id="blocked" disabled></fieldset><button type="button" id="reset" data-es-compare-reset>Reset</button><output id="result" data-es-compare-output>Authored</output></div></div>';
async function page(){const p=await f.browser.newPage();await p.setContent('<!doctype html><meta charset="utf-8">'+markup);await p.addScriptTag({content:js});return p;}
test('image comparison reset cannot edit an inaccessible range or reset button',async()=>{const p=await page();try{
 await p.locator('#range').fill('75');
 for(const id of ['original','reset'])for(const attr of ['inert','aria-disabled','hidden']){
  await p.evaluate(({id,attr})=>{document.getElementById(id).setAttribute(attr,attr==='aria-disabled'?'true':'');reset.dispatchEvent(new MouseEvent('click',{bubbles:true}));},{id,attr});
  assert.equal(await p.locator('#range').inputValue(),'75');
  await p.evaluate(({id,attr})=>document.getElementById(id).removeAttribute(attr),{id,attr});
 }
 await p.locator('#reset').click();assert.equal(await p.locator('#range').inputValue(),'50');
}finally{await p.close();}});
test('image comparison reset follows current ancestor and preserves author disabled state',async()=>{const p=await page();try{
 await p.evaluate(()=>blocked.append(range));await p.waitForTimeout(80);assert.ok(await p.locator('#reset').isDisabled());
 await p.evaluate(()=>original.append(range));await p.waitForTimeout(80);assert.ok(!await p.locator('#reset').isDisabled());
 await p.evaluate(()=>{reset.disabled=true;range.disabled=true;});await p.waitForTimeout(30);
 await p.evaluate(()=>{range.disabled=false;});await p.waitForTimeout(30);assert.ok(await p.locator('#reset').isDisabled());
 await p.evaluate(()=>EnderStyle.imagecompare.init(compare)());assert.ok(await p.locator('#reset').isDisabled());
}finally{await p.close();}});
test('image comparison follows native limits and current form association reset',async()=>{const p=await page();try{
 await p.locator('#range').fill('75');
 await p.evaluate(()=>{range.max='200';range.setAttribute('form','form2');});await p.waitForTimeout(80);
 assert.equal(await p.locator('#result').textContent(),'38');
 await p.evaluate(()=>form2.reset());await p.waitForTimeout(80);
 assert.equal(await p.locator('#result').textContent(),'25');
 await p.evaluate(()=>{range.value='100';range.dispatchEvent(new Event('input',{bubbles:true}));form2.addEventListener('reset',e=>e.preventDefault(),{once:true});form2.reset();});await p.waitForTimeout(80);
 assert.equal(await p.locator('#result').textContent(),'50');assert.equal(await p.locator('#range').inputValue(),'100');
}finally{await p.close();}});
test('detaching image comparison restores exact authored attrs, CSS priority, and lets it reinitialize',async()=>{const p=await page();try{
 await p.evaluate(()=>{window.detached=compare;detached.remove();});await p.waitForTimeout(80);
 assert.deepEqual(await p.evaluate(()=>[detached.hasAttribute('data-es-compare-ready'),detached.querySelector('#controls').getAttribute('hidden'),detached.querySelector('#result').textContent,detached.querySelector('#stage').style.getPropertyValue('--es-compare-position'),detached.querySelector('#stage').style.getPropertyPriority('--es-compare-position')]),[false,'until-found','Authored','30%','important']);
 await p.evaluate(()=>{document.body.append(detached);EnderStyle.imagecompare.init(detached);});await p.locator('#range').fill('70');assert.equal(await p.locator('#result').textContent(),'70');
}finally{await p.close();}});
