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
test('repeatable fields reserve indices of rows inserted by the application, even without IDs',async()=>{
 const p=await page('<form id="form"><div id="repeat" data-es-repeat><div data-es-repeat-list id="list"></div><template data-es-repeat-template><div data-es-repeat-row><input name="items[__INDEX__]" value="new"><button type="button" data-es-repeat-remove>Remove</button></div></template><button type="button" data-es-repeat-add>Add</button></div></form>');
 try{
  await p.evaluate(()=>{for(const n of [1,150]){const e=document.createElement('div');e.dataset.esRepeatRow=String(n);const field=document.createElement('input');field.name='items['+n+']';field.value='external '+n;e.append(field);list.append(e);}});
  await p.locator('[data-es-repeat-add]').click();
  const values=await p.evaluate(()=>[...new FormData(form).entries()]);
  assert.deepEqual(values,[['items[1]','external 1'],['items[150]','external 150'],['items[151]','new']]);
  await p.locator('[data-es-repeat-row="151"] [data-es-repeat-remove]').click();
  await p.locator('[data-es-repeat-add]').click();assert.equal(await p.locator('#list > div').last().getAttribute('data-es-repeat-row'),'152');
 }finally{await p.close();}
});
const bulk='<div id="outside-bulk"></div><div id="bulk" data-es-bulk><input type="checkbox" data-es-bulk-all id="master"><input id="a" type="checkbox" data-es-bulk-item><span id="wrap"><input id="b" type="checkbox" data-es-bulk-item></span><input id="c" type="checkbox" data-es-bulk-item><output data-es-bulk-count></output></div>';
test('bulk selection cannot mutate a checkbox moved outside its ownership by an earlier change handler',async()=>{
 const p=await page(bulk);
 try{
  const result=await p.evaluate(()=>{let events=0;b.addEventListener('change',()=>events++);a.addEventListener('change',()=>document.getElementById('outside-bulk').append(b));master.click();return {a:a.checked,b:b.checked,c:c.checked,events,count:bulk.querySelector('output').textContent};});
  assert.deepEqual(result,{a:true,b:false,c:true,events:0,count:'2'});
 }finally{await p.close();}
});
test('bulk selection revalidates the visible scope when an application hides a later item',async()=>{
 const p=await page(bulk);
 try{
  const result=await p.evaluate(()=>{a.addEventListener('change',()=>wrap.hidden=true);master.click();return {a:a.checked,b:b.checked,c:c.checked,count:bulk.querySelector('output').textContent};});
  assert.deepEqual(result,{a:true,b:false,c:true,count:'2'});
 }finally{await p.close();}
});
test('disposing bulk selection in an input handler stops further mutations and events',async()=>{
 const p=await page(bulk);
 try{
  const result=await p.evaluate(()=>{let changes=0;a.addEventListener('change',()=>changes++);const stop=EnderStyle.bulkselect.init(bulk);a.addEventListener('input',stop,{once:true});master.click();return {a:a.checked,b:b.checked,c:c.checked,changes};});
  assert.deepEqual(result,{a:true,b:false,c:false,changes:0});
 }finally{await p.close();}
});
const nested='<button id="outside">Outside</button><div id="outer" data-es-reorder><div data-es-reorder-list id="outer-list"><div id="rowA" data-es-reorder-item="a"><button type="button" data-es-reorder-down>Down A</button><div id="inner" data-es-reorder><div data-es-reorder-list><div data-es-reorder-item="nested"><span data-es-reorder-label>Nested label</span><span id="nested-pos" data-es-reorder-position></span></div></div></div></div><div id="rowB" data-es-reorder-item="b" tabindex="0"><span id="positionB" data-es-reorder-position></span><button id="move" type="button" data-es-reorder-up>Up B</button><button id="down" type="button" data-es-reorder-down>Down B</button><focus-transfer></focus-transfer></div></div><output data-es-reorder-status data-es-reorder-message="{label} {position}/{total}"></output></div>';
test('reordering an outer row never rewrites another reorder instance’s position or label',async()=>{
 const p=await page(nested);
 try{
  assert.equal(await p.locator('#nested-pos').textContent(),'1');
  await p.locator('#rowA > button').click();
  assert.equal(await p.locator('#nested-pos').textContent(),'1');
  assert.equal(await p.locator('#positionB').textContent(),'1');
  assert.equal(await p.locator('#outer > output').textContent(),'a 2/2');
 }finally{await p.close();}
});
test('reorder fallback preserves the focus deliberately moved outside by an application callback',async()=>{
 const p=await page(nested);
 try{
  await p.evaluate(()=>{Object.defineProperty(document.getElementById('outer-list'),'moveBefore',{value:undefined,configurable:true});customElements.define('focus-transfer',class extends HTMLElement{disconnectedCallback(){outside.focus();}});});
  await p.locator('#move').click();
  assert.ok(await p.locator('#outside').evaluate(e=>e===document.activeElement));
  assert.equal(await p.locator('#outer-list > div').first().getAttribute('id'),'rowB');
 }finally{await p.close();}
});
test('reorder maintains ordinary keyboard focus when a move button becomes disabled at the boundary',async()=>{
 const p=await page(nested);
 try{
  await p.locator('#move').focus();await p.keyboard.press('Enter');
  assert.ok(await p.locator('#down').evaluate(e=>e===document.activeElement));
  assert.equal(await p.locator('#move').isDisabled(),true);
 }finally{await p.close();}
});

test('all-scope master and clear retain their documented treatment of hidden choices',async()=>{
 const p=await page(bulk.replace('<output','<button type="button" id="clear" data-es-bulk-clear>Clear</button><output'));
 try{
  const result=await p.evaluate(()=>{bulk.dataset.esBulkScope='all';a.addEventListener('change',()=>wrap.hidden=true);master.click();const selected=[a.checked,b.checked,c.checked];bulk.dataset.esBulkScope='visible';clear.click();return {selected,cleared:[a.checked,b.checked,c.checked],count:bulk.querySelector('output').textContent};});
  assert.deepEqual(result,{selected:[true,true,true],cleared:[false,false,false],count:'0'});
 }finally{await p.close();}
});
test('a bulk clear button moved outside the component cannot mutate its former selections',async()=>{
 const p=await page(bulk.replace('<output','<button type="button" id="clear" data-es-bulk-clear>Clear</button><output'));
 try{
  const selected=await p.evaluate(()=>{master.click();document.getElementById('outside-bulk').append(clear);clear.click();return [a.checked,b.checked,c.checked];});
  assert.deepEqual(selected,[true,true,true]);
 }finally{await p.close();}
});
