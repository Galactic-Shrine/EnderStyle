import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup=id=>`<form class="es-table-columns" data-es-table-columns="${id}" id="${id}-root">
<fieldset class="es-fieldset es-table-columns__controls" data-es-table-column-controls hidden><legend>Columns</legend>
<label class="es-check"><input type="checkbox" data-es-table-column-toggle="count" checked>Count</label>
<label class="es-check"><input type="checkbox" data-es-table-column-toggle="note" checked>Note</label></fieldset>
<div class="es-table-scroll" tabindex="0"><table class="es-table es-table--striped" id="${id}" data-es-table-sort>
<caption>Projects</caption><thead><tr><th scope="col">Project</th><th scope="col" data-es-table-column="count" data-es-sort-type="number">Count</th><th scope="col" data-es-table-column="note">Note</th></tr></thead>
<tbody><tr data-row="a"><th scope="row">A</th><td>12</td><td><input aria-label="Note A" name="note" value="keep"></td></tr><tr data-row="b"><th scope="row">B</th><td>3</td><td>Other</td></tr></tbody>
<tfoot><tr><th scope="row">Total</th><td>15</td><td>Summary</td></tr></tfoot></table></div>
<button type="reset">Reset</button><button type="button" class="outside">Outside</button></form>`;
async function mounted(options={},two=false){
 const p=await f.browser.newPage(options);
 await p.goto(f.url);
 await p.evaluate(html=>{document.body.insertAdjacentHTML('beforeend',html);for(const root of document.querySelectorAll('.es-table-columns')){EnderStyle.table.init(root.querySelector('table'));EnderStyle.table.initColumns(root);}},markup('col-a')+(two?markup('col-b'):''));
 return p;
}
const count=(p,id='col-a')=>p.locator('#'+id+'-root [data-es-table-column-toggle=count]');
const note=(p,id='col-a')=>p.locator('#'+id+'-root [data-es-table-column-toggle=note]');
const hidden=(p,id='col-a')=>p.locator('#'+id+' [data-es-table-column-hidden]');
test('column controls toggle head/body/footer while a fixed identity column and form values remain',async()=>{
 const p=await mounted();try{
 const root=p.locator('#col-a-root'),t=p.locator('#col-a');assert.equal(await root.getAttribute('data-es-table-columns-ready'),'');
 assert.equal(await count(p).getAttribute('aria-controls'),'col-a');await count(p).uncheck();assert.equal(await hidden(p).count(),4);
 for(const cell of await hidden(p).all())assert.equal(await cell.isVisible(),false);
 await note(p).uncheck();assert.equal(await hidden(p).count(),8);assert.ok(await t.getByRole('columnheader',{name:'Project'}).isVisible());
 assert.equal(await root.evaluate(e=>new FormData(e).get('note')),'keep');
 await note(p).check();assert.ok(await t.getByRole('textbox').isVisible());assert.equal(await t.getByRole('textbox').inputValue(),'keep');
 }finally{await p.close();}
});
test('column visibility is orthogonal to sorting and preserves row identity',async()=>{
 const p=await mounted();try{
 const t=p.locator('#col-a');await t.locator('[data-row=a]').evaluate(e=>e.__identity=17);
 await t.getByRole('button',{name:'Count'}).click();await count(p).uncheck();
 assert.deepEqual(await t.locator('tbody tr').evaluateAll(rows=>rows.map(r=>r.dataset.row)),['b','a']);
 await count(p).check();assert.equal(await t.getByRole('columnheader',{name:'Count'}).getAttribute('aria-sort'),'ascending');
 await t.getByRole('button',{name:'Count'}).click();assert.equal(await t.locator('tbody tr').first().getAttribute('data-row'),'a');
 assert.equal(await t.locator('[data-row=a]').evaluate(e=>e.__identity),17);
 }finally{await p.close();}
});
test('new rows inherit visibility, complex rows restore original table and recover safely',async()=>{
 const p=await mounted();try{
 await count(p).uncheck();const t=p.locator('#col-a');
 await t.evaluate(e=>{const r=e.tBodies[0].insertRow();r.id='newrow';for(const v of ['C','7','New'])r.insertCell().textContent=v;});
 await p.locator('#newrow [data-es-table-column-hidden]').waitFor({state:'attached'});
 assert.equal(await hidden(p).count(),5);
 await t.evaluate(e=>{const r=e.tBodies[0].insertRow();r.id='span';r.insertCell().colSpan=3;});
 await p.waitForFunction(()=>!document.querySelector('#col-a-root').hasAttribute('data-es-table-columns-ready'));
 assert.equal(await hidden(p).count(),0);assert.equal(await count(p).isVisible(),false);
 await p.locator('#span').evaluate(e=>e.remove());
 await p.waitForFunction(()=>document.querySelector('#col-a-root').hasAttribute('data-es-table-columns-ready'));
 assert.equal(await hidden(p).count(),5);
 }finally{await p.close();}
});
test('column controller disposes idempotently and preserves author visibility and control attributes',async()=>{
 const p=await mounted();try{const result=await p.evaluate(()=>{
 const root=document.querySelector('#col-a-root'),t=document.querySelector('#col-a'),toggle=root.querySelector('[data-es-table-column-toggle=count]');
 const a=EnderStyle.table.initColumns(root),b=EnderStyle.table.initColumns(root);a();toggle.setAttribute('aria-controls','author');
 const cell=t.tBodies[0].rows[0].cells[1];cell.hidden=true;
 const c=EnderStyle.table.initColumns(root);toggle.checked=false;toggle.dispatchEvent(new Event('change',{bubbles:true}));c();c();
 return {same:a===b,hidden:cell.hidden,generated:t.querySelectorAll('[data-es-table-column-hidden]').length,controls:toggle.getAttribute('aria-controls'),panel:root.querySelector('fieldset').hidden,ready:root.hasAttribute('data-es-table-columns-ready')};
 });assert.deepEqual(result,{same:true,hidden:true,generated:0,controls:'author',panel:true,ready:false});}finally{await p.close();}
});
test('reset follows native values, respects cancelation, and preserves external focus',async()=>{
 const p=await mounted();try{
 const root=p.locator('#col-a-root');await note(p).uncheck();await root.locator('.outside').focus();
 await note(p).evaluate(e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.ok(await root.locator('.outside').evaluate(e=>document.activeElement===e));
 await note(p).uncheck();await root.evaluate(e=>e.addEventListener('reset',x=>x.preventDefault(),{once:true}));await root.locator('[type=reset]').click();
 assert.ok(!await note(p).isChecked());assert.equal(await hidden(p).count(),4);
 await root.locator('[type=reset]').click();await p.waitForFunction(()=>document.querySelectorAll('#col-a [data-es-table-column-hidden]').length===0);
 assert.ok(await note(p).isChecked());
 }finally{await p.close();}
});
test('hiding a focused cell restores focus to its native visibility checkbox',async()=>{
 const p=await mounted();try{
 const t=p.locator('#col-a');await t.getByRole('textbox').focus();
 await note(p).evaluate(e=>{e.checked=false;e.dispatchEvent(new Event('change',{bubbles:true}));});
 assert.ok(await note(p).evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
test('independent tables safely adopt transferred rows and do not leak hidden state',async()=>{
 const p=await mounted({},true);try{
 await count(p).uncheck();await note(p,'col-b').uncheck();
 await p.evaluate(()=>document.querySelector('#col-b tbody').append(document.querySelector('#col-a [data-row=a]')));
 await p.waitForFunction(()=>{const row=document.querySelector('#col-b tbody tr:last-child');return !row.cells[1].hasAttribute('data-es-table-column-hidden')&&row.cells[2].hasAttribute('data-es-table-column-hidden');});
 assert.equal(await hidden(p,'col-b').count(),5);
 assert.equal(await hidden(p).count(),3);
 }finally{await p.close();}
});
test('compact RTL and narrow screens keep native controls and scrolling usable in all themes',async()=>{
 const p=await mounted({viewport:{width:320,height:900}});try{
 const root=p.locator('#col-a-root');await root.evaluate(e=>e.dir='rtl');await count(p).focus();await p.keyboard.press('Space');assert.ok(!await count(p).isChecked());
 for(const theme of ['light','dark','ender']){await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);assert.ok(await root.locator('fieldset').evaluate(e=>e.scrollWidth<=e.clientWidth+1));}
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
