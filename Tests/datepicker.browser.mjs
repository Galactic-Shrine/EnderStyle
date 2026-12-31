import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const markup=(id,mode='single',attrs='')=>`<div class="es-datepicker" id="${id}" data-es-datepicker data-es-datepicker-mode="${mode}" ${attrs}>
${mode==='multiple'?'<textarea class="es-textarea" name="'+id+'" data-es-datepicker-values></textarea>':'<input class="es-input" type="date" name="'+id+'" data-es-datepicker-start value="2026-12-10" min="2026-12-01" max="2027-02-28">'}
${mode==='range'?'<input type="date" class="es-input" name="'+id+'-end" data-es-datepicker-end min="2026-12-01" max="2027-02-28">':''}
<button type="button" class="es-button" data-es-datepicker-toggle hidden>Calendar</button><output data-es-datepicker-summary></output>
<div class="es-datepicker__panel" data-es-datepicker-panel hidden><div class="es-datepicker__toolbar"><button type="button" data-es-datepicker-prev>Previous</button><strong data-es-datepicker-heading></strong><button type="button" data-es-datepicker-next>Next</button><button type="button" data-es-datepicker-today>Today</button><select data-es-datepicker-month aria-label="Month"></select><input type="number" data-es-datepicker-year aria-label="Year"></div><div class="es-datepicker__grid" data-es-datepicker-grid></div><div class="es-datepicker__presets"><button type="button" data-es-datepicker-preset="2026-12-12" data-es-datepicker-preset-end="2026-12-15">Preset</button><button type="button" data-es-datepicker-preset="clear">Clear</button></div><p data-es-datepicker-status role="status"></p></div></div>`;
async function open({js=true}={}){
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:js});
 await p.route('**/Demo/datepicker-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><form>${markup('single','single','data-es-datepicker-open-on-focus')}${markup('range','range','data-es-datepicker-months="2"')}${markup('multi','multiple','data-es-datepicker-min="2026-12-01" data-es-datepicker-max="2027-02-28"')}${markup('inline','single','data-es-datepicker-inline dir="rtl" data-es-datepicker-week-start="1"')}<button type="reset">Reset</button></form></html>`}));
 await p.goto(f.url.replace('index.html','datepicker-fixture.html'));return p;
}
test('single native value, bounds, focus toggle, keyboard and submission',async()=>{
 const p=await open();try{
  const root=p.locator('#single'),input=root.locator('[data-es-datepicker-start]');
  await input.focus();assert.ok(await root.locator('[data-es-datepicker-panel]').isVisible());
  const day=root.locator('[data-es-datepicker-day="2026-12-10"]');await day.focus();await p.keyboard.press('ArrowRight');
  assert.ok(await root.locator('[data-es-datepicker-day="2026-12-11"]').evaluate(e=>e===document.activeElement));
  await p.keyboard.press('Enter');assert.equal(await input.inputValue(),'2026-12-11');
  assert.ok(await root.locator('[data-es-datepicker-panel]').isHidden());
  assert.equal(await p.evaluate(()=>new FormData(document.querySelector('form')).get('single')),'2026-12-11');
  await root.locator('[data-es-datepicker-toggle]').click();await root.locator('[data-es-datepicker-prev]').click();
  assert.ok(await root.locator('[data-es-datepicker-day="2026-11-30"]').isDisabled());
  await p.keyboard.press('Escape');
 }finally{await p.close();}
});
test('range, two months, selection in either order and preset',async()=>{
 const p=await open();try{
  const root=p.locator('#range');await root.locator('[data-es-datepicker-toggle]').click();
  assert.equal(await root.locator('table').count(),2);
  await root.locator('[data-es-datepicker-day="2026-12-20"]').click();
  await root.locator('[data-es-datepicker-day="2026-12-14"]').click();
  assert.equal(await root.locator('[data-es-datepicker-start]').inputValue(),'2026-12-14');
  assert.equal(await root.locator('[data-es-datepicker-end]').inputValue(),'2026-12-20');
  await root.locator('[data-es-datepicker-toggle]').click();
  assert.equal(await root.locator('[data-es-datepicker-in-range]').count(),5);
  await root.getByRole('button',{name:'Preset'}).click();
  assert.equal(await root.locator('[data-es-datepicker-start]').inputValue(),'2026-12-12');
  assert.equal(await root.locator('[data-es-datepicker-end]').inputValue(),'2026-12-15');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
test('multiple ISO values, constraints, reset and inline RTL',async()=>{
 const p=await open();try{
  const root=p.locator('#multi'),input=root.locator('textarea');await input.fill('2026-12-05');await root.locator('[data-es-datepicker-toggle]').click();
  await root.locator('[data-es-datepicker-day="2026-12-07"]').click();assert.equal(await input.inputValue(),'2026-12-05\n2026-12-07');
  await root.locator('[data-es-datepicker-day="2026-12-05"]').click();assert.equal(await input.inputValue(),'2026-12-07');
  await p.keyboard.press('Escape');
  await input.fill('not a date');assert.equal(await input.evaluate(e=>e.validity.customError),true);
  await input.fill('2026-12-07');assert.equal(await input.evaluate(e=>e.validity.valid),true);
  await p.getByRole('button',{name:'Reset',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#multi textarea').value==='');
  const inline=p.locator('#inline');assert.ok(await inline.locator('[data-es-datepicker-panel]').isVisible());assert.ok(await inline.locator('[data-es-datepicker-toggle]').isHidden());
  await inline.locator('[data-es-datepicker-day="2026-12-10"]').focus();await p.keyboard.press('ArrowLeft');
  assert.ok(await inline.locator('[data-es-datepicker-day="2026-12-11"]').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
test('native fallback with JavaScript disabled',async()=>{
 const p=await open({js:false});try{
   assert.ok(await p.locator('#single input[type=date]').isVisible());assert.ok(await p.locator('#single [data-es-datepicker-panel]').isHidden());
   await p.locator('#single input[type=date]').fill('2026-12-12');assert.equal(await p.locator('#single input[type=date]').inputValue(),'2026-12-12');
 }finally{await p.close();}
});

test('month and year selectors, preset clearing and idempotent disposal',async()=>{
 const p=await open();try{
  const root=p.locator('#range');await root.locator('[data-es-datepicker-toggle]').click();
  await root.locator('[data-es-datepicker-year]').fill('2027');
  await root.locator('[data-es-datepicker-month]').selectOption('0');
  assert.equal(await root.locator('[data-es-datepicker-day="2027-01-15"]').count(),1);
  await root.getByRole('button',{name:'Clear',exact:true}).click();
  assert.equal(await root.locator('[data-es-datepicker-start]').inputValue(),'');
  assert.equal(await root.locator('[data-es-datepicker-end]').inputValue(),'');
  const result=await root.evaluate(e=>{const a=EnderStyle.datepicker.init(e),b=EnderStyle.datepicker.init(e);a();a();return {same:a===b,hidden:e.querySelector('[data-es-datepicker-panel]').hidden,grid:e.querySelector('[data-es-datepicker-grid]').children.length};});
  assert.deepEqual(result,{same:true,hidden:true,grid:0});
 }finally{await p.close();}
});
