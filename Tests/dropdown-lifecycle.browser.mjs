import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const dropdown=(id,extra='',body='<button>Item</button>')=>`<details id="${id}" class="es-dropdown" data-es-dropdown ${extra}><summary>${id}</summary><div class="es-dropdown__panel">${body}</div></details>`;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup,viewport={width:800,height:500}){
 const p=await f.browser.newPage({viewport});await p.setContent('<!doctype html><style>'+css+'</style>'+markup);await p.addScriptTag({content:js});return p;
}
test('multiple programmatic openings in one turn keep the most recently opened independent dropdown',async()=>{
 const p=await page(dropdown('first')+dropdown('second')+dropdown('third'));
 try{
  const open=await p.evaluate(async()=>{
   first.open=true;second.open=true;third.open=true;
   await new Promise(r=>setTimeout(r,80));
   return [...document.querySelectorAll('details[open]')].map(e=>e.id);
  });
  assert.deepEqual(open,['third']);
  const reversed=await p.evaluate(async()=>{
   third.open=false;second.open=true;first.open=true;
   await new Promise(r=>setTimeout(r,80));
   return [...document.querySelectorAll('details[open]')].map(e=>e.id);
  });
  assert.deepEqual(reversed,['first']);
 }finally{await p.close();}
});
test('fixed menus account for a customized spacing and remain scrollable within the viewport',async()=>{
 const rows=Array.from({length:28},(_,i)=>`<button class="es-dropdown__item">Element ${i}</button>`).join('');
 const p=await page('<style>.es-dropdown[data-es-dropdown-placement="below"]>.es-dropdown__panel{margin-block-start:32px}.es-dropdown[data-es-dropdown-placement="above"]>.es-dropdown__panel{margin-block-end:32px}.es-dropdown[data-es-dropdown-placement="right"]>.es-dropdown__panel{margin-left:32px}.es-dropdown[data-es-dropdown-placement="left"]>.es-dropdown__panel{margin-right:32px}</style>'+dropdown('menu','style="position:fixed;left:260px;top:200px;width:120px" data-es-dropdown-mode="fixed"',rows));
 try{
  for(const direction of ['below','above','right','left']){
   await p.locator('#menu').evaluate((e,d)=>{e.dataset.esDropdownDirection=d;e.style.left=d==='left'?'140px':d==='right'?'570px':'260px';e.open=true;},direction);
   await p.waitForFunction(d=>document.querySelector('#menu').dataset.esDropdownPlacement===d,direction);
   const b=await p.locator('#menu>.es-dropdown__panel').boundingBox();
   assert.ok(b.x>=7&&b.y>=7&&b.x+b.width<=793&&b.y+b.height<=493,direction+': '+JSON.stringify(b));
   assert.ok(await p.locator('#menu>.es-dropdown__panel').evaluate(e=>e.scrollHeight>e.clientHeight));
   await p.locator('#menu').evaluate(e=>e.open=false);
   await p.waitForTimeout(30);
  }
 }finally{await p.close();}
});
test('nested dropdown Escape closes only its own panel, and RTL keeps the declared physical corners',async()=>{
 const p=await page('<div dir="rtl">'+dropdown('parent','style="position:fixed;left:330px;top:220px;width:120px" data-es-dropdown-mode="fixed"',dropdown('child','', '<button id="child-item">Nested</button>'))+'</div>');
 try{
  const parent=p.locator('#parent'),child=p.locator('#child');
  await parent.locator(':scope > summary').click();await child.locator(':scope > summary').click();await p.locator('#child-item').focus();await p.keyboard.press('Escape');
  assert.equal(await child.evaluate(e=>e.open),false);assert.equal(await parent.evaluate(e=>e.open),true);
  assert.ok(await child.locator(':scope > summary').evaluate(e=>document.activeElement===e));
  await p.keyboard.press('Escape');
  assert.equal(await parent.evaluate(e=>e.open),false);
  for(const direction of ['below','above'])for(const corner of ['left','right']){
   await parent.evaluate((e,{direction,corner})=>{e.dataset.esDropdownDirection=direction;e.dataset.esDropdownCorner=corner;e.open=true;},{direction,corner});
   await p.waitForFunction(d=>document.querySelector('#parent').dataset.esDropdownPlacement===d,direction);
   const a=await parent.locator(':scope > summary').boundingBox(),b=await parent.locator(':scope > .es-dropdown__panel').boundingBox();
   assert.ok(corner==='left'?b.x+b.width<=a.x+1:b.x>=a.x+a.width-1,corner+' '+JSON.stringify({a,b}));
   assert.ok(direction==='above'?b.y+b.height<=a.y+1:b.y>=a.y+a.height-1,direction);
   await parent.evaluate(e=>e.open=false);await p.waitForTimeout(30);
  }
 }finally{await p.close();}
});

