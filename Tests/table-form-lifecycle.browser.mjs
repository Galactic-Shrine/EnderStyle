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
test('validation summary links to a visible invalid radio instead of the hidden first member of its group',async()=>{
 const p=await page('<form id="form" data-es-validation><div data-es-validation-summary hidden><ul data-es-validation-list></ul></div><input id="hidden-radio" type="radio" name="choice" value="hidden" required style="display:none"><input id="invisible" type="radio" name="choice" value="invisible" style="visibility:hidden"><label>Visible choice<input id="visible" type="radio" name="choice" value="visible"></label><label>Other choice<input id="other" type="radio" name="choice" value="other"></label><button>Submit</button></form>');
 try{
  await p.locator('#form > button').click();
  const summary=p.locator('[data-es-validation-summary]');await summary.waitFor({state:'visible'});
  assert.equal(await summary.locator('li').count(),1);
  assert.equal(await summary.locator('button').count(),1);
  await summary.locator('button').click();assert.ok(await p.locator('#visible').evaluate(e=>e===document.activeElement));
  await p.locator('#visible').evaluate(e=>e.hidden=true);
  await summary.locator('button').click();assert.ok(await p.locator('#other').evaluate(e=>e===document.activeElement));
  await p.locator('#other').check();await summary.waitFor({state:'hidden'});
 }finally{await p.close();}
});
test('authored hidden conditional fieldsets remain excluded from FormData even when their rule matches, and dispose restores markup',async()=>{
 const p=await page('<form id="form"><div id="conditions" data-es-conditional><select id="control" data-es-condition-control name="choice"><option selected value="yes">Yes</option><option value="no">No</option></select><fieldset hidden id="hidden-group" data-es-condition-value="yes"><input id="hidden-value" required name="hidden-value" value="private"></fieldset><fieldset id="normal-group" data-es-condition-value="yes"><input name="normal" value="kept" data-es-condition-required></fieldset></div></form>');
 try{
  const read=()=>p.evaluate(()=>({hidden:document.querySelector('#hidden-group').hidden,disabled:document.querySelector('#hidden-group').disabled,fields:Object.fromEntries(new FormData(form)),valid:form.checkValidity()}));
  assert.deepEqual(await read(),{hidden:true,disabled:true,fields:{choice:'yes',normal:'kept'},valid:true});
  assert.ok(await p.locator('[name=normal]').evaluate(e=>e.required));
  await p.locator('#control').selectOption('no');assert.deepEqual((await read()).fields,{choice:'no'});
  await p.locator('#control').selectOption('yes');assert.deepEqual((await read()).fields,{choice:'yes',normal:'kept'});
  await p.evaluate(()=>EnderStyle.conditional.init(conditions)());
  assert.deepEqual(await read(),{hidden:true,disabled:false,fields:{choice:'yes','hidden-value':'private',normal:'kept'},valid:true});
  assert.equal(await p.locator('[name=normal]').evaluate(e=>e.required),false);
 }finally{await p.close();}
});
const table='<button id="outside">Outside</button><table id="tbl" data-es-table-sort><thead><tr><th data-es-sort-type="number">Sort</th><th>Value</th></tr></thead><tbody><tr><td>2</td><td>Two</td></tr><tr id="moving"><td>1</td><td><input id="field" value="edited"><focus-transfer></focus-transfer></td></tr><tr><td>3</td><td>Three</td></tr></tbody></table>';
for(const fallback of [false,true])test('programmatic table sort retains the focused input node and text selection ('+(fallback?'fallback':'native')+')',async()=>{
 const p=await page(table);
 try{
  const result=await p.evaluate(fallback=>{
   const body=tbl.tBodies[0];if(fallback)Object.defineProperty(body,'moveBefore',{value:undefined,configurable:true});
   const original=field,originalRow=moving;field.focus();field.setSelectionRange(1,4,'backward');
   tbl.querySelector('th button').click();
   return {sameNode:document.getElementById('field')===original,first:body.rows[0]===originalRow,focused:document.activeElement===original,start:original.selectionStart,end:original.selectionEnd,direction:original.selectionDirection,value:original.value};
  },fallback);
  assert.deepEqual(result,{sameNode:true,first:true,focused:true,start:1,end:4,direction:'backward',value:'edited'});
 }finally{await p.close();}
});
test('sorting via the fallback does not steal focus intentionally moved to an external control by app code',async()=>{
 const p=await page(table);
 try{
  const result=await p.evaluate(()=>{
   Object.defineProperty(tbl.tBodies[0],'moveBefore',{value:undefined,configurable:true});
   customElements.define('focus-transfer',class extends HTMLElement{disconnectedCallback(){outside.focus();}});
   field.focus();tbl.querySelector('th button').click();return document.activeElement===outside;
  });
  assert.equal(result,true);
 }finally{await p.close();}
});
test('an old table disposer cannot destroy a replacement instance or detach its sort buttons',async()=>{
 const p=await page(table);
 try{
  await p.evaluate(()=>{const dispose=EnderStyle.table.init(tbl);dispose();EnderStyle.table.init(tbl);dispose();});
  assert.equal(await p.locator('#tbl').getAttribute('data-es-table-ready'),'');
  await p.locator('#tbl th button').click();
  assert.equal(await p.locator('#tbl tbody tr').first().getAttribute('id'),'moving');
  assert.equal(await p.locator('#tbl th').first().getAttribute('aria-sort'),'ascending');
 }finally{await p.close();}
});

test('nested inactive conditional fieldsets do not impose new required attributes and reapply them when active',async()=>{
 const p=await page('<form id="form"><div id="conditions" data-es-conditional><select id="outer-control" data-es-condition-control><option selected value="outer">Outer</option></select><select id="inner-control" data-es-condition-control><option value="inner">Inner</option><option selected value="none">None</option></select><fieldset data-es-condition-value="outer"><fieldset data-es-condition-value="inner" id="inner"><input name="nested" data-es-condition-required></fieldset></fieldset></div></form>');
 try{
  const field=p.locator('[name=nested]');
  assert.equal(await field.evaluate(e=>e.required),false);
  assert.equal(await p.evaluate(()=>new FormData(form).has('nested')),false);
  await p.locator('#inner-control').selectOption('inner');
  assert.equal(await field.evaluate(e=>e.required),true);
  assert.equal(await p.evaluate(()=>form.checkValidity()),false);
  await field.fill('filled');assert.equal(await p.evaluate(()=>new FormData(form).get('nested')),'filled');
  await p.evaluate(()=>EnderStyle.conditional.init(conditions)());
  assert.equal(await field.evaluate(e=>e.required),false);
 }finally{await p.close();}
});
