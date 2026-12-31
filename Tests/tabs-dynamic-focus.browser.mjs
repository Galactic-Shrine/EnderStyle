import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(initialize=true){
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 await p.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style><button id="outside">Outside</button><div id="root" '+(initialize?'data-es-tabs':'')+'><nav data-es-tablist><a id="one" data-es-tab href="#p1">One</a><a id="two" data-es-tab href="#p2">Two</a><a id="three" data-es-tab href="#p3">Three</a></nav><section id="p1" data-es-tabpanel><button id="in1">First</button></section><section id="p2" data-es-tabpanel><button id="in2">Second</button></section><section id="p3" data-es-tabpanel><button id="in3">Third</button></section></div>');
 await p.addScriptTag({content:js});return p;
}
test('late initialization preserves focus and selected panel instead of hiding the focused control',async()=>{
 const p=await page(false);
 try{
  await p.locator('#in2').focus();
  await p.evaluate(()=>{root.dataset.esTabs='';EnderStyle.tabs.init(root);});
  assert.equal(await p.locator('#two').getAttribute('aria-selected'),'true');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'in2');
  assert.equal(await p.locator('#p2').isVisible(),true);
 }finally{await p.close();}
});
test('external hash navigation restores focus only when the old panel or tab has focus',async()=>{
 const p=await page();
 try{
  await p.locator('#in1').focus();
  await p.evaluate(()=>location.hash='p2');
  await p.waitForFunction(()=>two.getAttribute('aria-selected')==='true');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'two');
  await p.locator('#outside').focus();
  await p.evaluate(()=>{history.pushState(null,'','#p3');dispatchEvent(new HashChangeEvent('hashchange'));});
  await p.waitForFunction(()=>three.getAttribute('aria-selected')==='true');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
 }finally{await p.close();}
});
test('hidden and inert tabs ignore synthetic clicks and keyboard traversal',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{two.inert=true;three.hidden=true;});
  await p.locator('#one').focus();
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#one').getAttribute('aria-selected'),'true');
  await p.evaluate(()=>two.click());
  assert.equal(await p.locator('#one').getAttribute('aria-selected'),'true');
  await p.evaluate(()=>three.click());
  assert.equal(await p.locator('#one').getAttribute('aria-selected'),'true');
 }finally{await p.close();}
});

test('tabs initialized inside a hidden parent panel work once the parent is opened',async()=>{
 const p=await page(false);
 try{
  await p.evaluate(()=>{
   const wrapper=document.createElement('div');wrapper.hidden=true;
   root.before(wrapper);wrapper.append(root);
   root.dataset.esTabs='';EnderStyle.tabs.init(root);
   wrapper.hidden=false;
  });
  assert.equal(await p.locator('#one').getAttribute('aria-selected'),'true');
  await p.locator('#two').click();
  assert.equal(await p.locator('#two').getAttribute('aria-selected'),'true');
 }finally{await p.close();}
});
