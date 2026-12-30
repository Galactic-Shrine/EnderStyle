import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage();p.setDefaultTimeout(3000);await p.setContent('<!doctype html>'+markup);await p.addScriptTag({content:js});return p;
}
const chip=(id,button='')=>'<span id="'+id+'" data-es-chip data-es-chip-value="'+id+'">'+id+(button||'<button id="'+id+'Button" type="button" data-es-chip-remove hidden>Remove</button>')+'</span>';
const chips=(content=chip('one')+chip('two'))=>'<div id="chips" data-es-chip-group>'+content+'</div>';
test('old chip disposer is inert after a replacement and preserves original controls',async()=>{
 const p=await page(chips());
 try{
  const result=await p.evaluate(()=>{
   const root=document.querySelector('#chips'),button=document.querySelector('#oneButton');
   const off=EnderStyle.chip.init(root);off();const restored=[root.getAttribute('tabindex'),button.hidden];
   const fresh=EnderStyle.chip.init(root);off();
   return {restored,same:EnderStyle.chip.init(root)===fresh,tab:root.getAttribute('tabindex'),hidden:button.hidden};
  });
  assert.deepEqual(result,{restored:[null,true],same:true,tab:'-1',hidden:false});
  await p.locator('#oneButton').click();assert.equal(await p.locator('#one').count(),0);
 }finally{await p.close();}
});
test('replacing a chip group in before-remove stops the stale removal and keeps the new group usable',async()=>{
 const p=await page(chips());
 try{
  await p.evaluate(()=>{const root=document.querySelector('#chips'),old=EnderStyle.chip.init(root);window.removed=0;root.addEventListener('enderstyle:chip-removed',()=>removed++);root.addEventListener('enderstyle:chip-before-remove',()=>{old();EnderStyle.chip.init(root);},{once:true});});
  await p.locator('#oneButton').click();assert.ok(await p.locator('#one').isVisible());assert.equal(await p.evaluate(()=>removed),0);
  await p.locator('#oneButton').click();assert.equal(await p.locator('#one').count(),0);assert.equal(await p.evaluate(()=>removed),1);
 }finally{await p.close();}
});
test('chip removal rejects inherited native disabled state and a moved control after before-remove',async()=>{
 const p=await page(chips(chip('one','<fieldset id="fieldset" disabled><button id="oneButton" type="button" data-es-chip-remove hidden>Remove</button></fieldset>')+chip('two'))+'<div id="outside"></div>');
 try{
  await p.locator('#oneButton').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
  assert.ok(await p.locator('#one').isVisible());
  await p.locator('#fieldset').evaluate(e=>e.disabled=false);
  await p.evaluate(()=>{document.querySelector('#chips').addEventListener('enderstyle:chip-before-remove',()=>document.querySelector('#outside').append(document.querySelector('#oneButton')),{once:true});});
  await p.locator('#oneButton').click();assert.ok(await p.locator('#one').isVisible());assert.equal(await p.locator('#outside #oneButton').count(),1);
  await p.locator('#twoButton').click();assert.equal(await p.locator('#two').count(),0);
 }finally{await p.close();}
});
test('chip focus restoration honors deliberate external focus and refuses stale removed events',async()=>{
 const p=await page(chips()+'<button id="outside">Outside</button>');
 try{
  await p.evaluate(()=>{const root=document.querySelector('#chips'),off=EnderStyle.chip.init(root);window.removed=0;root.addEventListener('enderstyle:chip-removed',()=>removed++);document.querySelector('#twoButton').addEventListener('focus',()=>{off();EnderStyle.chip.init(root);document.querySelector('#outside').focus();},{once:true});});
  await p.locator('#oneButton').focus();await p.keyboard.press('Enter');
  assert.equal(await p.locator('#one').count(),0);assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');assert.equal(await p.evaluate(()=>removed),0);
  await p.locator('#twoButton').click();assert.equal(await p.locator('#two').count(),0);assert.equal(await p.evaluate(()=>removed),1);
 }finally{await p.close();}
});
const quantity='<div id="qty" data-es-quantity><button id="down" type="button" data-es-quantity-step="down" hidden>Down</button><input id="num" type="number" value="1" min="0" max="10"><button id="up" type="button" data-es-quantity-step="up" hidden>Up</button></div>';
test('quantity destruction in input callback interrupts stale change but retains native value',async()=>{
 const p=await page(quantity);
 try{
  await p.evaluate(()=>{const root=document.querySelector('#qty'),input=document.querySelector('#num'),off=EnderStyle.quantity.init(root);window.events=[];input.addEventListener('input',()=>events.push('input'));input.addEventListener('change',()=>events.push('change'));input.addEventListener('input',()=>{off();EnderStyle.quantity.init(root);},{once:true});});
  await p.locator('#up').click();assert.equal(await p.locator('#num').inputValue(),'2');assert.deepEqual(await p.evaluate(()=>events),['input']);
  await p.locator('#up').click();assert.equal(await p.locator('#num').inputValue(),'3');assert.deepEqual(await p.evaluate(()=>events),['input','input','change']);
 }finally{await p.close();}
});
test('a relocated quantity button cannot change its former input',async()=>{
 const p=await page(quantity+'<div id="outside"></div>');
 try{
  await p.evaluate(()=>document.querySelector('#outside').append(document.querySelector('#up')));
  await p.locator('#up').click();assert.equal(await p.locator('#num').inputValue(),'1');
  await p.locator('#down').click();assert.equal(await p.locator('#num').inputValue(),'0');
 }finally{await p.close();}
});
const edit=(id,child='')=>'<div id="'+id+'" data-es-inline-edit><div data-es-edit-view><span id="'+id+'Display" data-es-edit-value></span><button type="button" id="'+id+'Start" data-es-edit-start hidden>Edit</button></div><div id="'+id+'Panel" data-es-edit-panel><input id="'+id+'Field" data-es-edit-field value="Original"><button id="'+id+'Save" type="button" data-es-edit-save hidden>Save</button><button id="'+id+'Cancel" type="button" data-es-edit-cancel hidden>Cancel</button>'+child+'</div></div>';
test('replacing an inline editor on save focus does not emit a stale custom change',async()=>{
 const p=await page(edit('ed'));
 try{
  await p.evaluate(()=>{const root=document.querySelector('#ed'),off=EnderStyle.inlineedit.init(root);window.changes=0;root.addEventListener('es:inlineedit-change',()=>changes++);});
  await p.locator('#edStart').click();await p.locator('#edField').fill('Edited');
  await p.evaluate(()=>{const root=document.querySelector('#ed'),off=EnderStyle.inlineedit.init(root);document.querySelector('#edStart').addEventListener('focus',()=>{off();EnderStyle.inlineedit.init(root);},{once:true});});
  await p.locator('#edSave').click();assert.equal(await p.locator('#edField').inputValue(),'Edited');assert.equal(await p.evaluate(()=>changes),0);
  await p.locator('#edStart').click();await p.locator('#edField').fill('Again');await p.locator('#edSave').click();assert.equal(await p.evaluate(()=>changes),1);
 }finally{await p.close();}
});
test('inline editor cancellation stops stale change and layout updates after input callback disposal',async()=>{
 const p=await page(edit('ed'));
 try{
  await p.locator('#edStart').click();await p.locator('#edField').evaluate(e=>e.value='Edited');
  await p.evaluate(()=>{const root=document.querySelector('#ed'),field=document.querySelector('#edField'),off=EnderStyle.inlineedit.init(root);window.events=[];field.addEventListener('input',()=>events.push('input'));field.addEventListener('change',()=>events.push('change'));field.addEventListener('input',()=>{off();EnderStyle.inlineedit.init(root);document.querySelector('#edStart').click();},{once:true});});
  // Use keyboard Escape: change from blur must not be confused with the rollback's synthetic change.
  await p.locator('#edField').focus();await p.keyboard.press('Escape');
  assert.equal(await p.locator('#edField').inputValue(),'Original');assert.deepEqual(await p.evaluate(()=>events),['input']);
  assert.ok(await p.locator('#ed[data-es-editing]').count());
 }finally{await p.close();}
});
test('escape in a nested inline editor belongs only to that editor',async()=>{
 const p=await page(edit('outer',edit('inner')));
 try{
  await p.locator('#outerStart').click();await p.locator('#outerField').fill('Outer edit');
  await p.locator('#innerStart').click();await p.locator('#innerField').fill('Inner edit');
  await p.keyboard.press('Escape');assert.equal(await p.locator('#innerField').inputValue(),'Original');
  assert.ok(await p.locator('#outer[data-es-editing]').count());assert.equal(await p.locator('#outerField').inputValue(),'Outer edit');
 }finally{await p.close();}
});
test('calling refresh on an obsolete inline editor never modifies the replacement view',async()=>{
 const p=await page(edit('ed'));
 try{
  await p.evaluate(()=>{const root=document.querySelector('#ed'),off=EnderStyle.inlineedit.init(root);off();EnderStyle.inlineedit.init(root);document.querySelector('#edStart').click();document.querySelector('#edField').value='New draft';off.refresh();});
  assert.ok(await p.locator('#ed[data-es-editing]').count());assert.ok(await p.locator('#edPanel').isVisible());assert.notEqual(await p.locator('#edDisplay').textContent(),'New draft');
 }finally{await p.close();}
});
