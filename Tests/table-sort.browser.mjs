import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const url=()=>f.url.replace('index.html','navigation.html');
const order=t=>t.locator('tbody tr').evaluateAll(rows=>rows.map(r=>r.dataset.project));
test('table sort is stable, locale-aware, respects numeric/date keys and keeps empty last',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:900}});try{await p.goto(url());const t=p.locator('#projects-sort');
 assert.deepEqual(await order(t),['apollo','nova','vega','orion','atlas']);await t.locator('[data-project=apollo]').evaluate(e=>e.__identity='preserved');
 const number=t.getByRole('button',{name:'Tâches',exact:true});await number.focus();await p.keyboard.press('Enter');assert.deepEqual(await order(t),['atlas','nova','apollo','vega','orion']);assert.equal(await t.getByRole('columnheader',{name:'Tâches'}).getAttribute('aria-sort'),'ascending');assert.equal(await number.evaluate(e=>document.activeElement===e),true);
 await number.click();assert.deepEqual(await order(t),['apollo','vega','nova','atlas','orion']);assert.equal(await t.getByRole('columnheader',{name:'Tâches'}).getAttribute('aria-sort'),'descending');assert.equal(await t.locator('[data-project=apollo]').evaluate(e=>e.__identity),'preserved');
 const date=t.getByRole('button',{name:'Date'});await date.click();assert.deepEqual(await order(t),['atlas','vega','apollo','nova','orion']);assert.equal(await t.locator('[aria-sort]').count(),1);await date.click();assert.deepEqual(await order(t),['nova','apollo','vega','atlas','orion']);
 await t.getByRole('button',{name:'Projet'}).click();assert.deepEqual(await order(t),['apollo','atlas','nova','orion','vega']);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('table density and static fallback stay native without JavaScript',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});try{await p.goto(url());const t=p.locator('#projects-sort');assert.equal(await t.locator('button').count(),0);assert.deepEqual(await order(t),['apollo','nova','vega','orion','atlas']);
 assert.ok(await p.locator('.es-table--compact tbody td').first().evaluate(e=>parseFloat(getComputedStyle(e).paddingTop))<await p.locator('.es-table--spacious tbody td').first().evaluate(e=>parseFloat(getComputedStyle(e).paddingTop)));assert.equal(await p.locator('.es-table--bordered td').first().evaluate(e=>getComputedStyle(e).borderLeftStyle),'solid');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('sort init is idempotent and disposal restores headings; complex tables are not reordered',async()=>{
 const p=await f.browser.newPage();try{await p.goto(url());const result=await p.evaluate(()=>{
  const t=document.querySelector('#projects-sort'),a=EnderStyle.table.init(t),b=EnderStyle.table.init(t);const same=a===b;a();const restored=[...t.tHead.rows[0].cells].every(h=>!h.querySelector('button')&&!h.hasAttribute('aria-sort'));EnderStyle.table.init(t);
  const complex=document.createElement('table');const h=complex.createTHead().insertRow();const x=document.createElement('th');x.dataset.esSortType='number';x.textContent='Nombre';h.append(x);const y=document.createElement('th');y.textContent='Autre';h.append(y);const cell=complex.createTBody().insertRow().insertCell();cell.colSpan=2;cell.textContent='Aucun résultat';const dispose=EnderStyle.table.init(complex);dispose();return {same,restored,reinitialized:t.hasAttribute('data-es-table-ready'),complexUntouched:!complex.querySelector('button')};
 });assert.deepEqual(result,{same:true,restored:true,reinitialized:true,complexUntouched:true});}finally{await p.close();}
});
