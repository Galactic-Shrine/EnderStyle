import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(disabled=false){
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 await p.setContent('<!doctype html><meta charset="utf-8"><form id="formA"><div id="root" data-es-search-field><input id="query" type="search" data-es-search-input value="original"><button id="clear" type="button" data-es-search-clear '+(disabled?'aria-disabled="true"':'')+' hidden>Clear</button></div></form><form id="formB"><fieldset id="group" disabled></fieldset></form>');
 await p.addScriptTag({content:js});return p;
}
test('inert or author-disabled clear controls never erase the query on synthetic clicks',async()=>{
 const p=await page(true);
 try{
  await p.evaluate(()=>clear.click());assert.equal(await p.locator('#query').inputValue(),'original');
  await p.evaluate(()=>clear.removeAttribute('aria-disabled'));await p.waitForTimeout(70);
  assert.equal(await p.locator('#clear').isVisible(),true);
  await p.evaluate(()=>{clear.inert=true;clear.click();});
  assert.equal(await p.locator('#query').inputValue(),'original');
  await p.evaluate(()=>clear.inert=false);await p.waitForTimeout(70);
  await p.evaluate(()=>{query.setAttribute('aria-disabled','true');clear.click();});
  assert.equal(await p.locator('#query').inputValue(),'original');
  await p.evaluate(()=>query.removeAttribute('aria-disabled'));await p.waitForTimeout(70);
  await p.locator('#clear').click();assert.equal(await p.locator('#query').inputValue(),'');
 }finally{await p.close();}
});
test('moving an enhanced search field into a disabled fieldset hides and restores the clear command',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>group.append(root));await p.waitForTimeout(70);
  assert.equal(await p.locator('#clear').isHidden(),true);
  await p.evaluate(()=>group.disabled=false);await p.waitForTimeout(70);
  assert.equal(await p.locator('#clear').isVisible(),true);
  await p.evaluate(()=>group.disabled=true);await p.waitForTimeout(70);
  assert.equal(await p.locator('#clear').isHidden(),true);
 }finally{await p.close();}
});
test('reset follows current external form association and updates the clear command',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>query.setAttribute('form','formB'));
  await p.locator('#query').fill('');assert.equal(await p.locator('#clear').isHidden(),true);
  await p.evaluate(()=>formA.reset());await p.waitForTimeout(70);
  assert.equal(await p.locator('#query').inputValue(),'');
  await p.evaluate(()=>formB.reset());await p.waitForTimeout(70);
  assert.equal(await p.locator('#query').inputValue(),'original');
  assert.equal(await p.locator('#clear').isVisible(),true);
 }finally{await p.close();}
});
test('changing the native input id updates its clear button association',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>query.id='renamed');await p.waitForTimeout(70);
  assert.equal(await p.locator('#clear').getAttribute('aria-controls'),'renamed');
  await p.evaluate(()=>EnderStyle.searchfield.init(root)());
  assert.equal(await p.locator('#clear').getAttribute('aria-controls'),null);
 }finally{await p.close();}
});

test('removing a search widget restores its fallback and fresh initialization works',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{window.detached=root;root.remove();});
  await p.waitForTimeout(70);
  assert.deepEqual(await p.evaluate(()=>[detached.hasAttribute('data-es-search-ready'),detached.querySelector('button').hidden,detached.querySelector('input').value]),[false,true,'original']);
  await p.evaluate(()=>{formA.append(detached);EnderStyle.searchfield.init(detached);});
  await p.locator('#clear').click();
  assert.equal(await p.locator('#query').inputValue(),'');
 }finally{await p.close();}
});
