import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage();p.setDefaultTimeout(3000);await p.setContent('<!doctype html>'+markup);await p.addScriptTag({content:js});return p;
}
const dismiss='<button id="show" type="button" data-es-show="alert" hidden>Show</button><section id="alert" data-es-dismissible role="alert">Message<button id="close" type="button" data-es-dismiss="alert" data-es-focus-return="show" aria-controls="original" hidden>Close</button></section><div id="region" role="status"></div><button id="announce" type="button" data-es-announce="region" data-es-message="test message" hidden>Announce</button>';
test('old status disposers cannot erase replacement handlers and authored controls are restored',async()=>{
 const p=await page(dismiss);
 try{
  const result=await p.evaluate(()=>{
   const {initDismiss,initShow,initAnnounce}=EnderStyle.status;
   const buttons=[[document.querySelector('#close'),initDismiss],[document.querySelector('#show'),initShow],[document.querySelector('#announce'),initAnnounce]];
   return buttons.map(([button,init])=>{const off=init(button);off();const restored=[button.hidden,button.getAttribute('aria-controls')];const fresh=init(button);off();return [restored,init(button)===fresh,button.hidden,button.getAttribute('aria-controls')];});
  });
  assert.deepEqual(result,[[[true,'original'],true,false,'alert'],[[true,null],true,false,'alert'],[[true,null],true,false,'region']]);
  await p.locator('#close').click();assert.equal(await p.locator('#alert').isVisible(),false);
  await p.locator('#show').click();assert.ok(await p.locator('#alert').isVisible());
  await p.locator('#announce').click();assert.equal(await p.locator('#region').textContent(),'test message');
 }finally{await p.close();}
});
test('disposing a dismissible alert in focus handler does not hide it from replacement instance',async()=>{
 const p=await page(dismiss);
 try{
  await p.evaluate(()=>{const close=document.querySelector('#close'),show=document.querySelector('#show');const off=EnderStyle.status.initDismiss(close);show.addEventListener('focus',()=>{off();EnderStyle.status.initDismiss(close);},{once:true});});
  await p.locator('#close').click();assert.ok(await p.locator('#alert').isVisible());
  await p.locator('#close').click();assert.equal(await p.locator('#alert').isVisible(),false);
 }finally{await p.close();}
});
const search='<div id="searchRoot" data-es-search-field><input id="query" type="search" data-es-search-input value="sample"><button id="clear" type="button" data-es-search-clear hidden>Clear</button></div>';
test('search clear tracks all disabled fieldset ancestors and native legend exceptions',async()=>{
 const p=await page('<fieldset id="outer"><fieldset id="inner">'+search+'</fieldset></fieldset>');
 try{
  assert.ok(await p.locator('#clear').isVisible());
  await p.locator('#outer').evaluate(e=>e.disabled=true);await p.waitForFunction(()=>document.querySelector('#clear').hidden);
  assert.ok(await p.locator('#query').isDisabled());assert.equal(await p.locator('#clear').getAttribute('aria-disabled'),'true');
  await p.locator('#outer').evaluate(e=>e.disabled=false);await p.waitForFunction(()=>!document.querySelector('#clear').hidden);
  await p.locator('#inner').evaluate(e=>e.disabled=true);await p.waitForFunction(()=>document.querySelector('#clear').hidden);
  await p.locator('#inner').evaluate(e=>e.disabled=false);await p.waitForFunction(()=>!document.querySelector('#clear').hidden);
  await p.locator('#clear').click();assert.equal(await p.locator('#query').inputValue(),'');
 }finally{await p.close();}
 const q=await page('<fieldset disabled><legend>'+search+'</legend><input disabled></fieldset>');
 try{assert.ok(await q.locator('#clear').isVisible());assert.ok(await q.locator('#query').isEnabled());await q.locator('#clear').click();assert.equal(await q.locator('#query').inputValue(),'');}finally{await q.close();}
});
test('search clear respects its own inherited disabled state even if input is enabled',async()=>{
 const p=await page('<div id="searchRoot" data-es-search-field><input id="query" type="search" data-es-search-input value="sample"><fieldset id="buttonGroup"><button id="clear" type="button" data-es-search-clear hidden>Clear</button></fieldset></div>');
 try{
  await p.locator('#buttonGroup').evaluate(e=>e.disabled=true);await p.waitForFunction(()=>document.querySelector('#clear').hidden);
  assert.ok(await p.locator('#query').isEnabled());assert.equal(await p.locator('#query').inputValue(),'sample');
  await p.locator('#buttonGroup').evaluate(e=>e.disabled=false);await p.waitForFunction(()=>!document.querySelector('#clear').hidden);
  await p.locator('#clear').click();assert.equal(await p.locator('#query').inputValue(),'');
 }finally{await p.close();}
});
for(const event of ['focus','input','change']){
 test('search disposal during '+event+' interrupts all subsequent stale clear events',async()=>{
  const p=await page(search);
  try{
   await p.evaluate(event=>{const root=document.querySelector('#searchRoot'),input=document.querySelector('#query');const off=EnderStyle.searchfield.init(root);window.events=[];for(const name of ['input','change'])input.addEventListener(name,()=>events.push(name));root.addEventListener('enderstyle:search-clear',()=>events.push('custom'));input.addEventListener(event,()=>{off();EnderStyle.searchfield.init(root);},{once:true});},event);
   await p.locator('#clear').click();
   assert.deepEqual(await p.evaluate(()=>events),event==='focus'?[]:event==='input'?['input']:['input','change']);
   assert.equal(await p.locator('#query').inputValue(),'');
   await p.locator('#query').fill('another');await p.locator('#clear').click();assert.equal(await p.locator('#query').inputValue(),'');assert.equal(await p.evaluate(()=>events.at(-1)),'custom');
  }finally{await p.close();}
 });
}
const password=(id,content='')=>'<div id="'+id+'" data-es-password>'+content+'<input id="'+id+'Input" type="password" value="SyntheticExample123"><button id="'+id+'Toggle" type="button" data-es-password-toggle data-es-password-show-label="Show" data-es-password-hide-label="Hide" hidden><span data-es-password-show>Show</span><span data-es-password-hide hidden>Hide</span></button><div id="'+id+'Strength" data-es-password-strength hidden><meter id="'+id+'Meter" min="0" max="4"></meter><span data-es-password-status data-es-password-empty="Empty" data-es-password-weak="Weak" data-es-password-fair="Fair" data-es-password-good="Good" data-es-password-strong="Strong">Initial</span></div></div>';
test('an incomplete password parent never registers the nested child field and toggle as its own',async()=>{
 const p=await page('<div id="outer" data-es-password>'+password('child')+'</div>');
 try{
  assert.equal(await p.evaluate(()=>{const outer=document.querySelector('#outer');return EnderStyle.password.init(outer)===EnderStyle.password.init(outer);}),false);
  await p.locator('#childToggle').click();assert.equal(await p.locator('#childInput').getAttribute('type'),'text');
  await p.locator('#childToggle').click();assert.equal(await p.locator('#childInput').getAttribute('type'),'password');
 }finally{await p.close();}
});
test('nested complete password widgets own independent toggles, strength meters, labels and disposal',async()=>{
 const p=await page(password('outer',password('child')));
 try{
  await p.locator('#outerInput').fill('a');assert.equal(await p.locator('#outerMeter').evaluate(e=>e.value),1);assert.equal(await p.locator('#childMeter').evaluate(e=>e.value),4);
  await p.locator('#childToggle').click();assert.equal(await p.locator('#childInput').getAttribute('type'),'text');assert.equal(await p.locator('#outerInput').getAttribute('type'),'password');
  await p.locator('#outerToggle').click();assert.equal(await p.locator('#outerInput').getAttribute('type'),'text');
  await p.evaluate(()=>EnderStyle.password.init(document.querySelector('#outer'))());
  assert.equal(await p.locator('#outerInput').getAttribute('type'),'password');assert.equal(await p.locator('#childInput').getAttribute('type'),'text');assert.ok(await p.locator('#childToggle').isVisible());assert.equal(await p.locator('#childMeter').evaluate(e=>e.value),4);
 }finally{await p.close();}
});
