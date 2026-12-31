import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f,source,css,layout;
before(async()=>{f=await fixture();source=await readFile(new URL('../Src/Js/Kanban.js',import.meta.url),'utf8');css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'))['kanban.html'].cards;});
after(async()=>{if(f)await f.close();});
async function tab(index=0,options={},script=true,body){const p=await f.browser.newPage(options);await p.setContent(`<!doctype html><html lang="fr" data-es-theme="ender"><style>${css}</style><body>${body??layout[index].html}${script?'<script>'+source+'</script>':''}</body></html>`);return p;}
const card=(p,id)=>p.locator(`[data-es-kanban-card="${id}"]`);const col=(p,id)=>p.locator(`[data-es-kanban-column="${id}"]`);const state=(p,id)=>card(p,id).locator('[data-es-kanban-state]');const status=p=>p.locator('[data-es-kanban-status]');
async function position(p,id){return card(p,id).evaluate(e=>e.closest('[data-es-kanban-column]').dataset.esKanbanColumn);}
test('native status fields and form values remain usable without scripting',async()=>{
 const p=await tab(3,{javaScriptEnabled:false,viewport:{width:320,height:900}},false);try{
  assert.ok(await state(p,1).isVisible());assert.ok(await card(p,1).locator('[data-es-kanban-handle]').isHidden());assert.ok(await col(p,'todo').locator('[data-es-kanban-count]').isHidden());
  await state(p,1).selectOption('done');assert.equal(await position(p,1),'todo');assert.equal(await p.locator('form').evaluate(f=>new FormData(f).get('state[1]')),'done');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('select moves the original card, preserves native fields, counts and focus',async()=>{
 const p=await tab(3);try{
  await card(p,1).locator('input').fill('ES-edited');await p.evaluate(()=>{window.originalCard=document.querySelector('[data-es-kanban-card="1"]');window.originalField=originalCard.querySelector('input');window.events=[];const select=originalCard.querySelector('select');select.addEventListener('input',()=>events.push('input:'+select.value));select.addEventListener('change',()=>events.push('change:'+select.value));document.querySelector('[data-es-kanban]').addEventListener('enderstyle:kanban-move',e=>events.push(e.detail.fromState+'>'+e.detail.toState));});
  await state(p,1).focus();await state(p,1).selectOption('doing');assert.equal(await position(p,1),'doing');assert.ok(await p.evaluate(()=>originalCard===document.querySelector('[data-es-kanban-card="1"]')&&originalField===originalCard.querySelector('input')));assert.equal(await card(p,1).locator('input').inputValue(),'ES-edited');assert.ok(await state(p,1).evaluate(e=>e===document.activeElement));
  assert.equal(await col(p,'todo').locator('[data-es-kanban-count]').textContent(),'0');assert.equal(await col(p,'doing').locator('[data-es-kanban-count]').textContent(),'2');assert.match(await status(p).textContent(),/Conception.*En cours/);assert.deepEqual(await p.evaluate(()=>events),['todo>doing','input:doing','change:doing']);assert.deepEqual(await p.locator('form').evaluate(f=>[new FormData(f).get('state[1]'),new FormData(f).get('reference[1]')]),['doing','ES-edited']);
 }finally{await p.close();}
});
test('full columns, disabled transitions and fixed cards are rejected without changing values',async()=>{
 const p=await tab(1);try{
  assert.equal(await col(p,'doing').locator('[data-es-kanban-count]').textContent(),'1 / 1');assert.ok(await col(p,'doing').evaluate(e=>e.hasAttribute('data-es-kanban-full')));
  await state(p,1).selectOption('doing');assert.equal(await position(p,1),'todo');assert.equal(await state(p,1).inputValue(),'todo');assert.match(await status(p).textContent(),/atteint sa limite/);
  await state(p,1).evaluate(e=>{e.value='done';e.dispatchEvent(new Event('input',{bubbles:true}));});assert.equal(await state(p,1).inputValue(),'todo');assert.match(await status(p).textContent(),/indisponible/);
  assert.ok(await state(p,3).isDisabled());assert.ok(await card(p,3).locator('[data-es-kanban-handle]').isHidden());await state(p,3).evaluate(e=>{e.value='todo';e.dispatchEvent(new Event('change',{bubbles:true}));});assert.equal(await position(p,3),'done');assert.equal(await state(p,3).inputValue(),'done');
  await state(p,2).selectOption('todo');assert.equal(await col(p,'doing').locator('[data-es-kanban-count]').textContent(),'0 / 1');await state(p,1).selectOption('doing');assert.equal(await position(p,1),'doing');assert.equal(await col(p,'doing').locator('[data-es-kanban-count]').textContent(),'1 / 1');
  await col(p,'doing').evaluate(e=>e.dataset.esKanbanMax='2');await p.waitForFunction(()=>document.querySelector('[data-es-kanban-column="doing"] [data-es-kanban-count]').textContent==='1 / 2');await state(p,2).selectOption('doing');assert.equal(await position(p,2),'doing');
 }finally{await p.close();}
});
test('internal drag handles move cards and emit native events, external drop data is ignored',async()=>{
 const p=await tab(0,{viewport:{width:1100,height:800}});try{
  await p.evaluate(()=>{window.events=[];const r=document.querySelector('[data-es-kanban]');r.addEventListener('input',e=>events.push('input:'+e.target.value));r.addEventListener('change',e=>events.push('change:'+e.target.value));r.addEventListener('enderstyle:kanban-move',e=>events.push('move:'+e.detail.toState));});
  const grip=card(p,1).locator('[data-es-kanban-handle]');assert.equal(await grip.getAttribute('draggable'),'true');await grip.dragTo(col(p,'done').locator('[data-es-kanban-list]'));await p.waitForFunction(()=>document.querySelector('[data-es-kanban-card="1"]').closest('[data-es-kanban-column]').dataset.esKanbanColumn==='done');assert.equal(await state(p,1).inputValue(),'done');assert.deepEqual(await p.evaluate(()=>events),['input:done','change:done','move:done']);assert.equal(await p.locator('[data-es-kanban-dragging],[data-es-kanban-drop-target]').count(),0);
  await col(p,'todo').evaluate(e=>{const data=new DataTransfer();data.setData('application/x-enderstyle-kanban','move');e.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:data}));});assert.equal(await position(p,1),'done');assert.equal(await p.evaluate(()=>events.length),3);
 }finally{await p.close();}
});
test('native form reset restores default assignments, order and field values, and respects cancellation',async()=>{
 const p=await tab(3);try{
  await card(p,1).locator('input').fill('changed');await state(p,1).selectOption('done');await state(p,2).selectOption('done');assert.deepEqual(await col(p,'done').locator('[data-es-kanban-card]').evaluateAll(els=>els.map(e=>e.dataset.esKanbanCard)),['3','1','2']);
  await p.locator('form').evaluate(f=>f.addEventListener('reset',e=>e.preventDefault(),{once:true}));await p.getByRole('button',{name:'Réinitialiser'}).click();assert.equal(await position(p,1),'done');assert.equal(await card(p,1).locator('input').inputValue(),'changed');
  await p.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('[data-es-kanban-card="1"]').closest('[data-es-kanban-column]').dataset.esKanbanColumn==='todo');assert.equal(await position(p,2),'doing');assert.equal(await position(p,3),'done');assert.equal(await card(p,1).locator('input').inputValue(),'ES-101');assert.match(await status(p).textContent(),/réinitialisé/);
 }finally{await p.close();}
});
test('move veto and replacement during callback leave the current instance in control',async()=>{
 const p=await tab();try{
  await p.evaluate(()=>{const root=document.querySelector('[data-es-kanban]');window.dispose=EnderStyle.kanban.init(root);if(dispose!==EnderStyle.kanban.init(root))throw Error('not idempotent');root.addEventListener('enderstyle:kanban-before-move',e=>e.preventDefault(),{once:true});window.moves=0;root.addEventListener('enderstyle:kanban-move',()=>moves++);});await state(p,1).selectOption('doing');assert.equal(await state(p,1).inputValue(),'todo');assert.equal(await position(p,1),'todo');assert.match(await status(p).textContent(),/annulé/);assert.equal(await p.evaluate(()=>moves),0);
  await p.evaluate(()=>{const root=document.querySelector('[data-es-kanban]');root.addEventListener('enderstyle:kanban-before-move',()=>{dispose();window.replacement=EnderStyle.kanban.init(root);},{once:true});});await state(p,1).selectOption('done');assert.equal(await position(p,1),'done');assert.equal(await p.evaluate(()=>moves),0);await p.evaluate(()=>dispose());assert.ok(await card(p,1).locator('[data-es-kanban-handle]').isVisible());await state(p,1).selectOption('todo');assert.equal(await position(p,1),'todo');assert.equal(await p.evaluate(()=>moves),1);
  await p.evaluate(()=>replacement());assert.ok(await card(p,1).locator('[data-es-kanban-handle]').isHidden());assert.ok(await col(p,'todo').locator('[data-es-kanban-count]').isHidden());assert.equal(await state(p,1).inputValue(),'todo');
 }finally{await p.close();}
});
test('dynamic card moves across boards and external fieldset preserve authored presentation',async()=>{
 const p=await tab(0,{},true,'<fieldset>'+layout[0].html+layout[2].html+'</fieldset>');try{
  await p.locator('fieldset').evaluate(e=>e.disabled=true);await p.waitForFunction(()=>[...document.querySelectorAll('[data-es-kanban-handle]')].every(e=>e.hidden));await p.locator('fieldset').evaluate(e=>e.disabled=false);await p.waitForFunction(()=>[...document.querySelectorAll('[data-es-kanban-handle]')].every(e=>!e.hidden));
  await p.evaluate(()=>{const [a,b]=document.querySelectorAll('[data-es-kanban]');window.first=EnderStyle.kanban.init(a);window.second=EnderStyle.kanban.init(b);const moved=a.querySelector('[data-es-kanban-card="2"]');b.querySelector('[data-es-kanban-column="todo"] [data-es-kanban-list]').append(moved);second.refresh();first.refresh();first();});
  const second=p.locator('[data-es-kanban]').nth(1);assert.equal(await second.locator('[data-es-kanban-column="todo"] [data-es-kanban-count]').textContent(),'2');assert.ok(await second.locator('[data-es-kanban-card="2"]').first().locator('[data-es-kanban-handle]').isVisible());await p.evaluate(()=>window.second());assert.ok(await second.locator('[data-es-kanban-card="2"]').last().locator('[data-es-kanban-handle]').isHidden());
 }finally{await p.close();}
});
test('compact RTL board wraps within the viewport, including forced-color selection',async()=>{
 const p=await tab(2,{viewport:{width:320,height:900}});try{
  assert.equal(await p.locator('[data-es-kanban]').evaluate(e=>getComputedStyle(e).direction),'rtl');await state(p,1).selectOption('done');assert.equal(await position(p,1),'done');
  for(const theme of ['light','dark','ender','auto']){await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await p.locator('[data-es-kanban]').evaluate(e=>e.scrollWidth<=e.clientWidth+1));}
  await p.emulateMedia({forcedColors:'active'});assert.equal(await col(p,'todo').evaluate(e=>getComputedStyle(e).borderTopWidth),'1px');
 }finally{await p.close();}
});

