import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup=id=>`<form class="es-page-list" id="${id}" data-es-page-list data-es-bulk data-es-filter data-es-page-size="3">
<div data-es-filter-controls hidden><input type="search" aria-label="Search" data-es-filter-query></div>
<div data-es-bulk-controls hidden><label><input type="checkbox" data-es-bulk-all>All</label><output data-es-bulk-count>0</output></div>
<ul>${['Alpha','Beta','Gamma','Delta','Epsilon','Zeta','Hidden'].map((name,i)=>`<li data-es-page-item data-es-filter-item data-id="${i}"${i===6?' hidden':''}><label><input type="checkbox" name="selected" value="${i}" data-es-bulk-item>${name}</label></li>`).join('')}</ul>
<p data-es-filter-empty hidden>Empty</p>
<div class="es-page-list__controls" data-es-page-controls hidden><select data-es-page-size aria-label="Size"><option value="2">2</option><option value="3" selected>3</option><option value="6">6</option></select><nav><ul class="es-pagination"><li><button type="button" data-es-page-prev>Previous</button></li><li><button type="button" data-es-page-next>Next</button></li></ul></nav><output tabindex="-1" data-es-page-status data-es-page-message="{page}/{pages} · {total} · {start}–{end}">0/0</output></div>
<button type="reset">Reset</button><button type="button" class="outside">Outside</button></form>`;
async function mounted(options={},two=false){
 const p=await f.browser.newPage(options);p.setDefaultTimeout(5000);
 await p.route('**/Demo/pagelist-fixture.html',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script></head><body>${markup('pages-a')}${two?markup('pages-b'):''}</body></html>`}));
 await p.goto(f.url.replace('index.html','pagelist-fixture.html'));return p;
}
const root=(p,id='pages-a')=>p.locator('#'+id);
const status=(p,id)=>root(p,id).locator('[data-es-page-status]');
const next=(p,id)=>root(p,id).locator('[data-es-page-next]');
const prev=(p,id)=>root(p,id).locator('[data-es-page-prev]');
const visible=(p,id)=>root(p,id).locator('[data-es-page-item]:visible').evaluateAll(nodes=>nodes.map(e=>e.dataset.id));
test('native local pagination displays only the selected page, preserves identity and boundary focus',async()=>{
 const p=await mounted();try{
 assert.equal(await status(p).textContent(),'1/2 · 6 · 1–3');assert.deepEqual(await visible(p),['0','1','2']);
 assert.ok(await prev(p).isDisabled());assert.ok(await next(p).isEnabled());
 await root(p).locator('[data-id="0"]').evaluate(e=>e.__identity=17);
 await next(p).focus();await p.keyboard.press('Enter');assert.equal(await status(p).textContent(),'2/2 · 6 · 4–6');
 assert.deepEqual(await visible(p),['3','4','5']);assert.ok(await next(p).isDisabled());
 assert.ok(await prev(p).evaluate(e=>e===document.activeElement));
 await prev(p).click();assert.equal(await root(p).locator('[data-id="0"]').evaluate(e=>e.__identity),17);
 }finally{await p.close();}
});
test('filter results determine page counts and clamp the current page; empty state is correct',async()=>{
 const p=await mounted();try{
 await next(p).click();await root(p).getByRole('searchbox').fill('Alpha');
 await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-page-status]').textContent==='1/1 · 1 · 1–1');
 assert.deepEqual(await visible(p),['0']);
 await root(p).getByRole('searchbox').fill('nothing');
 await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-page-status]').textContent==='0/0 · 0 · 0–0');
 assert.deepEqual(await visible(p),[]);assert.ok(await root(p).locator('[data-es-filter-empty]').isVisible());
 assert.ok(await next(p).isDisabled()&&await prev(p).isDisabled());
 await root(p).getByRole('searchbox').fill('');await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-page-status]').textContent==='1/2 · 6 · 1–3');
 }finally{await p.close();}
});
test('insertion, removal and page size changes preserve values and clamp pages',async()=>{
 const p=await mounted();try{
 await root(p).getByRole('combobox').selectOption('2');assert.equal(await status(p).textContent(),'1/3 · 6 · 1–2');
 await next(p).click();await next(p).click();assert.deepEqual(await visible(p),['4','5']);
 await root(p).locator('[data-id="5"] input').check();
 await root(p).evaluate(e=>{e.querySelector('[data-id="4"]').remove();e.querySelector('[data-id="3"]').remove();});
 await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-page-status]').textContent==='2/2 · 4 · 3–4');
 assert.deepEqual(await visible(p),['2','5']);assert.ok(await root(p).locator('[data-id="5"] input').isChecked());
 await root(p).evaluate(e=>{const el=document.createElement('li');el.dataset.esPageItem='';el.dataset.id='new';el.textContent='New';e.querySelector('ul').append(el);});
 await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-page-status]').textContent==='2/3 · 5 · 3–4');
 await next(p).click();assert.deepEqual(await visible(p),['new']);
 }finally{await p.close();}
});
test('owner changes preserve hidden provenance when paginated nodes move between roots',async()=>{
 const p=await mounted({},true);try{
 await next(p).click();
 await p.evaluate(()=>{const a=document.querySelector('#pages-a [data-id="1"]');document.querySelector('#pages-b ul').prepend(a);});
 await p.waitForFunction(()=>document.querySelector('#pages-b [data-es-page-status]').textContent==='1/3 · 7 · 1–3');
 assert.equal(await root(p,'pages-b').locator('[data-id="1"]').first().isVisible(),true);
 assert.equal(await root(p).locator('[data-id="1"]').count(),0);
 await p.evaluate(()=>{const item=document.querySelector('#pages-b li[data-id="1"]');document.body.append(item);});
 await p.waitForFunction(()=>!document.querySelector('body > li[data-id="1"]').hasAttribute('data-es-page-excluded'));
 }finally{await p.close();}
});
test('native size reset honors cancellation and resets pagination after default action',async()=>{
 const p=await mounted();try{
 const r=root(p);await r.getByRole('combobox').selectOption('2');await next(p).click();
 await r.evaluate(e=>e.addEventListener('reset',x=>x.preventDefault(),{once:true}));await r.getByRole('button',{name:'Reset'}).click();
 assert.equal(await r.getByRole('combobox').inputValue(),'2');assert.equal(await status(p).textContent(),'2/3 · 6 · 3–4');
 await r.getByRole('button',{name:'Reset'}).click();await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-page-status]').textContent==='1/2 · 6 · 1–3');
 assert.equal(await r.getByRole('combobox').inputValue(),'3');
 }finally{await p.close();}
});
test('visible bulk selection only affects current page; all scope includes other pages',async()=>{
 const p=await mounted();try{
 const r=root(p),master=r.locator('[data-es-bulk-all]');
 await master.check();assert.deepEqual(await r.evaluate(e=>[...new FormData(e).getAll('selected')]),['0','1','2']);
 await next(p).click();await p.waitForFunction(()=>!document.querySelector('#pages-a [data-es-bulk-all]').checked);await master.check();
 assert.equal(await r.locator('[data-es-bulk-count]').textContent(),'6');
 await r.evaluate(e=>e.dataset.esBulkScope='all');await p.waitForFunction(()=>document.querySelector('#pages-a [data-es-bulk-all]').indeterminate);
 await master.check();assert.equal(await r.locator('[data-es-bulk-count]').textContent(),'7');
 }finally{await p.close();}
});
test('programmatic paging preserves application focus, moves hidden-item focus and supports idempotent disposal',async()=>{
 const p=await mounted();try{
 const r=root(p);
 await r.locator('.outside').focus();await r.evaluate(e=>EnderStyle.pagelist.init(e).goTo(2));
 assert.ok(await r.locator('.outside').evaluate(e=>document.activeElement===e));
 await r.locator('[data-id="3"] input').focus();await r.evaluate(e=>EnderStyle.pagelist.init(e).goTo(1));
 assert.ok(await next(p).evaluate(e=>document.activeElement===e));
 const result=await r.evaluate(e=>{const a=EnderStyle.pagelist.init(e),b=EnderStyle.pagelist.init(e);a();a();return {same:a===b,excluded:e.querySelectorAll('[data-es-page-excluded]').length,panel:e.querySelector('[data-es-page-controls]').hidden,authorHidden:e.querySelector('[data-id="6"]').hidden};});
 assert.deepEqual(result,{same:true,excluded:0,panel:true,authorHidden:true});
 }finally{await p.close();}
});
test('no JavaScript retains all authored visible items and hides enhancement controls',async()=>{
 const p=await mounted({javaScriptEnabled:false,viewport:{width:320,height:900}});try{
 assert.equal(await root(p).locator('[data-es-page-controls]').isVisible(),false);
 assert.deepEqual(await visible(p),['0','1','2','3','4','5']);assert.equal(await root(p).locator('[data-es-page-excluded]').count(),0);
 }finally{await p.close();}
});
