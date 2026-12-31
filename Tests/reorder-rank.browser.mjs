import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const cards=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'))['reorder.html'].cards;
const example=id=>cards.find(c=>c.id===id).html;
const order=p=>p.locator('[data-es-reorder-list]').first().locator(':scope > [data-es-reorder-item]').evaluateAll(rows=>rows.map(r=>r.dataset.esReorderItem));
const row=(p,id)=>p.locator('[data-es-reorder-item="'+id+'"]').first();
const field=(p,id)=>row(p,id).locator('[data-es-reorder-rank]').first();
const ranks=p=>p.locator('[data-es-reorder-list]').first().locator(':scope > [data-es-reorder-item] [data-es-reorder-rank]').evaluateAll(fields=>fields.map(e=>Number(e.value)));
async function setup(f,markup,{width=320,dir='ltr',javaScriptEnabled=true}={}){
 const p=await f.browser.newPage({viewport:{width,height:900},javaScriptEnabled,reducedMotion:'reduce'});
 await p.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style><html dir="'+dir+'"><body class="es-surface">'+markup+'</body></html>');
 await p.locator('html').evaluate((e,d)=>e.dir=d,dir);
 if(javaScriptEnabled)await p.addScriptTag({content:js});return p;
}
test('direct ranks relocate actual DOM rows in one event and preserve focus, form fields and valid ranks',async()=>{
 const f=await fixture();try{
  const p=await setup(f,'<form id="form">'+example('reorder-rank-vertical')+'<button id="submit" type="submit">Submit</button><button id="reset" type="reset">Reset</button></form><button id="outside">Outside</button>');
  await p.evaluate(()=>{
   window.changes=[];window.submits=0;
   document.querySelector('[data-es-reorder]').addEventListener('es:reorder-change',e=>changes.push(e.detail.order));
   document.getElementById('form').addEventListener('submit',e=>{e.preventDefault();submits++;});
   document.querySelectorAll('[data-es-reorder-rank]').forEach(e=>e.name=e.closest('[data-es-reorder-item]').dataset.esReorderItem);
   const other=document.createElement('input');other.name='other';other.value='Authored';other.defaultValue='Authored';document.querySelector('[data-es-reorder-item=a]').append(other);
  });
  const a=field(p,'a');await row(p,'a').locator('input[name=other]').fill('Edited');
  await a.fill('4');await a.press('Enter');assert.deepEqual(await order(p),['b','c','d','a']);assert.deepEqual(await ranks(p),[1,2,3,4]);
  assert.ok(await a.evaluate(e=>document.activeElement===e));assert.equal(await row(p,'a').locator('input[name=other]').inputValue(),'Edited');
  await a.fill('2');await p.locator('#outside').click();assert.deepEqual(await order(p),['b','a','c','d']);assert.deepEqual(await ranks(p),[1,2,3,4]);
  assert.equal(await p.evaluate(()=>changes.length),2);assert.equal(await p.evaluate(()=>submits),0);
  assert.deepEqual(await p.evaluate(()=>[...new FormData(document.getElementById('form'))].filter(([k])=>k!=='other')),[['b','1'],['a','2'],['c','3'],['d','4']]);
  await p.locator('#reset').click();assert.deepEqual(await order(p),['b','a','c','d']);assert.deepEqual(await ranks(p),[1,2,3,4]);assert.equal(await row(p,'a').locator('input[name=other]').inputValue(),'Authored');
  await p.close();
 }finally{await f.close();}
});
test('numeric controls reject invalid ranks and cannot cross fixed rows; arrows keep ranks synchronized',async()=>{
 const f=await fixture();try{
  const p=await setup(f,example('reorder-rank-horizontal'),{dir:'rtl'});
  assert.equal(await field(p,'c').isDisabled(),true);
  assert.equal(await row(p,'a').locator('[data-es-reorder-up] .es-reorder__direction').evaluate(e=>getComputedStyle(e).transform),'matrix(-1, 0, 0, 1, 0, 0)');
  assert.deepEqual(await field(p,'a').evaluate(e=>[e.min,e.max]),['1','2']);
  assert.deepEqual(await field(p,'e').evaluate(e=>[e.min,e.max]),['4','5']);
  for(const invalid of ['1','4.5','99','']){
   await field(p,'e').fill(invalid);await field(p,'e').press('Enter');
   assert.equal(await field(p,'e').inputValue(),'5');assert.deepEqual(await order(p),['a','b','c','d','e']);
   assert.match(await p.locator('[data-es-reorder-status]').textContent(),/4.*5/);
  }
  await field(p,'e').fill('4');await field(p,'e').press('Enter');
  assert.deepEqual(await order(p),['a','b','c','e','d']);assert.deepEqual(await ranks(p),[1,2,3,4,5]);
  await row(p,'b').locator('[data-es-reorder-up]').click();assert.deepEqual(await order(p),['b','a','c','e','d']);assert.deepEqual(await ranks(p),[1,2,3,4,5]);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1920,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await p.locator('[data-es-reorder-list]').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length>1));
  await p.close();
 }finally{await f.close();}
});
test('disposal restores authored numeric attributes; no-JS fallback leaves labels visible',async()=>{
 const f=await fixture();try{
  const p=await setup(f,example('reorder-rank-vertical'));
  const root=p.locator('[data-es-reorder]');const a=field(p,'a');
  await a.fill('3');await a.press('Enter');assert.deepEqual(await order(p),['b','c','a','d']);
  await root.evaluate(e=>EnderStyle.reorder.init(e)());
  assert.equal(await a.inputValue(),'1');assert.equal(await a.getAttribute('min'),'1');assert.equal(await a.getAttribute('max'),'4');assert.equal(await a.getAttribute('step'),'1');assert.ok(await a.isHidden());
  await root.evaluate(e=>EnderStyle.reorder.init(e));assert.equal(await a.inputValue(),'3');assert.ok(await a.isVisible());
  await p.close();
  const native=await setup(f,example('reorder-rank-horizontal'),{javaScriptEnabled:false});assert.equal(await native.locator('[data-es-reorder-label]').count(),5);assert.ok(await field(native,'a').isHidden());assert.ok(await native.locator('[data-es-reorder-label]').first().isVisible());await native.close();
 }finally{await f.close();}
});
test('rank limits respect hidden rows and unrelated children; fallback honors intentional external focus',async()=>{
 const f=await fixture();try{
  const p=await setup(f,example('reorder-rank-vertical')+'<button id="outside">Outside</button>');
  await p.evaluate(()=>{
   const list=document.querySelector('[data-es-reorder-list]');const b=list.children[1];b.hidden=true;
   EnderStyle.reorder.init(document.querySelector('[data-es-reorder]')).refresh();
  });
  assert.equal(await field(p,'a').isDisabled(),true);assert.deepEqual(await field(p,'d').evaluate(e=>[e.min,e.max]),['3','4']);
  await p.evaluate(()=>{
   const list=document.querySelector('[data-es-reorder-list]');list.children[1].hidden=false;
   const irrelevant=document.createElement('li');irrelevant.textContent='Other';list.insertBefore(irrelevant,list.children[2]);
   EnderStyle.reorder.init(document.querySelector('[data-es-reorder]')).refresh();
   Object.defineProperty(list,'moveBefore',{value:undefined,configurable:true});
   customElements.define('rank-focus-transfer',class extends HTMLElement{disconnectedCallback(){document.getElementById('outside').focus();}});
   list.children[0].append(document.createElement('rank-focus-transfer'));
  });
  assert.deepEqual(await field(p,'a').evaluate(e=>[e.min,e.max]),['1','2']);
  await field(p,'a').fill('2');await field(p,'a').press('Enter');assert.deepEqual(await order(p),['b','a','c','d']);
  assert.ok(await p.locator('#outside').evaluate(e=>e===document.activeElement));await p.close();
 }finally{await f.close();}
});
