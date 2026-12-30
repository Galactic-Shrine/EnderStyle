import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const group=(id,axis,attr='')=>'<div class="es-split" style="width:480px;max-width:100%" id="'+id+'" data-es-split data-es-split-axis="'+axis+'" '+attr+'><section class="es-split__pane" data-es-split-pane id="'+id+'-first">A</section><div class="es-split__handle" data-es-split-handle aria-label="Resize" hidden></div><section class="es-split__pane" data-es-split-pane>B</section></div>';
test('split pane drag and keyboard respect bounds, RTL, orientation, events and disposal',async()=>{
 const p=await f.browser.newPage({viewport:{width:1000,height:800}});
 try{
  await p.route('**/Demo/split-fixture.html',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:'<!doctype html><link rel="stylesheet" href="../Dist/Css/EnderStyle.css">'+group('a','horizontal','data-es-split-initial="30" data-es-split-min="20" data-es-split-max="80"')+group('b','vertical')+'<script type="module">import SplitPane from "../Dist/Js/Modules/SplitPane.mjs";window.api=SplitPane;window.values=[];document.querySelector("#a").addEventListener("enderstyle:split",e=>values.push(e.detail.value));</script>'}));
  await p.goto(f.url.replace('index.html','split-fixture.html'));await p.locator('#a[data-es-split-ready]').waitFor();
  const a=p.locator('#a [role=separator]'),b=p.locator('#b [role=separator]');
  assert.equal(await a.getAttribute('aria-valuenow'),'30');assert.equal(await a.getAttribute('aria-orientation'),'vertical');assert.equal(await a.getAttribute('aria-controls'),'a-first');
  const ratio=()=>p.locator('#a').evaluate(e=>e.firstElementChild.getBoundingClientRect().width/(e.clientWidth-e.querySelector('[role=separator]').getBoundingClientRect().width));
  assert.ok(Math.abs(await ratio()-.3)<.01);
  await a.focus();await p.keyboard.press('ArrowRight');assert.equal(await a.getAttribute('aria-valuenow'),'35');
  await p.keyboard.press('Shift+ArrowRight');assert.equal(await a.getAttribute('aria-valuenow'),'45');
  await p.keyboard.press('End');assert.equal(await a.getAttribute('aria-valuenow'),'80');
  await p.keyboard.press('Home');assert.equal(await a.getAttribute('aria-valuenow'),'20');
  const box=await a.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+130,box.y+box.height/2,{steps:6});await p.mouse.up();
  const actual=Number(await a.getAttribute('aria-valuenow'));assert.ok(actual>45&&actual<55);assert.ok(Math.abs(await ratio()-actual/100)<.01);
  assert.equal(await a.evaluate(e=>document.activeElement===e),true);
  await p.locator('#a').evaluate(e=>e.style.direction='rtl');await a.focus();await p.keyboard.press('ArrowLeft');assert.ok(Number(await a.getAttribute('aria-valuenow'))>actual);
  assert.equal(await b.getAttribute('aria-orientation'),'horizontal');await b.focus();await p.keyboard.press('ArrowDown');assert.equal(await b.getAttribute('aria-valuenow'),'55');
  assert.ok(await p.evaluate(()=>values.length>=5));assert.equal(await a.getAttribute('aria-valuemin'),'20');
  await p.evaluate(()=>{const root=document.querySelector('#a');const dispose=api.init(root);if(dispose!==api.init(root))throw Error('Not idempotent');dispose();});
  assert.ok(await p.locator('#a [data-es-split-handle]').isHidden());assert.equal(await p.locator('#a').getAttribute('data-es-split-ready'),null);
 }finally{await p.close();}
});