test('drag teardown during input stops obsolete change and preserves new board instance',async()=>{
 const p=await tab(0,{viewport:{width:1100,height:800}});try{
  await p.evaluate(()=>{const root=document.querySelector('[data-es-kanban]'),select=root.querySelector('[data-es-kanban-card="1"] select');window.disposer=EnderStyle.kanban.init(root);window.changes=0;window.moves=0;select.addEventListener('change',()=>changes++);root.addEventListener('enderstyle:kanban-move',()=>moves++);select.addEventListener('input',()=>{disposer();window.newDisposer=EnderStyle.kanban.init(root);},{once:true});});
  await card(p,1).locator('[data-es-kanban-handle]').dragTo(col(p,'done').locator('[data-es-kanban-list]'));await p.waitForFunction(()=>document.querySelector('[data-es-kanban-card="1"]').closest('[data-es-kanban-column]').dataset.esKanbanColumn==='done');assert.equal(await state(p,1).inputValue(),'done');assert.deepEqual(await p.evaluate(()=>[changes,moves]),[0,0]);await p.evaluate(()=>disposer());assert.ok(await card(p,1).locator('[data-es-kanban-handle]').isVisible());await state(p,1).selectOption('todo');assert.equal(await position(p,1),'todo');assert.deepEqual(await p.evaluate(()=>[changes,moves]),[1,1]);
 }finally{await p.close();}
});
test('columns in different native forms cannot exchange cards or their values',async()=>{
 const p=await tab(0,{},true,layout[0].html.replaceAll('<ul class="es-kanban__list"','<form><ul class="es-kanban__list"').replaceAll('</ul>','</ul></form>'));try{
  assert.ok(await state(p,1).evaluate(e=>!!e.form));await state(p,1).selectOption('done');assert.equal(await position(p,1),'todo');assert.equal(await state(p,1).inputValue(),'todo');assert.match(await status(p).textContent(),/indisponible/);assert.equal(await col(p,'todo').locator('form').evaluate(f=>new FormData(f).get('state[1]')),'todo');assert.equal(await col(p,'done').locator('form').evaluate(f=>new FormData(f).get('state[1]')),null);
 }finally{await p.close();}
});

