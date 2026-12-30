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
const transfer='<button id="outside">Outside</button><form id="form"><div id="tr" data-es-transfer><fieldset id="outer"><fieldset><div data-es-transfer-fallback><select multiple data-es-transfer-source name="choices" id="source"><option value="one">One</option><option value="two">Two</option><option value="three">Three</option></select></div></fieldset></fieldset><div data-es-transfer-panel hidden><select multiple data-es-transfer-available id="left"></select><button type="button" id="add" data-es-transfer-add>Add</button><button type="button" data-es-transfer-remove>Remove</button><select multiple data-es-transfer-selected id="right"></select><output data-es-transfer-count></output></div></div></form>';
test('transfer lists follow native source and nested ancestor disabled states without losing highlighted options',async()=>{
 const p=await page(transfer);
 try{
  await p.locator('#left').selectOption('1');assert.equal(await p.locator('#add').isDisabled(),false);
  await p.locator('#source').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);
  assert.ok(await p.locator('#left').isDisabled()&&await p.locator('#right').isDisabled()&&await p.locator('#add').isDisabled());
  await p.locator('#source').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);
  assert.equal(await p.locator('#left').evaluate(e=>e.selectedOptions[0]?.textContent),'Two');
  await p.locator('#outer').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);assert.ok(await p.locator('#left').isDisabled()&&await p.locator('#add').isDisabled());
  await p.locator('#outer').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);assert.equal(await p.locator('#add').isDisabled(),false);
  await p.locator('#add').click();assert.deepEqual(await p.evaluate(()=>new FormData(form).getAll('choices')),['two']);
 }finally{await p.close();}
});
test('mutating native transfer options updates disabled choices and labels while retaining the highlighted item by identity',async()=>{
 const p=await page(transfer);
 try{
  await p.locator('#left').selectOption('2');
  await p.evaluate(()=>{source.options[0].disabled=true;source.options[1].textContent='Renamed';source.prepend(new Option('Inserted','inserted'));});
  await p.waitForTimeout(80);
  const items=await p.locator('#left').evaluate(e=>[...e.options].map(o=>[o.textContent,o.disabled,o.selected]));
  assert.deepEqual(items,[['Inserted',false,false],['One',true,false],['Renamed',false,false],['Three',false,true]]);
  await p.locator('#add').click();assert.deepEqual(await p.evaluate(()=>new FormData(form).getAll('choices')),['three']);
 }finally{await p.close();}
});
test('transfer keeps application focus after an intentional focus transfer during native change',async()=>{
 const p=await page(transfer);
 try{
  await p.locator('#left').selectOption('0');await p.evaluate(()=>source.addEventListener('change',()=>outside.focus(),{once:true}));await p.locator('#add').click();
  assert.ok(await p.locator('#outside').evaluate(e=>e===document.activeElement));
  assert.deepEqual(await p.evaluate(()=>new FormData(form).getAll('choices')),['one']);
 }finally{await p.close();}
});
test('destroying a transfer instance during input stops change and preserves its native values',async()=>{
 const p=await page(transfer);
 try{
  await p.locator('#left').selectOption('0');
  await p.evaluate(()=>{window.changes=0;source.addEventListener('change',()=>changes++);const stop=EnderStyle.transferlist.init(tr);source.addEventListener('input',stop,{once:true});});
  await p.locator('#add').click();
  assert.equal(await p.evaluate(()=>changes),0);
  assert.deepEqual(await p.evaluate(()=>new FormData(form).getAll('choices')),['one']);
  assert.ok(await p.locator('[data-es-transfer-fallback]').isVisible());
  assert.ok(await p.locator('[data-es-transfer-panel]').isHidden());
 }finally{await p.close();}
});
const files='<button id="outside">Outside</button><form id="form"><fieldset id="outer"><fieldset><div id="files" data-es-file-field data-es-file-removable><input id="fileInput" name="files" type="file" multiple data-es-file-input><ul data-es-file-list hidden></ul><button id="clear" type="button" data-es-file-clear hidden>Clear</button></div></fieldset></fieldset></form>';
async function selectFiles(p){
 await p.evaluate(()=>{const dt=new DataTransfer();dt.items.add(new File(['a'],'one.txt'));dt.items.add(new File(['b'],'two.txt'));fileInput.files=dt.files;fileInput.dispatchEvent(new Event('change',{bubbles:true}));});
}
test('file controls reflect an outer disabled fieldset while preserving the original native files',async()=>{
 const p=await page(files);
 try{
  await selectFiles(p);assert.equal(await p.locator('[data-es-file-remove]').count(),2);
  await p.locator('#outer').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);
  assert.equal(await p.locator('[data-es-file-remove]').count(),0);assert.ok(await p.locator('#clear').isHidden());
  assert.equal(await p.locator('#fileInput').evaluate(e=>e.files.length),2);
  await p.locator('#outer').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);
  assert.equal(await p.locator('[data-es-file-remove]').count(),2);assert.ok(await p.locator('#clear').isVisible());
 }finally{await p.close();}
});
test('file removal retains external application focus and the remaining native file',async()=>{
 const p=await page(files);
 try{
  await selectFiles(p);await p.evaluate(()=>fileInput.addEventListener('input',()=>outside.focus(),{once:true}));
  await p.locator('[data-es-file-remove]').first().click();
  assert.ok(await p.locator('#outside').evaluate(e=>e===document.activeElement));
  assert.deepEqual(await p.evaluate(()=>[...new FormData(form).getAll('files')].map(f=>f.name)),['two.txt']);
 }finally{await p.close();}
});
test('destroying a file field during input stops change and leaves the remaining native file',async()=>{
 const p=await page(files);
 try{
  await selectFiles(p);await p.evaluate(()=>{window.changes=0;fileInput.addEventListener('change',()=>changes++);fileInput.addEventListener('input',EnderStyle.filefield.init(files),{once:true});});
  await p.locator('[data-es-file-remove]').first().click();
  assert.equal(await p.evaluate(()=>changes),0);
  assert.deepEqual(await p.evaluate(()=>[...fileInput.files].map(f=>f.name)),['two.txt']);
  assert.equal(await p.locator('[data-es-file-list] li').count(),0);
  assert.ok(await p.locator('[data-es-file-list]').isHidden());
 }finally{await p.close();}
});
test('ordinary file removal and transfer retain their useful keyboard focus targets',async()=>{
 const p=await page(files+transfer.replace(/id="outside"/,'id="other"').replace(/id="outer"/,'id="transfer-outer"').replace(/id="form"/,'id="transfer-form"'));
 try{
  await selectFiles(p);await p.locator('[data-es-file-remove]').first().focus();await p.keyboard.press('Enter');
  assert.ok(await p.locator('[data-es-file-remove]').first().evaluate(e=>e===document.activeElement));
  await p.locator('#left').selectOption('1');await p.locator('#add').focus();await p.keyboard.press('Enter');
  assert.ok(await p.locator('#right').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