test('a long fixed dropdown can actually reach the last action without its own scroll repositioning it',async()=>{
 const rows=Array.from({length:60},(_,i)=>`<button class="es-dropdown__item">Element ${i}</button>`).join('');
 const p=await page(dropdown('menu','style="position:fixed;left:260px;top:320px;width:120px" data-es-dropdown-mode="fixed"',rows));
 try{
  await p.locator('#menu > summary').click();await p.waitForFunction(()=>menu.dataset.esDropdownPlacement==='below');
  const panel=p.locator('#menu>.es-dropdown__panel');
  const result=await panel.evaluate(async e=>{
   e.scrollTop=e.scrollHeight;
   const initial=e.scrollTop;
   await new Promise(r=>setTimeout(r,150));
   return {initial,actual:e.scrollTop,max:e.scrollHeight-e.clientHeight};
  });
  assert.ok(result.max>1500);assert.ok(Math.abs(result.initial-result.max)<2);
  assert.ok(Math.abs(result.actual-result.max)<2,JSON.stringify(result));
  const last=await panel.locator('button').last().boundingBox(),box=await panel.boundingBox();
  assert.ok(last.y+last.height<=box.y+box.height+1);
 }finally{await p.close();}
});
test('ancestor scroll and viewport resize still reposition the dropdown without losing a valid internal scroll offset',async()=>{
 const rows=Array.from({length:60},(_,i)=>`<button class="es-dropdown__item">Element ${i}</button>`).join('');
 const p=await page('<div id="region" style="height:460px;overflow:auto"><div style="height:320px"></div>'+dropdown('menu','style="margin-left:260px;width:120px" data-es-dropdown-mode="fixed"',rows)+'<div style="height:600px"></div></div>');
 try{
  await p.locator('#menu > summary').click();await p.waitForFunction(()=>menu.dataset.esDropdownPlacement==='below');
  const panel=p.locator('#menu>.es-dropdown__panel');
  const before=await panel.evaluate(e=>{e.scrollTop=e.scrollHeight-300;return {scroll:e.scrollTop,y:e.getBoundingClientRect().y};});
  await p.locator('#region').evaluate(e=>e.scrollTop=100);
  await p.waitForTimeout(150);
  const moved=await panel.evaluate(e=>({scroll:e.scrollTop,max:e.scrollHeight-e.clientHeight,y:e.getBoundingClientRect().y}));
  assert.ok(moved.y<before.y-50);
  assert.ok(Math.abs(moved.scroll-Math.min(before.scroll,moved.max))<2,JSON.stringify({before,moved}));
  await p.setViewportSize({width:800,height:560});await p.waitForTimeout(150);
  const resized=await panel.evaluate(e=>({scroll:e.scrollTop,max:e.scrollHeight-e.clientHeight,extent:e.getBoundingClientRect().bottom}));
  assert.ok(resized.extent<=553);
  assert.ok(Math.abs(resized.scroll-Math.min(moved.scroll,resized.max))<2,JSON.stringify({moved,resized}));
 }finally{await p.close();}
});