test('native select keyboard navigation moves the card and retains its focused field',async()=>{
 const p=await tab(0);try{
  const select=state(p,1);await select.focus();await p.keyboard.press('ArrowDown');if(await select.inputValue()==='todo'){await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');}assert.equal(await select.inputValue(),'doing');assert.equal(await position(p,1),'doing');await p.waitForFunction(()=>document.activeElement===document.querySelector('[data-es-kanban-card="1"] select'));await p.keyboard.press('ArrowDown');if(await select.inputValue()==='doing'){await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');}assert.equal(await select.inputValue(),'done');assert.equal(await position(p,1),'done');await p.waitForFunction(()=>document.activeElement===document.querySelector('[data-es-kanban-card="1"] select'));
 }finally{await p.close();}
});

test('native picker focus is restored after non-atomic DOM movement fallback',async()=>{
 const p=await tab(0);try{
  await p.evaluate(()=>{Element.prototype.moveBefore=undefined;});const select=state(p,1);await select.focus();await p.keyboard.press('ArrowDown');if(await select.inputValue()==='todo'){await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');}assert.equal(await select.inputValue(),'doing');assert.equal(await position(p,1),'doing');await p.waitForFunction(()=>document.activeElement===document.querySelector('[data-es-kanban-card="1"] select'));
 }finally{await p.close();}
});
