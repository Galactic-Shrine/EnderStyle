import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(value='ready'){
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 await p.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style><button id="outside">Outside</button><form id="form" data-es-stepper><ol class="es-stepper__steps"><li>First</li><li>Second</li></ol><section data-es-step id="p1"><h2 id="h1">First</h2><input id="a" name="a" required value="'+value+'"></section><section data-es-step id="p2"><h2 id="h2">Second</h2><input id="b" name="b" required value="ready"></section><div class="es-stepper__actions"><button id="prev" type="button" data-es-step-prev>Prev</button><button id="next" type="button" data-es-step-next>Next</button><button id="done" type="submit" data-es-step-complete>Done</button></div></form>');
 await p.evaluate(()=>{window.submissions=[];form.addEventListener('submit',e=>{e.preventDefault();submissions.push([...new FormData(form)]);});});
 await p.addScriptTag({content:js});return p;
}
test('Enter in a valid earlier step advances rather than submitting the hidden final button',async()=>{
 const p=await page();
 try{
  await p.locator('#a').press('Enter');
  assert.deepEqual(await p.evaluate(()=>[p1.hidden,p2.hidden,submissions.length,document.activeElement.id]),[true,false,0,'h2']);
  await p.locator('#b').press('Enter');
  assert.deepEqual(await p.evaluate(()=>submissions),[[['a','ready'],['b','ready']]]);
 }finally{await p.close();}
});
test('Enter validates the current step before advancing',async()=>{
 const p=await page('');
 try{
  await p.locator('#a').press('Enter');
  assert.deepEqual(await p.evaluate(()=>[p1.hidden,p2.hidden,submissions.length,document.activeElement.id]),[false,true,0,'a']);
  await p.locator('#a').fill('valid');
  await p.locator('#a').press('Enter');
  assert.deepEqual(await p.evaluate(()=>[p1.hidden,p2.hidden,submissions.length]),[true,false,0]);
 }finally{await p.close();}
});
test('hidden completion and unavailable navigation controls ignore synthetic clicks',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>done.click());
  assert.equal(await p.evaluate(()=>submissions.length),0);
  await p.evaluate(()=>{next.inert=true;next.click();});
  assert.equal(await p.locator('#p1').isVisible(),true);
  await p.evaluate(()=>{next.inert=false;next.setAttribute('aria-disabled','true');next.click();});
  assert.equal(await p.locator('#p1').isVisible(),true);
  await p.evaluate(()=>{next.removeAttribute('aria-disabled');next.click();prev.inert=true;prev.click();});
  assert.equal(await p.locator('#p2').isVisible(),true);
  await p.evaluate(()=>{done.setAttribute('aria-disabled','true');done.click();});
  assert.equal(await p.evaluate(()=>submissions.length),0);
  await p.evaluate(()=>{done.removeAttribute('aria-disabled');done.click();});
  assert.equal(await p.evaluate(()=>submissions.length),1);
 }finally{await p.close();}
});
test('native reset returns focus to the initial step only if a focused field is hidden',async()=>{
 const p=await page();
 try{
  await p.locator('#next').click();await p.locator('#b').focus();
  await p.evaluate(()=>form.reset());
  await p.waitForTimeout(70);
  assert.deepEqual(await p.evaluate(()=>[p1.hidden,p2.hidden,document.activeElement.id]),[false,true,'h1']);
  await p.locator('#next').click();await p.locator('#outside').focus();
  await p.evaluate(()=>form.reset());
  await p.waitForTimeout(70);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
 }finally{await p.close();}
});

test('an application-canceled implicit click does not advance the step',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>form.addEventListener('click',e=>{if(e.target===done)e.preventDefault();},{capture:true,once:true}));
  await p.locator('#a').press('Enter');
  assert.deepEqual(await p.evaluate(()=>[p1.hidden,p2.hidden,submissions.length]),[false,true,0]);
  await p.locator('#a').press('Enter');
  assert.deepEqual(await p.evaluate(()=>[p1.hidden,p2.hidden,submissions.length]),[true,false,0]);
 }finally{await p.close();}
});
