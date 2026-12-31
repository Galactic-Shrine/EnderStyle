import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const html=(root=true)=>`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script>
<nav id="spy" class="es-nav es-nav--horizontal" data-es-scrollspy ${root?'data-es-scrollspy-root="region"':''} data-es-scrollspy-offset="12"><ul class="es-nav__links"><li><a href="#s1" aria-current="page">One</a></li><li><a href="#s2">Two</a></li><li><a href="#s3">Three</a></li><li><a href="#absent">Missing</a></li></ul></nav>
<div id="region" ${root?'class="es-scrollspy-region" style="--es-scrollspy-height:16rem"':''} tabindex="0">${[1,2,3].map(i=>`<section id="s${i}" style="min-height:${root?230:800}px">Section ${i}</section>`).join('')}</div>`;
async function open(p,root=true){await p.route('**/Demo/scrollspy-fixture.html',r=>r.fulfill({contentType:'text/html',body:html(root)}));await p.goto(f.url.replace('index.html','scrollspy-fixture.html'));}
test('scrollspy marks the visible section without shifting focus, handles bottom and restores authored state',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900}});try{
  await open(p);const nav=p.locator('#spy');await nav.waitFor();await p.locator('#spy[data-es-scrollspy-ready]').waitFor();
  const active=()=>nav.locator('a[aria-current="location"]');assert.equal(await active().getAttribute('href'),'#s1');
  await nav.locator('a[href="#s1"]').focus();await p.locator('#region').evaluate(e=>e.scrollTop=235);
  await p.waitForFunction(()=>document.querySelector('#spy a[aria-current=location]')?.getAttribute('href')==='#s2');
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('href')),'#s1');
  await p.locator('#region').evaluate(e=>e.scrollTop=e.scrollHeight);await p.waitForFunction(()=>document.querySelector('#spy a[aria-current=location]')?.getAttribute('href')==='#s3');
  assert.equal(await nav.locator('a[aria-current]').count(),1);assert.equal(await nav.locator('a[href="#absent"]').getAttribute('aria-current'),null);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const disposed=await nav.evaluate(e=>{const a=EnderStyle.scrollspy.init(e),b=EnderStyle.scrollspy.init(e);const equal=a===b;a();return {equal,ready:e.hasAttribute('data-es-scrollspy-ready'),current:e.querySelector('[aria-current]')?.getAttribute('aria-current')};});
  assert.deepEqual(disposed,{equal:true,ready:false,current:'page'});
 }finally{await p.close();}
});
test('document scrollspy tracks page scrolling, native links work without JavaScript',async()=>{
 const p=await f.browser.newPage({viewport:{width:1000,height:600}});try{
  await open(p,false);await p.locator('#spy[data-es-scrollspy-ready]').waitFor();await p.evaluate(()=>window.scrollTo(0,document.getElementById('s2').offsetTop+5));await p.waitForFunction(()=>document.querySelector('#spy a[aria-current=location]')?.getAttribute('href')==='#s2');
  await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await p.waitForFunction(()=>document.querySelector('#spy a[aria-current=location]')?.getAttribute('href')==='#s3');
 }finally{await p.close();}
 const nojs=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:800}});try{await open(nojs);await nojs.locator('a[href="#s2"]').click();assert.ok(nojs.url().endsWith('#s2'));assert.equal(await nojs.locator('#spy').getAttribute('data-es-scrollspy-ready'),null);}finally{await nojs.close();}
});

test('scrollspy chooses by actual visual position even when link order differs and targets are hidden',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900}});
 try{
  await open(p);
  await p.locator('#spy').evaluate(nav=>{EnderStyle.scrollspy.init(nav)();const list=nav.querySelector('ul');list.prepend(list.querySelector('a[href="#s3"]').parentElement);EnderStyle.scrollspy.init(nav);});
  const current=p.locator('#spy [aria-current="location"]');
  assert.equal(await current.getAttribute('href'),'#s1');
  await p.locator('#region').evaluate(e=>e.scrollTop=e.scrollHeight);
  await p.waitForFunction(()=>document.querySelector('#spy [aria-current=location]')?.getAttribute('href')==='#s3');
  await p.locator('#s3').evaluate(e=>e.hidden=true);
  await p.waitForFunction(()=>document.querySelector('#spy [aria-current=location]')?.getAttribute('href')==='#s2');
  await p.locator('#s2').evaluate(e=>e.hidden=true);
  await p.waitForFunction(()=>document.querySelector('#spy [aria-current=location]')?.getAttribute('href')==='#s1');
  await p.locator('#s1').evaluate(e=>e.hidden=true);
  await p.waitForFunction(()=>!document.querySelector('#spy [aria-current=location]'));
 }finally{await p.close();}
});
