import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function open(){
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 const menus=['outside','inside','both','none'].map(mode=>`<details class="es-dropdown" id="menu-${mode}" data-es-dropdown data-es-dropdown-autoclose="${mode}"><summary>${mode}</summary><div class="es-dropdown__panel es-dropdown__panel--translucent"><button class="es-dropdown__item" aria-pressed="true" type="button">Action<span class="es-dropdown__description">Description</span></button><button type="button" class="es-dropdown__item" disabled>Disabled</button><input aria-label="Entry"></div></details>`).join('');
 const stacks=['top','middle','bottom'].flatMap(y=>['start','center','end'].map(x=>`<div id="stack-${y}-${x}" class="es-toast-stack es-toast-stack--fixed es-toast-stack--${y} es-toast-stack--${x}" hidden><div class="es-toast es-toast--translucent es-toast--animated" data-es-toast>Toast<button type="button" class="es-toast__close" data-es-toast-close aria-label="Close">×</button></div></div>`)).join('');
 const steps=['Account settings','Personal preferences','Documentation','Configuration','Summary'];
 const stepper=`<form data-es-stepper class="es-stepper es-stepper--scroll" onsubmit="return false"><ol class="es-stepper__steps">${steps.map(x=>`<li>${x}</li>`).join('')}</ol>${steps.map(x=>`<section data-es-step><h3>${x}</h3></section>`).join('')}<div class="es-stepper__actions"><button type="button" data-es-step-prev>Prev</button><button type="button" data-es-step-next>Next</button><button type="submit" data-es-step-complete>Done</button></div></form>`;
 const tabs=`<div class="es-tabs es-tabs--scroll es-tabs--fade" data-es-tabs><div class="es-tabs__list" data-es-tablist>${steps.map((x,i)=>`<a class="es-tabs__tab" data-es-tab href="#panel-${i}">${x}</a>`).join('')}</div>${steps.map((x,i)=>`<section id="panel-${i}" data-es-tabpanel class="es-tabs__panel">${x}</section>`).join('')}</div>`;
 await p.route('**/Demo/presentation-controls-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><button id="outside">Outside</button>${menus}${stacks}${stepper}${tabs}`}));
 await p.goto(f.url.replace('index.html','presentation-controls-fixture.html'));return p;
}
test('dropdown closure modes preserve forms, disabled controls and Escape',async()=>{
 const p=await open();try{
  for(const [mode,inside,outside] of [['outside',false,true],['inside',true,false],['both',true,true],['none',false,false]]){
   const menu=p.locator('#menu-'+mode),summary=menu.locator('summary');
   await summary.click();await menu.locator('input').fill('Hello');assert.ok(await menu.evaluate(e=>e.open));
   await menu.locator('button').nth(1).evaluate(e=>e.click());assert.ok(await menu.evaluate(e=>e.open));
   await menu.locator('button').first().click();assert.equal(await menu.evaluate(e=>e.open),!inside,mode);
   if(inside){assert.ok(await summary.evaluate(e=>document.activeElement===e));await summary.click();}
   await p.locator('#outside').click();assert.equal(await menu.evaluate(e=>e.open),!outside,mode);
   if(!outside){await summary.focus();await p.keyboard.press('Escape');assert.equal(await menu.evaluate(e=>e.open),false);}
  }
 }finally{await p.close();}
});
test('all nine toast stack positions respect viewport and RTL without motion',async()=>{
 const p=await open();try{
  for(const dir of ['ltr','rtl']){
   await p.evaluate(dir=>document.documentElement.dir=dir,dir);
   for(const y of ['top','middle','bottom'])for(const x of ['start','center','end']){
    const stack=p.locator('#stack-'+y+'-'+x);
    await stack.evaluate(e=>e.hidden=false);const r=await stack.boundingBox();
    assert.ok(r.x>=0&&r.x+r.width<=320.1&&r.y>=0&&r.y+r.height<=900.1);
    const physical=x==='center'?'center':(x==='start')===(dir==='ltr')?'left':'right';
    if(physical==='left')assert.ok(Math.abs(r.x-16)<2);
    if(physical==='right')assert.ok(Math.abs(320-(r.x+r.width)-16)<2);
    if(physical==='center')assert.ok(Math.abs(r.x+r.width/2-160)<2);
    if(y==='top')assert.ok(Math.abs(r.y-16)<2);
    if(y==='middle')assert.ok(Math.abs(r.y+r.height/2-450)<2);
    if(y==='bottom')assert.ok(Math.abs(900-r.y-r.height-16)<2);
    assert.equal(await stack.locator('.es-toast').evaluate(e=>getComputedStyle(e).animationName),'none');
    await stack.evaluate(e=>e.hidden=true);
   }
  }
 }finally{await p.close();}
});
test('scrolling step and tab strips keep the selected item visible at narrow widths',async()=>{
 const p=await open();try{
  for(const rtl of [false,true]){
   await p.evaluate(rtl=>document.documentElement.dir=rtl?'rtl':'ltr',rtl);
   const form=p.locator('.es-stepper');
   await form.evaluate(e=>e.reset());await p.waitForTimeout(20);
   for(let i=0;i<4;i++)await form.locator('[data-es-step-next]').click();
   const step=await form.locator('[aria-current=step]').evaluate(e=>{const r=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;});
   assert.ok(step);
   const tabs=p.locator('.es-tabs');await tabs.locator('[data-es-tab]').first().focus();await p.keyboard.press('End');
   assert.equal(await tabs.locator('[aria-selected=true]').getAttribute('href'),'#panel-4');
   const visible=await tabs.locator('[aria-selected=true]').evaluate(e=>{const r=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1;});
   assert.ok(visible);
   assert.equal(await tabs.locator('[data-es-tabpanel]:not([hidden])').evaluate(e=>getComputedStyle(e).animationName),'none');
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
