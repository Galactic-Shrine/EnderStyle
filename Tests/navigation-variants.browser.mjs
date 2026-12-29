import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {compileString} from 'sass';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';

let f,css;
const links='<ul class="es-nav__links"><li><a href="#overview" aria-current="page">Overview</a></li><li><a href="#files">Files</a></li><li><a href="#settings">Settings</a></li><li><span aria-disabled="true">Coming soon</span></li></ul>';
const variant=(id,classes)=>`<nav id="${id}" class="es-nav ${classes}" aria-label="${id}">${links}</nav>`;
before(async()=>{
 f=await fixture();
 css=compileString('@use "Theme/Tokens"; @use "Components/Navigation";',{loadPaths:[fileURLToPath(new URL('../Src/Scss/',import.meta.url))]}).css;
});
after(async()=>{if(f)await f.close();});
async function page(options={}){
 const p=await f.browser.newPage(options);
 const cases=[['base',''],['compact','es-nav--compact'],['plain','es-nav--unstyled'],['pill','es-nav--pill'],['underline','es-nav--underline es-nav--unstyled'],['center','es-nav--center es-nav--horizontal'],['end','es-nav--end es-nav--horizontal'],['justified','es-nav--justified es-nav--horizontal'],['vertical','es-nav--vertical']];
 await p.setContent(`<!doctype html><html lang="en" data-es-theme="ender"><style>${css}</style><body>${cases.map(([id,c])=>variant(id,c)).join('')}</body></html>`);
 return p;
}
test('navigation variants preserve the native links, current state and disabled nonlinks',async()=>{
 const p=await page({javaScriptEnabled:false,viewport:{width:1200,height:900}});try{
  for(const id of ['base','compact','plain','pill','underline','center','end','justified','vertical']){
   const nav=p.locator('#'+id);assert.equal(await nav.getByRole('link').count(),3);
   assert.equal(await nav.getByRole('link',{name:'Overview'}).getAttribute('aria-current'),'page');
   assert.equal(await nav.locator('[aria-disabled=true]').evaluate(e=>e.tagName==='SPAN'&&e.tabIndex<0),true);
  }
  await p.locator('#base a').first().focus();await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Files');
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Settings');
  await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.closest('nav').id),'compact');
 }finally{await p.close();}
});
test('pill, underline, frameless and compact modify only presentation',async()=>{
 const p=await page({viewport:{width:1200,height:900}});try{
  assert.ok(await p.locator('#compact a').first().evaluate(e=>parseFloat(getComputedStyle(e).paddingBlockStart)<10));
  assert.equal(await p.locator('#plain').evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');
  assert.ok(await p.locator('#pill a').first().evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>=e.getBoundingClientRect().height/2));
  const current=p.locator('#underline [aria-current=page]');
  assert.equal(await current.evaluate(e=>getComputedStyle(e).borderBottomWidth),'2px');
  assert.equal(await current.evaluate(e=>getComputedStyle(e).borderBottomColor===getComputedStyle(e).color),true);
  assert.equal(await current.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
 }finally{await p.close();}
});
test('alignment, equal widths and responsive wrapping do not overflow the viewport',async()=>{
 const p=await page({viewport:{width:1200,height:900}});try{
  assert.equal(await p.locator('#center ul').evaluate(e=>getComputedStyle(e).justifyContent),'center');
  assert.match(await p.locator('#end ul').evaluate(e=>getComputedStyle(e).justifyContent),/^(?:flex-|flow-)?end$/);
  assert.equal(await p.locator('#vertical ul').evaluate(e=>getComputedStyle(e).flexDirection),'column');
  const widths=await p.locator('#justified li').evaluateAll(elements=>elements.map(e=>e.getBoundingClientRect().width));
  assert.ok(Math.max(...widths)-Math.min(...widths)<1);
  await p.setViewportSize({width:320,height:900});
  assert.equal(await p.locator('#base ul').evaluate(e=>getComputedStyle(e).flexDirection),'column');
  assert.equal(await p.locator('#center ul').evaluate(e=>getComputedStyle(e).flexDirection),'row');
  assert.equal(await p.locator('#justified ul').evaluate(e=>getComputedStyle(e).flexWrap),'wrap');
  assert.equal(await p.locator('#vertical ul').evaluate(e=>getComputedStyle(e).flexDirection),'column');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
