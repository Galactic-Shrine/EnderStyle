import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8'),css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup='<form id="form1"></form><form id="form2"></form><div id="root" data-es-table-columns="table"><fieldset id="panel" data-es-table-column-controls hidden="until-found"><legend>Visible</legend><label>Tasks<input id="toggle" type="checkbox" form="form1" data-es-table-column-toggle="tasks" checked></label></fieldset><table class="es-table" data-es-table-sort data-es-table-ready="authored" id="table"><thead><tr><th id="project" data-es-table-column="project" data-es-sort-type="text">Project</th><th id="tasks" data-es-table-column="tasks" data-es-sort-type="number">Tasks</th><th data-es-table-column="state">State</th></tr></thead><tbody><tr><th scope="row">Vega</th><td>2</td><td>Ready</td></tr><tr><th scope="row">Atlas</th><td>9</td><td>Ready</td></tr><tr><th scope="row">Nova</th><td>5</td><td>Ready</td></tr></tbody></table></div>';
async function page(){const p=await f.browser.newPage();await p.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+markup);await p.addScriptTag({content:js});return p;}
const order=p=>p.locator('tbody tr th').allTextContents();
test('a hidden or inaccessible sort header cannot reorder data through a synthetic click',async()=>{const p=await page();try{
 await p.locator('#toggle').uncheck();
 await p.evaluate(()=>tasks.querySelector('button').dispatchEvent(new MouseEvent('click',{bubbles:true})));
 assert.deepEqual(await order(p),['Vega','Atlas','Nova']);assert.equal(await p.locator('#tasks').getAttribute('aria-sort'),null);
 await p.locator('#toggle').check();
 for(const attr of ['inert','aria-disabled','hidden']){
  await p.evaluate(attr=>{project.setAttribute(attr,attr==='aria-disabled'?'true':'');project.querySelector('button').dispatchEvent(new MouseEvent('click',{bubbles:true}));project.removeAttribute(attr);},attr);
  assert.deepEqual(await order(p),['Vega','Atlas','Nova']);
 }
 await p.locator('#project button').click();assert.deepEqual(await order(p),['Atlas','Nova','Vega']);
}finally{await p.close();}});
test('sorting follows a header and column moved together after initialization',async()=>{const p=await page();try{
 await p.evaluate(()=>{for(const row of table.rows)row.insertBefore(row.cells[1],row.cells[0]);});
 await p.locator('#tasks button').click();assert.deepEqual(await order(p),['Vega','Nova','Atlas']);
 assert.equal(await p.locator('#tasks').getAttribute('aria-sort'),'ascending');
 await p.locator('#tasks button').click();assert.deepEqual(await order(p),['Atlas','Nova','Vega']);
}finally{await p.close();}});
test('sort disposal does not overwrite author-edited header content or authored ready attribute',async()=>{const p=await page();try{
 await p.evaluate(()=>{project.replaceChildren(document.createTextNode('Updated project'));tasks.querySelector('button').prepend(document.createTextNode('Updated '));EnderStyle.table.init(table)();});
 assert.equal(await p.locator('#project').textContent(),'Updated project');assert.equal(await p.locator('#tasks').textContent(),'Updated Tasks');assert.equal(await p.locator('#table').getAttribute('data-es-table-ready'),'authored');
}finally{await p.close();}});
test('column visibility follows reassociated form reset and renamed table id',async()=>{const p=await page();try{
 await p.evaluate(()=>toggle.setAttribute('form','form2'));await p.locator('#toggle').uncheck();assert.equal(await p.locator('[data-es-table-column-hidden]').count(),4);
 await p.evaluate(()=>document.getElementById('form2').reset());await p.waitForTimeout(80);assert.equal(await p.locator('[data-es-table-column-hidden]').count(),0);
 await p.evaluate(()=>table.id='table-renamed');await p.waitForTimeout(80);assert.equal(await p.locator('#toggle').getAttribute('aria-controls'),'table-renamed');
}finally{await p.close();}});
test('detaching visibility and sort restores authored fallback without removing data',async()=>{const p=await page();try{
 await p.locator('#toggle').uncheck();await p.evaluate(()=>{window.detached=root;detached.remove();});await p.waitForTimeout(80);
 assert.deepEqual(await p.evaluate(()=>[detached.querySelector('#panel').getAttribute('hidden'),detached.querySelectorAll('[data-es-table-column-hidden]').length,detached.querySelector('#table').getAttribute('data-es-table-ready'),detached.querySelectorAll('thead button').length]),['until-found',0,'authored',0]);
 await p.evaluate(()=>{document.body.append(detached);EnderStyle.table.init(table);EnderStyle.table.initColumns(root);});await p.locator('#toggle').check();await p.locator('#project button').click();assert.deepEqual(await order(p),['Atlas','Nova','Vega']);
}finally{await p.close();}});
