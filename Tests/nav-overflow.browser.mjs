import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const markup=(options='')=>`<nav id="nav" class="es-nav es-nav--underline" data-es-nav-overflow ${options} style="width:700px;max-width:100%"><ul class="es-nav__links" data-es-overflow-list><li data-es-overflow-keep id="a"><a href="#a">Dashboard</a></li><li id="b"><a href="#b">Documents</a></li><li id="c"><button type="button" class="es-button">Settings</button></li><li id="d"><a href="#d">Analytics</a></li><li id="e"><span aria-disabled="true">Unavailable</span></li><li data-es-overflow-more hidden><details><summary class="es-button es-button--secondary">More</summary><ul data-es-overflow-menu></ul></details></li></ul></nav>`;
async function open(options='',width=800){
 const p=await f.browser.newPage({viewport:{width,height:700}});
 await p.route('**/Demo/navoverflow-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script>${markup(options)}<button id="outside">Outside</button>`}));
 await p.goto(f.url.replace('index.html','navoverflow-fixture.html'));
 await p.locator('#nav[data-es-overflow-ready]').waitFor();
 return p;
}
const menuIds=p=>p.locator('[data-es-overflow-menu] > li').evaluateAll(nodes=>nodes.map(n=>n.id));
const topIds=p=>p.locator('[data-es-overflow-list] > li:not([data-es-overflow-more])').evaluateAll(nodes=>nodes.map(n=>n.id));
test('Priority+ moves real items, keeps pinned items and restores order on growth',async()=>{
 const p=await open();try{
  assert.deepEqual(await menuIds(p),[]);
  await p.locator('#c button').evaluate(e=>{e.addEventListener('click',()=>globalThis.hit=(globalThis.hit??0)+1);globalThis.original=e;});
  await p.locator('#nav').evaluate(e=>e.style.width='260px');
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length>=2);
  assert.ok((await topIds(p)).includes('a'));
  assert.ok((await menuIds(p)).includes('c'));
  await p.locator('[data-es-overflow-more] summary').click();
  await p.locator('#c button').click();
  assert.equal(await p.evaluate(()=>globalThis.hit),1);
  assert.ok(await p.evaluate(()=>globalThis.original===document.querySelector('#c button')));
  await p.locator('#nav').evaluate(e=>e.style.width='700px');
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length===0);
  assert.deepEqual(await topIds(p),['a','b','c','d','e']);
  assert.ok(await p.locator('[data-es-overflow-more]').isHidden());
 }finally{await p.close();}
});
test('minimum, collapse threshold, keyboard, disabled and RTL remain usable',async()=>{
 const p=await open('data-es-overflow-min="2" data-es-overflow-collapse-below="220"',320);try{
  await p.locator('#nav').evaluate(e=>{e.dir='rtl';e.style.width='290px';});
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length>0);
  assert.ok((await topIds(p)).length>=2);
  await p.locator('#nav').evaluate(e=>e.style.width='200px');
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length===4);
  assert.deepEqual(await topIds(p),['a']);
  await p.locator('[data-es-overflow-more] summary').click();
  assert.equal(await p.locator('#e span').getAttribute('aria-disabled'),'true');
  await p.locator('#d a').focus();await p.keyboard.press('Escape');
  assert.equal(await p.locator('[data-es-overflow-more] details').evaluate(e=>e.open),false);
  assert.ok(await p.locator('[data-es-overflow-more] summary').evaluate(e=>document.activeElement===e));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
test('new and deleted items, preserved identity, focus and disposal',async()=>{
 const p=await open('',320);try{
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length>0);
  await p.locator('#nav').evaluate(e=>{const li=document.createElement('li');li.id='f';li.innerHTML='<a href="#f">New document</a>';e.querySelector('[data-es-overflow-list]').insertBefore(li,e.querySelector('[data-es-overflow-more]'));});
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu] #f'));
  await p.locator('#e').evaluate(e=>e.remove());
  await p.locator('[data-es-overflow-more] summary').click();
  await p.locator('#f a').focus();
  await p.setViewportSize({width:1000,height:700});
  await p.locator('#nav').evaluate(e=>e.style.width='900px');
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length===0);
  assert.deepEqual(await topIds(p),['a','b','c','d','f']);
  assert.ok(await p.locator('#f a').evaluate(e=>document.activeElement===e));
  const result=await p.locator('#nav').evaluate(e=>{const a=EnderStyle.navoverflow.init(e),b=EnderStyle.navoverflow.init(e);a();a();return {same:a===b,ready:e.hasAttribute('data-es-overflow-ready'),comments:[...e.querySelector('[data-es-overflow-list]').childNodes].filter(n=>n.nodeType===8).length};});
  assert.deepEqual(result,{same:true,ready:false,comments:0});
 }finally{await p.close();}
});

test('collapsed menu stays within the viewport and fixed placement escapes clipping',async()=>{
 const p=await open('data-es-overflow-collapse-below="500" data-es-overflow-fixed',320);try{
  await p.locator('#nav').evaluate(e=>{e.style.width='210px';e.style.overflow='hidden';});
  await p.waitForFunction(()=>document.querySelector('[data-es-overflow-menu]').children.length===4);
  await p.locator('[data-es-overflow-more] summary').click();
  await p.waitForFunction(()=>{const e=document.querySelector('[data-es-overflow-menu]');return e.style.getPropertyValue('--es-overflow-left')!=='';});
  const rect=await p.locator('[data-es-overflow-menu]').boundingBox();
  assert.ok(rect.x>=0&&rect.x+rect.width<=321);
  assert.equal(await p.locator('[data-es-overflow-menu]').evaluate(e=>getComputedStyle(e).position),'fixed');
 }finally{await p.close();}
});
