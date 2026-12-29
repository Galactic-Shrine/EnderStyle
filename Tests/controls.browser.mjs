import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('native radio choice and switch support keyboard, forms and disabled state without JS',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:950}});
 try{await p.goto(f.url.replace('index.html','controls.html'));const standard=p.getByRole('radio',{name:'Standard'});assert.equal(await standard.isChecked(),true);await standard.focus();await p.keyboard.press('ArrowRight');assert.equal(await p.getByRole('radio',{name:'Large'}).isChecked(),true);
 const toggle=p.getByRole('switch',{name:'Aperçu automatique'});await toggle.focus();await p.keyboard.press('Space');assert.equal(await toggle.isChecked(),true);assert.equal(await p.getByRole('switch',{name:'Réservé'}).isDisabled(),true);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('native range updates linked output and follows form reset',async()=>{
 const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','controls.html'));const r=p.locator('#volume');await r.focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('#volume-value').textContent(),'55%');await p.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('#volume-value').value==='50%');assert.equal(await r.inputValue(),'50');
 }finally{await p.close();}
});
test('input groups fit small screens and validation/file remain native',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{await p.goto(f.url.replace('index.html','controls.html'));await p.locator('#email').fill('bad');assert.equal(await p.locator('#email').evaluate(e=>e.validity.typeMismatch),true);await p.locator('#email').fill('nom@exemple.test');assert.equal(await p.locator('#email').evaluate(e=>e.checkValidity()),true);
 await p.locator('#attachment').setInputFiles({name:'demo.txt',mimeType:'text/plain',buffer:Buffer.from('fixture')});assert.equal(await p.locator('#attachment').evaluate(e=>e.files[0].name),'demo.txt');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
