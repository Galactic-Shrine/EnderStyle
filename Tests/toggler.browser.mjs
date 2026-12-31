import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

async function page(){
 const p=await f.browser.newPage();
 await p.route('**/Demo/toggler-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><script defer src="../Dist/Js/EnderStyle.min.js"></script><button id="class" data-es-toggler data-es-toggler-target=".target" data-es-toggler-value="one two">Class</button><div class="target one" id="a"></div><div class="target" id="b"></div><button id="hide" data-es-toggler data-es-toggler-target="#a" data-es-toggler-attribute="hidden">Hide</button><button id="direction" data-es-toggler data-es-toggler-target="#a" data-es-toggler-attribute="dir" data-es-toggler-value="rtl" data-es-toggler-off="ltr">Direction</button><button id="bad" data-es-toggler data-es-toggler-target="#a" data-es-toggler-attribute="onclick" data-es-toggler-value="alert(1)">Blocked</button><button id="cancel" data-es-toggler data-es-toggler-target="#a" data-es-toggler-value="cancelled">Cancel</button><button id="disabled" disabled data-es-toggler data-es-toggler-target="#a" data-es-toggler-value="disabled-mark">Disabled</button><div role="button" tabindex="0" id="kbd" data-es-toggler data-es-toggler-target="#b" data-es-toggler-value="keyboard">Keyboard</div>`}));
 await p.goto(f.url.replace('index.html','toggler-fixture.html'));
 return p;
}
test('multiple classes, mixed initial states, attributes and accessible state',async()=>{
 const p=await page();try{
  const c=p.locator('#class');
  assert.equal(await c.getAttribute('aria-pressed'),'false');
  await c.click();
  assert.equal(await c.getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('.target.one.two').count(),2);
  await c.click();
  assert.equal(await p.locator('.target.one,.target.two').count(),0);
  await p.locator('#hide').click();assert.equal(await p.locator('#a').getAttribute('hidden'),'');
  await p.locator('#hide').click();assert.equal(await p.locator('#a').getAttribute('hidden'),null);
  await p.locator('#direction').click();assert.equal(await p.locator('#a').getAttribute('dir'),'rtl');
  await p.locator('#direction').click();assert.equal(await p.locator('#a').getAttribute('dir'),'ltr');
 }finally{await p.close();}
});
test('refused attributes, canceled transitions, disabled controls and keyboard',async()=>{
 const p=await page();try{
  await p.locator('#bad').click();assert.equal(await p.locator('#a').getAttribute('onclick'),null);
  for(const name of ['src','srcdoc','href','style','id','onerror','data-es-toggler-target']){
   await p.locator('#bad').evaluate((e,name)=>e.setAttribute('data-es-toggler-attribute',name),name);
   assert.equal(await p.locator('#bad').evaluate(e=>EnderStyle.toggler.toggle(e)),false,name);
  }
  await p.locator('#cancel').evaluate(e=>e.addEventListener('enderstyle:toggler:beforechange',event=>event.preventDefault()));
  await p.locator('#cancel').click();assert.equal(await p.locator('#a.cancelled').count(),0);
  assert.equal(await p.locator('#disabled').evaluate(e=>EnderStyle.toggler.toggle(e)),false);
  await p.locator('#kbd').focus();await p.keyboard.press('Space');assert.equal(await p.locator('#b.keyboard').count(),1);
  await p.keyboard.press('Enter');assert.equal(await p.locator('#b.keyboard').count(),0);
 }finally{await p.close();}
});
test('dynamic insertion and target changes, disposal, exact event count',async()=>{
 const p=await page();try{
  const result=await p.evaluate(()=>{
   const trigger=document.createElement('button');trigger.type='button';trigger.dataset.esToggler='';trigger.dataset.esTogglerTarget='#b';trigger.dataset.esTogglerValue='dynamic';document.body.append(trigger);
   let count=0;trigger.addEventListener('enderstyle:toggler:change',()=>count++);
   const a=EnderStyle.toggler.init(trigger),b=EnderStyle.toggler.init(trigger);
   trigger.click();const first=document.querySelector('#b').classList.contains('dynamic');
   trigger.dataset.esTogglerTarget='#a';trigger.click();const second=document.querySelector('#a').classList.contains('dynamic');
   a();trigger.click();const restored=trigger.getAttribute('aria-pressed');
   EnderStyle.toggler.init(trigger);trigger.click();return {same:a===b,first,second,restored,count};
  });
  assert.deepEqual(result,{same:true,first:true,second:true,restored:null,count:3});
 }finally{await p.close();}
});
