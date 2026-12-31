import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const details=(id,body,attrs='')=>`<details class="es-dropdown" id="${id}" data-es-dropdown ${attrs}><summary>${id}</summary><div class="es-dropdown__panel">${body}</div></details>`;
const item=(id,label=id)=>`<button class="es-dropdown__item" type="button" id="${id}">${label}</button>`;
const deep=details('deep',Array.from({length:14},(_,i)=>item('action'+i,'Action '+(i+1))).join('')+'<input id="entry" type="text" aria-label="Entry">');
const markup=(multiple=false,dir='ltr')=>'<div class="es-surface" dir="'+dir+'">'+details('root',details('services',item('catalogue')+deep)+details('account',item('profile')+item('preferences'))+item('contact'),(multiple?'data-es-dropdown-multiple ':'')+'style="width:145px;margin-inline:8px;" data-es-dropdown-mode="fixed"')+'<button id="outside" style="position:fixed;bottom:0;left:0">Outside</button></div>';
const get=(p,id)=>p.locator('#'+id),summary=(p,id)=>p.locator('#'+id+' > summary'),panel=(p,id)=>p.locator('#'+id+' > .es-dropdown__panel'),opened=(p,id)=>get(p,id).evaluate(e=>e.open);
async function page(f,options={}){
 const {multiple=false,dir='ltr',width=320,javaScriptEnabled=true}=options;
 const p=await f.browser.newPage({viewport:{width,height:520},javaScriptEnabled,reducedMotion:'reduce'});
 await p.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style>'+markup(multiple,dir));
 if(javaScriptEnabled)await p.addScriptTag({content:js});
 return p;
}
test('single branch mode closes sibling subtrees and restores focus from Escape',async()=>{
 const f=await fixture();try{
  const p=await page(f);await summary(p,'root').click();await summary(p,'services').click();await summary(p,'deep').click();
  assert.ok(await opened(p,'root')&&await opened(p,'services')&&await opened(p,'deep'));
  await summary(p,'account').click();assert.ok(await opened(p,'root')&&await opened(p,'account'));
  await p.waitForFunction(()=>!document.getElementById('services').open&&!document.getElementById('deep').open);
  await get(p,'profile').focus();await p.keyboard.press('Escape');
  assert.equal(await opened(p,'account'),false);assert.equal(await opened(p,'root'),true);assert.ok(await summary(p,'account').evaluate(e=>document.activeElement===e));
  await p.keyboard.press('Escape');assert.equal(await opened(p,'root'),false);assert.ok(await summary(p,'root').evaluate(e=>document.activeElement===e));
  await p.close();
 }finally{await f.close();}
});
test('multiple mode keeps sibling and deep branches open, then closes the whole tree outside',async()=>{
 const f=await fixture();try{
  const p=await page(f,{multiple:true,width:800});
  for(const id of ['root','services','deep','account'])await summary(p,id).click();
  for(const id of ['root','services','deep','account'])assert.ok(await opened(p,id),id);
  await get(p,'profile').click();for(const id of ['root','services','deep','account'])assert.ok(await opened(p,id),id);
  await get(p,'outside').click();for(const id of ['root','services','deep','account'])assert.equal(await opened(p,id),false,id);
  await summary(p,'root').click();assert.equal(await opened(p,'services'),false);assert.equal(await opened(p,'account'),false);
  await summary(p,'services').click();await summary(p,'deep').click();await summary(p,'root').click();await p.waitForFunction(()=>!document.getElementById('services').open&&!document.getElementById('deep').open);
  await p.close();
 }finally{await f.close();}
});
test('nested panels use native flow, logical keys and scrolling at 320px in both directions',async()=>{
 const f=await fixture();try{
  for(const dir of ['ltr','rtl']){
   const p=await page(f,{multiple:true,dir});await summary(p,'root').click();
   await summary(p,'services').focus();await p.keyboard.press(dir==='ltr'?'ArrowRight':'ArrowLeft');assert.ok(await opened(p,'services'));
   await summary(p,'deep').focus();await p.keyboard.press(dir==='ltr'?'ArrowRight':'ArrowLeft');assert.ok(await opened(p,'deep'));
   assert.equal(await panel(p,'services').evaluate(e=>getComputedStyle(e).position),'static');
   assert.equal(await panel(p,'deep').evaluate(e=>getComputedStyle(e).position),'static');
   await p.waitForFunction(()=>document.querySelector('#root > .es-dropdown__panel').scrollHeight>document.querySelector('#root > .es-dropdown__panel').clientHeight);
   await get(p,'action13').scrollIntoViewIfNeeded();const last=await get(p,'action13').boundingBox(),outer=await panel(p,'root').boundingBox();
   assert.ok(last.y>=outer.y-1&&last.y+last.height<=outer.y+outer.height+1,dir+' '+JSON.stringify({last,outer}));
   assert.ok(outer.x>=7&&outer.x+outer.width<=313,dir+' outer viewport');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await get(p,'entry').fill('abc');await p.keyboard.press(dir==='ltr'?'ArrowLeft':'ArrowRight');assert.ok(await opened(p,'deep'));
   await summary(p,'deep').focus();await p.keyboard.press(dir==='ltr'?'ArrowLeft':'ArrowRight');assert.equal(await opened(p,'deep'),false);
   const child=await panel(p,'services').evaluate(e=>({start:getComputedStyle(e).marginInlineStart,left:getComputedStyle(e).marginLeft,right:getComputedStyle(e).marginRight}));
   assert.ok(parseFloat(child.start)>0);assert.equal(child.start,dir==='ltr'?child.left:child.right);
   await p.close();
  }
 }finally{await f.close();}
});
test('all nested disclosures remain reachable without JavaScript',async()=>{
 const f=await fixture();try{
  const p=await page(f,{multiple:true,javaScriptEnabled:false});
  for(const id of ['root','services','deep','account'])await summary(p,id).click();
  assert.ok(await get(p,'action13').isVisible());assert.ok(await get(p,'profile').isVisible());assert.equal(await panel(p,'root').evaluate(e=>getComputedStyle(e).position),'static');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.close();
 }finally{await f.close();}
});

test('nested menu reserves room below a fixed navbar on mobile and can scroll to both ends',async()=>{
 const f=await fixture();try{
  const p=await page(f,{multiple:true});
  await p.evaluate(()=>{
   const nav=document.createElement('nav');nav.className='es-navbar es-navbar--fixed';nav.setAttribute('data-es-navbar-fixed','');nav.style.cssText='position:fixed;inset:0 0 auto;height:100px;z-index:40';document.body.append(nav);
   const root=document.getElementById('root');root.style.position='fixed';root.style.top='360px';root.style.left='8px';root.dataset.esDropdownDirection='above';
  });
  await summary(p,'root').click();await summary(p,'services').click();await summary(p,'deep').click();
  await p.waitForFunction(()=>document.querySelector('#root > .es-dropdown__panel').scrollHeight>document.querySelector('#root > .es-dropdown__panel').clientHeight);
  const outer=await panel(p,'root').boundingBox();assert.ok(outer.y>=107,JSON.stringify(outer));
  await get(p,'action13').scrollIntoViewIfNeeded();const last=await get(p,'action13').boundingBox();assert.ok(last.y>=outer.y-1&&last.y+last.height<=outer.y+outer.height+1);
  await panel(p,'root').evaluate(e=>e.scrollTop=0);assert.ok((await summary(p,'services').boundingBox()).y>=107);
  await p.close();
 }finally{await f.close();}
});
