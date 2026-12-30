import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage();p.setDefaultTimeout(2500);await p.setContent('<!doctype html>'+markup);await p.addScriptTag({content:js});return p;
}
const filter=(attr='',queryMarkup='')=>'<div id="filter" data-es-filter><div data-es-filter-controls hidden>'+(queryMarkup||'<input id="query" type="search" data-es-filter-query value="alpha" '+attr+'>')+'<button id="reset" type="button" data-es-filter-reset hidden>Reset</button></div><div id="alpha" data-es-filter-item>Alpha</div><div id="beta" data-es-filter-item>Beta</div><span id="count" data-es-filter-count></span></div>';
test('filter clear never steals focus explicitly directed elsewhere by application input handler',async()=>{
 const p=await page(filter()+'<button id="outside">Outside</button>');
 try{
  await p.evaluate(()=>document.querySelector('#query').addEventListener('input',()=>document.querySelector('#outside').focus(),{once:true}));
  await p.locator('#reset').click();assert.equal(await p.locator('#query').inputValue(),'');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
  await p.locator('#query').fill('alpha');await p.locator('#reset').focus();await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'query');assert.equal(await p.locator('#count').textContent(),'2');
 }finally{await p.close();}
});
test('filter clear honors readonly and disabled native state, including outer fieldsets and dynamic reenable',async()=>{
 const p=await page(filter('', '<fieldset id="outer"><fieldset><input id="query" type="search" data-es-filter-query value="alpha"></fieldset></fieldset>'));
 try{
  await p.locator('#query').evaluate(e=>e.readOnly=true);
  await p.waitForFunction(()=>document.querySelector('#reset').hidden);
  await p.locator('#reset').evaluate(e=>e.click());assert.equal(await p.locator('#query').inputValue(),'alpha');
  await p.locator('#query').evaluate(e=>e.readOnly=false);await p.waitForFunction(()=>!document.querySelector('#reset').hidden);
  await p.locator('#outer').evaluate(e=>e.disabled=true);await p.waitForFunction(()=>document.querySelector('#reset').hidden);
  await p.locator('#reset').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(await p.locator('#query').inputValue(),'alpha');
  await p.locator('#outer').evaluate(e=>e.disabled=false);await p.waitForFunction(()=>!document.querySelector('#reset').hidden);
  await p.locator('#reset').click();assert.equal(await p.locator('#query').inputValue(),'');
 }finally{await p.close();}
});
test('readonly filter cannot be cleared even by a synthetic click before observer delivery',async()=>{
 const p=await page(filter('readonly'));
 try{
  await p.locator('#reset').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
  assert.equal(await p.locator('#query').inputValue(),'alpha');assert.equal(await p.locator('#count').textContent(),'1');
 }finally{await p.close();}
});
test('disposing a filter during input stops its old focus operation',async()=>{
 const p=await page(filter()+'<button id="outside">Outside</button>');
 try{
  await p.evaluate(()=>{const root=document.querySelector('#filter'),off=EnderStyle.filter.init(root);document.querySelector('#query').addEventListener('input',()=>{off();EnderStyle.filter.init(root);document.querySelector('#outside').focus();},{once:true});});
  await p.locator('#reset').click();assert.equal(await p.locator('#query').inputValue(),'');assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
 }finally{await p.close();}
});
const select=(id,query='alpha',opts='<option id="alphaOption">Alpha</option><option id="betaOption">Beta</option><option selected id="selectedOption">Selected</option><option hidden id="hiddenOption">Alpha hidden</option>')=>'<input id="'+id+'Search" type="search" data-es-select-search="'+id+'" value="'+query+'" hidden><select id="'+id+'" multiple size="4">'+opts+'</select>';
test('native searchable select applies an active filter to inserted options and changed labels/text',async()=>{
 const p=await page(select('choices'));
 try{
  assert.equal(await p.locator('#betaOption').evaluate(e=>e.hidden),true);
  await p.evaluate(()=>{const s=document.querySelector('#choices'),o=new Option('Gamma','g');o.id='gammaOption';s.append(o);});
  await p.waitForFunction(()=>document.querySelector('#gammaOption').hidden);
  await p.locator('#alphaOption').evaluate(e=>e.label='Delta');await p.waitForFunction(()=>document.querySelector('#alphaOption').hidden);
  await p.locator('#betaOption').evaluate(e=>e.textContent='Alpha revised');await p.waitForFunction(()=>!document.querySelector('#betaOption').hidden);
  assert.equal(await p.locator('#selectedOption').evaluate(e=>e.hidden),false);assert.equal(await p.locator('#hiddenOption').evaluate(e=>e.hidden),true);
  await p.locator('#choicesSearch').fill('');assert.equal(await p.locator('#gammaOption').evaluate(e=>e.hidden),false);
  assert.equal(await p.locator('#hiddenOption').evaluate(e=>e.hidden),true);
 }finally{await p.close();}
});
test('native searchable select restores an authored visible option after removal from the select',async()=>{
 const p=await page(select('choices')+'<select multiple id="plain"></select>');
 try{
  await p.evaluate(()=>document.querySelector('#plain').append(document.querySelector('#betaOption')));
  await p.waitForFunction(()=>!document.querySelector('#betaOption').hidden);
  assert.equal(await p.locator('#plain #betaOption').count(),1);
  await p.evaluate(()=>EnderStyle.selectsearch.init(document.querySelector('#choicesSearch'))());
  assert.equal(await p.locator('#betaOption').evaluate(e=>e.hidden),false);
 }finally{await p.close();}
});
test('moving an option between active searchable selectors preserves its authored visibility independently of observer order',async()=>{
 const p=await page(select('first','beta','<option id="firstOption">Beta</option>')+select('second','alpha','<option id="moving">Beta</option><option>Alpha</option>'));
 try{
  assert.equal(await p.locator('#moving').evaluate(e=>e.hidden),true);
  // Destination observer was registered before source observer.
  await p.evaluate(()=>document.querySelector('#first').append(document.querySelector('#moving')));
  await p.waitForFunction(()=>!document.querySelector('#moving').hidden);
  await p.evaluate(()=>EnderStyle.selectsearch.init(document.querySelector('#secondSearch'))());
  assert.equal(await p.locator('#moving').evaluate(e=>e.hidden),false);
  await p.locator('#firstSearch').fill('alpha');assert.equal(await p.locator('#moving').evaluate(e=>e.hidden),true);
  await p.evaluate(()=>EnderStyle.selectsearch.init(document.querySelector('#firstSearch'))());
  assert.equal(await p.locator('#moving').evaluate(e=>e.hidden),false);
 }finally{await p.close();}
});
const textField='<div id="text" data-es-text-field data-es-text-threshold="2"><textarea id="txt" data-es-text-input maxlength="10">hello</textarea><span id="counter" data-es-text-counter hidden><span id="number" data-es-text-count>0</span>/<span id="max" data-es-text-maximum>Unset</span></span><span id="status" data-es-text-status data-es-text-near="Near" data-es-text-full="Full" data-es-text-over="Over" hidden>Original</span></div>';
test('text counter reflects changed maxlength and removal without rewriting the native value',async()=>{
 const p=await page(textField);
 try{
  assert.equal(await p.locator('#max').textContent(),'10');
  await p.locator('#txt').evaluate(e=>e.maxLength=4);
  await p.waitForFunction(()=>document.querySelector('#text').dataset.esTextLimit==='over');
  assert.equal(await p.locator('#max').textContent(),'4');assert.equal(await p.locator('#status').textContent(),'Over');assert.equal(await p.locator('#txt').inputValue(),'hello');
  await p.locator('#txt').evaluate(e=>e.maxLength=5);await p.waitForFunction(()=>document.querySelector('#text').dataset.esTextLimit==='full');
  await p.locator('#txt').evaluate(e=>e.removeAttribute('maxlength'));await p.waitForFunction(()=>!document.querySelector('#text').hasAttribute('data-es-text-limit'));
  assert.equal(await p.locator('#max').textContent(),'');assert.equal(await p.locator('#number').textContent(),'5');
 }finally{await p.close();}
});
test('text counter reflects dynamic remaining mode, threshold and localized label without new input',async()=>{
 const p=await page(textField);
 try{
  await p.locator('#text').evaluate(e=>{e.dataset.esTextMode='remaining';e.dataset.esTextThreshold='6';});
  await p.waitForFunction(()=>document.querySelector('#text').dataset.esTextLimit==='near');
  assert.equal(await p.locator('#status').textContent(),'Near');
  await p.locator('#status').evaluate(e=>e.dataset.esTextNear='Près de la limite');
  await p.waitForFunction(()=>document.querySelector('#status').textContent==='Près de la limite');
  await p.locator('#txt').evaluate(e=>e.maxLength=8);await p.waitForFunction(()=>document.querySelector('#number').textContent==='3');
  assert.equal(await p.locator('#txt').inputValue(),'hello');
 }finally{await p.close();}
});
test('text counter observer is disconnected on teardown and restores authored content',async()=>{
 const p=await page(textField);
 try{
  await p.evaluate(()=>{const root=document.querySelector('#text');const off=EnderStyle.textfield.init(root);document.querySelector('#txt').maxLength=2;off();});
  await p.waitForTimeout(80);assert.equal(await p.locator('#max').textContent(),'Unset');assert.equal(await p.locator('#status').textContent(),'Original');
  assert.ok(await p.locator('#counter').isHidden());assert.equal(await p.locator('#txt').getAttribute('maxlength'),'2');
  await p.evaluate(()=>EnderStyle.textfield.init(document.querySelector('#text')));
  assert.equal(await p.locator('#max').textContent(),'2');assert.equal(await p.locator('#status').textContent(),'Over');
 }finally{await p.close();}
});
