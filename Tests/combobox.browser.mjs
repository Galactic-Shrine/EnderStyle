import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const markup=(id,{multiple=false,free=false,button=false,required=false}={})=>`<div class="es-combobox" id="${id}" data-es-combobox ${free?'data-es-combobox-free':''}><label for="${id}-source">Fruit</label><select class="es-select" name="${id}" id="${id}-source" data-es-combobox-source ${multiple?'multiple':''} ${required?'required':''}><option value="" ${multiple?'':'selected'} disabled>Choose</option><optgroup label="Fruit"><option value="apple">Apple</option><option value="pear">Pear</option></optgroup><optgroup label="Other"><option value="banana">Banana</option><option value="blocked" disabled>Blocked</option></optgroup></select><div class="es-combobox__ui" data-es-combobox-ui hidden><ul class="es-combobox__chips" data-es-combobox-chips></ul><div class="es-combobox__editor">${button?'':'<input class="es-input" type="search" data-es-combobox-input aria-label="Search">'}<button class="es-button es-button--secondary" type="button" data-es-combobox-toggle><span data-es-combobox-label>Choose</span></button></div><div class="es-combobox__popup" data-es-combobox-popup hidden>${button?'<input class="es-input" type="search" data-es-combobox-input aria-label="Search">':''}<ul class="es-combobox__options" data-es-combobox-options></ul><p data-es-combobox-status class="es-combobox__status" role="status"></p></div></div></div>`;
async function open({js=true}={}){
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:js});
 await p.route('**/Demo/combobox-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><form id="form">${markup('single',{required:true})}${markup('multi',{multiple:true,free:true})}${markup('button',{button:true})}<button type="reset">Reset</button><button type="submit">Submit</button></form>`}));
 await p.goto(f.url.replace('index.html','combobox-fixture.html'));
 return p;
}
test('single combobox filters, groups, keyboard, selected state and form value',async()=>{
 const p=await open();try{
  const root=p.locator('#single'),input=root.getByRole('combobox');
  await input.focus();assert.equal(await input.getAttribute('aria-expanded'),'true');
  await input.fill('pear');assert.equal(await root.getByRole('option').count(),1);
  await input.press('Enter');assert.equal(await root.locator('select').inputValue(),'pear');
  assert.equal(await input.inputValue(),'Pear');assert.equal(await input.getAttribute('aria-expanded'),'false');
  assert.equal(await p.evaluate(()=>new FormData(document.querySelector('form')).get('single')),'pear');
  await root.locator('[data-es-combobox-toggle]').click();
  assert.equal(await root.getByRole('group',{name:'Fruit'}).count(),1);
  assert.equal(await root.getByRole('option',{name:'Blocked'}).getAttribute('aria-disabled'),'true');
  await root.getByRole('option',{name:'Apple'}).click();assert.equal(await root.locator('select').inputValue(),'apple');
 }finally{await p.close();}
});
test('multiple choices, free entry chips and native reset',async()=>{
 const p=await open();try{
  const root=p.locator('#multi'),input=root.getByRole('combobox');
  await input.focus();await input.fill('apple');await input.press('Enter');
  await input.fill('Kiwi');await input.press('Enter');
  assert.deepEqual(await p.evaluate(()=>new FormData(document.querySelector('form')).getAll('multi')),['apple','Kiwi']);
  assert.equal(await root.locator('.es-chip').count(),2);
  await root.getByRole('button',{name:'Remove Apple'}).click();
  assert.deepEqual(await p.evaluate(()=>new FormData(document.querySelector('form')).getAll('multi')),['Kiwi']);
  await input.press('Escape');
  await p.getByRole('button',{name:'Reset'}).click();
  await p.waitForFunction(()=>document.querySelector('#multi select').selectedOptions.length===0);
  assert.equal(await root.locator('option[value=Kiwi]').count(),0);
 }finally{await p.close();}
});
test('button mode, actual native validation, dynamic options, disabled and dispose',async()=>{
 const p=await open();try{
  const button=p.locator('#button');await button.locator('[data-es-combobox-toggle]').click();
  assert.ok(await button.getByRole('combobox').isVisible());
  await button.getByRole('combobox').fill('banana');await button.getByRole('combobox').press('Enter');
  assert.equal(await button.locator('select').inputValue(),'banana');
  assert.ok(await button.locator('[data-es-combobox-toggle]').evaluate(e=>document.activeElement===e));
  await p.getByRole('button',{name:'Submit'}).click();
  assert.equal(await p.locator('#single [data-es-combobox-input]').getAttribute('aria-invalid'),'true');
  await p.locator('#single select').evaluate(e=>{e.append(new Option('Mango','mango'));});
  await p.locator('#single [data-es-combobox-input]').fill('mango');
  await p.locator('#single [data-es-combobox-input]').press('Enter');
  assert.equal(await p.locator('#single select').inputValue(),'mango');
  await p.locator('#single select').evaluate(e=>e.disabled=true);
  await p.waitForFunction(()=>document.querySelector('#single [data-es-combobox-input]').disabled);
  const disposed=await p.locator('#multi').evaluate(e=>{const a=EnderStyle.combobox.init(e),b=EnderStyle.combobox.init(e);a();a();return {same:a===b,hidden:e.querySelector('[data-es-combobox-ui]').hidden,source:e.querySelector('select').hasAttribute('data-es-combobox-enhanced')};});
  assert.deepEqual(disposed,{same:true,hidden:true,source:false});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
test('native selects remain visible and functional without JavaScript',async()=>{
 const p=await open({js:false});try{
  assert.ok(await p.locator('#single select').isVisible());
  assert.ok(await p.locator('#single [data-es-combobox-ui]').isHidden());
  await p.locator('#single select').selectOption('apple');
  assert.equal(await p.locator('#single select').inputValue(),'apple');
 }finally{await p.close();}
});
