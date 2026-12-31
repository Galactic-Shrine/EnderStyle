import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8'),css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup=(dir='ltr')=>`<form id="root" class="es-table-widths es-table-columns" data-es-table-widths="table" data-es-table-columns="table" dir="${dir}"><fieldset data-es-table-width-controls class="es-table-widths__controls" hidden="until-found"><legend>Column widths</legend><label>Project<input id="a" type="range" min="100" max="360" step="10" value="180" data-es-table-width="project"><output data-es-table-width-output="project">Authored</output></label><label>Tasks<input id="b" type="range" min="100" max="300" step="10" value="140" data-es-table-width="tasks"><output data-es-table-width-output="tasks">140</output></label><label>State<input id="c" type="range" min="100" max="360" step="10" value="160" data-es-table-width="state"><output data-es-table-width-output="state">160</output></label><button type="reset">Reset</button></fieldset><fieldset data-es-table-column-controls hidden><legend>Visible columns</legend><label>Tasks<input id="toggle" type="checkbox" data-es-table-column-toggle="tasks" checked></label><label>State<input type="checkbox" data-es-table-column-toggle="state" checked></label></fieldset><div class="es-table-scroll" tabindex="0" role="region" aria-label="Projects" id="port"><table class="es-table es-table--bordered" id="table" data-es-table-sort style="--es-table-width-total:350px !important"><caption>Projects</caption><thead><tr><th scope="col" data-es-table-column="project" data-es-sort-type="text" style="--es-table-column-width:110px !important">Project</th><th scope="col" data-es-table-column="tasks" data-es-sort-type="number">Tasks</th><th scope="col" data-es-table-column="state">State</th></tr></thead><tbody><tr><th scope="row">Vega</th><td>9</td><td>Ready</td></tr><tr><th scope="row">Atlas</th><td>2</td><td><input aria-label="Status" value="Keep" name="state"></td></tr></tbody></table></div></form>`;
async function page({dir='ltr',width=1000,script=true,touch=false}={}){
 const p=await f.browser.newPage({viewport:{width,height:900},hasTouch:touch});
 await p.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+markup(dir));
 if(script)await p.addScriptTag({content:js});return p;
}
async function sizes(p){return p.locator('#table').evaluate(t=>({width:t.getBoundingClientRect().width,headers:[...t.tHead.rows[0].cells].map(h=>h.getBoundingClientRect().width)}));}
test('without JS, the table is readable and width adjustment panel is absent',async()=>{const p=await page({script:false});try{
 assert.equal(await p.locator('[data-es-table-width-controls]').getAttribute('hidden'),'until-found');
 assert.equal(await p.locator('#table tbody tr').count(),2);assert.equal(await p.locator('#table').getAttribute('data-es-table-widths-active'),null);
}finally{await p.close();}});
test('native range controls actually size columns and retain keyboard focus',async()=>{const p=await page();try{
 let s=await sizes(p);for(const [i,n] of [180,140,160].entries())assert.ok(Math.abs(s.headers[i]-n)<2,JSON.stringify(s));assert.ok(Math.abs(s.width-480)<3);
 const a=p.locator('#a');await a.focus();await p.keyboard.press('ArrowRight');assert.equal(await a.inputValue(),'190');
 s=await sizes(p);assert.ok(Math.abs(s.headers[0]-190)<2,JSON.stringify(s));assert.equal(await p.locator('[data-es-table-width-output="project"]').textContent(),'190');assert.equal(await a.evaluate(el=>document.activeElement===el),true);
 await p.keyboard.press('End');assert.equal(await a.inputValue(),'360');assert.ok(Math.abs((await sizes(p)).headers[0]-360)<2);
 await p.keyboard.press('Home');assert.equal(await a.inputValue(),'100');assert.ok(Math.abs((await sizes(p)).headers[0]-100)<2);
}finally{await p.close();}});
test('touch tap changes the native slider while mobile table scrolling stays inside its wrapper',async()=>{const p=await page({width:320,touch:true});try{
 const a=p.locator('#a'),box=await a.boundingBox();await p.touchscreen.tap(box.x+box.width*.8,box.y+box.height/2);
 assert.ok(Number(await a.inputValue())>180);
 assert.ok(await p.locator('#port').evaluate(e=>e.scrollWidth>e.clientWidth));
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}finally{await p.close();}});
test('widths combine with sorting and column visibility, including preconfigured hidden widths and native reset',async()=>{const p=await page({dir:'rtl',width:320});try{
 await p.locator('#a').fill('240');await p.locator('#table thead button').first().click();assert.equal(await p.locator('#table tbody tr').first().locator('th').textContent(),'Atlas');
 await p.locator('#toggle').uncheck();await p.waitForFunction(()=>document.querySelector('#table').style.getPropertyValue('--es-table-width-total')==='400px');
 let s=await sizes(p);assert.equal(s.headers[1],0);assert.ok(Math.abs(s.headers[0]-240)<2,JSON.stringify(s));
 await p.locator('#b').fill('210');assert.equal(await p.locator('#table').evaluate(t=>t.style.getPropertyValue('--es-table-width-total')),'400px');
 await p.locator('#toggle').check();await p.waitForFunction(()=>document.querySelector('#table').style.getPropertyValue('--es-table-width-total')==='610px');
 s=await sizes(p);assert.ok(Math.abs(s.headers[1]-210)<2,JSON.stringify(s));assert.equal(await p.locator('input[name=state]').inputValue(),'Keep');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.getByRole('button',{name:'Reset'}).click();await p.waitForFunction(()=>document.querySelector('#table').style.getPropertyValue('--es-table-width-total')==='480px');assert.equal(await p.locator('#a').inputValue(),'180');
}finally{await p.close();}});
test('complex rows suspend width enhancement and restored simple rows reactivate without altering values',async()=>{const p=await page();try{
 await p.locator('#a').fill('300');
 await p.evaluate(()=>{table.tBodies[0].insertAdjacentHTML('beforeend','<tr id="complex"><td colspan="3">Complex</td></tr>');});
 await p.waitForFunction(()=>!table.hasAttribute('data-es-table-widths-active'));
 assert.ok(await p.locator('[data-es-table-width-controls]').evaluate(e=>e.hidden));assert.equal(await p.locator('#table').evaluate(e=>e.style.getPropertyValue('--es-table-width-total')),'350px');
 await p.evaluate(()=>complex.remove());await p.waitForFunction(()=>table.hasAttribute('data-es-table-widths-active'));
 assert.equal(await p.locator('#a').inputValue(),'300');assert.ok(Math.abs((await sizes(p)).headers[0]-300)<2);
}finally{await p.close();}});
test('disposal restores exact styles, outputs and fallback, and fresh initialization works',async()=>{const p=await page();try{
 await p.locator('#a').fill('240');
 await p.evaluate(()=>EnderStyle.table.initWidths(root)());
 assert.deepEqual(await p.locator('#table').evaluate(t=>[t.getAttribute('data-es-table-widths-active'),t.style.getPropertyValue('--es-table-width-total'),t.style.getPropertyPriority('--es-table-width-total'),t.tHead.rows[0].cells[0].style.getPropertyValue('--es-table-column-width'),t.tHead.rows[0].cells[0].style.getPropertyPriority('--es-table-column-width')]),[null,'350px','important','110px','important']);
 assert.equal(await p.locator('[data-es-table-width-controls]').getAttribute('hidden'),'until-found');assert.equal(await p.locator('[data-es-table-width-output="project"]').textContent(),'Authored');
 await p.evaluate(()=>EnderStyle.table.initWidths(root));assert.ok(Math.abs((await sizes(p)).headers[0]-240)<2);
}finally{await p.close();}});
test('native reset of a newly associated form and dynamically removed root preserve the fallback',async()=>{const p=await page();try{
 await p.evaluate(()=>{document.body.insertAdjacentHTML('beforeend','<form id="external"></form>');a.setAttribute('form','external');});
 await p.locator('#a').fill('250');await p.evaluate(()=>document.getElementById('external').reset());await p.waitForFunction(()=>a.value==='180'&&table.style.getPropertyValue('--es-table-width-total')==='480px');
 await p.evaluate(()=>{window.detached=root;detached.remove();});await p.waitForTimeout(100);
 assert.equal(await p.evaluate(()=>detached.querySelector('#table').hasAttribute('data-es-table-widths-active')),false);
 assert.equal(await p.evaluate(()=>detached.querySelector('#table').style.getPropertyPriority('--es-table-width-total')),'important');
}finally{await p.close();}});
