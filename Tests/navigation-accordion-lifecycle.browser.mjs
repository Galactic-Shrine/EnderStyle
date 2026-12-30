import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup,viewport={width:500,height:600}){
 const p=await f.browser.newPage({viewport});await p.setContent('<!doctype html><style>'+css+'</style>'+markup);await p.addScriptTag({content:js});return p;
}
const nav=(navbar=false)=>`<nav id="nav" ${navbar?'data-es-navbar class="es-navbar"':'data-es-nav'}><button id="toggle" ${navbar?'data-es-navbar-toggle':'data-es-nav-toggle'} aria-controls="panel" aria-expanded="mixed">Menu</button><div id="panel" hidden="until-found"><a href="#x" hidden>Hidden link</a><a href="#x" aria-disabled="true">Disabled link</a><a href="#x" style="visibility:hidden">Invisible link</a><a id="good" href="#y">Good</a></div></nav>`;
for(const navbar of [false,true])test('responsive '+(navbar?'navbar':'navigation')+' transfers focus from disappearing mobile toggle to a visible enabled link',async()=>{
 const p=await page(nav(navbar));
 try{
  await p.locator('#toggle').focus();assert.ok(await p.locator('#toggle').evaluate(e=>e===document.activeElement));
  await p.setViewportSize({width:1300,height:600});await p.waitForFunction(()=>document.getElementById('toggle').hidden,{},{timeout:3000});
  assert.ok(await p.locator('#good').evaluate(e=>e===document.activeElement));
  await p.setViewportSize({width:500,height:600});await p.waitForFunction(()=>!document.getElementById('toggle').hidden&&document.getElementById('panel').hidden,{},{timeout:3000});
  assert.ok(await p.locator('#toggle').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
test('navigation disposal restores exact authored attributes and stale teardown leaves the new mobile instance intact',async()=>{
 const p=await page(nav());
 try{
  const result=await p.evaluate(()=>{const root=document.getElementById('nav');const old=EnderStyle.navigation.init(root);old();const restored=[toggle.getAttribute('hidden'),panel.getAttribute('hidden'),toggle.getAttribute('aria-expanded')];const fresh=EnderStyle.navigation.init(root);old();return {restored,same:EnderStyle.navigation.init(root)===fresh,hidden:panel.hidden,toggleVisible:!toggle.hidden};});
  assert.deepEqual(result,{restored:[null,'until-found','mixed'],same:true,hidden:true,toggleVisible:true});
  await p.locator('#toggle').click();assert.ok(await p.locator('#panel').isVisible());
 }finally{await p.close();}
});
test('fixed navbar releases its enhancements without erasing the original spacer CSS value, priority or markup',async()=>{
 const fixed=nav(true).replace('class="es-navbar"','class="es-navbar es-navbar--fixed" data-es-navbar-spacer="spacer" data-es-navbar-ready="authored"')+'<div id="spacer" class="es-navbar__spacer" style="--es-navbar-offset:17px !important"></div>';
 const p=await page(fixed);
 try{
  const result=await p.evaluate(()=>{const root=document.getElementById('nav');const old=EnderStyle.navbar.init(root);old();const restored=[toggle.getAttribute('hidden'),panel.getAttribute('hidden'),toggle.getAttribute('aria-expanded'),root.getAttribute('data-es-navbar-ready'),spacer.style.getPropertyValue('--es-navbar-offset'),spacer.style.getPropertyPriority('--es-navbar-offset')];return restored;});
  assert.deepEqual(result,[null,'until-found','mixed','authored','17px','important']);
 }finally{await p.close();}
});
test('an old navbar disposer cannot remove the fixed spacer or re-open the replacement mobile panel',async()=>{
 const fixed=nav(true).replace('class="es-navbar"','class="es-navbar es-navbar--fixed" data-es-navbar-spacer="spacer"')+'<div id="spacer" class="es-navbar__spacer"></div>';
 const p=await page(fixed);
 try{
  const result=await p.evaluate(()=>{const root=document.getElementById('nav');const old=EnderStyle.navbar.init(root);old();const fresh=EnderStyle.navbar.init(root);old();return {same:EnderStyle.navbar.init(root)===fresh,ready:root.hasAttribute('data-es-navbar-ready'),hidden:panel.hidden,offset:spacer.style.getPropertyValue('--es-navbar-offset')};});
  assert.equal(result.same,true);assert.equal(result.ready,true);assert.equal(result.hidden,true);assert.ok(result.offset.endsWith('px'));
 }finally{await p.close();}
});
const accordion='<div id="acc" data-es-accordion="single"><details id="a"><summary id="sa">A</summary>A</details><details id="b" hidden><summary id="sb">B</summary>B</details><details id="c"><summary id="sc">C</summary>C</details><details id="d" style="visibility:hidden"><summary id="sd">D</summary>D</details></div>';
test('single accordion keeps the last independently opened disclosure in a same-turn programmatic sequence',async()=>{
 const p=await page(accordion);
 try{
  const opened=await p.evaluate(async()=>{a.open=true;b.open=true;c.open=true;await new Promise(r=>setTimeout(r,80));return [a,b,c].filter(e=>e.open).map(e=>e.id);});
  assert.deepEqual(opened,['c']);
  const reversed=await p.evaluate(async()=>{c.open=false;c.open=true;a.open=true;await new Promise(r=>setTimeout(r,80));return [a,b,c].filter(e=>e.open).map(e=>e.id);});
  assert.deepEqual(reversed,['a']);
 }finally{await p.close();}
});
test('accordion keyboard navigation skips hidden and invisible headers',async()=>{
 const p=await page(accordion);
 try{
  await p.locator('#sa').focus();await p.keyboard.press('ArrowDown');assert.ok(await p.locator('#sc').evaluate(e=>e===document.activeElement));
  await p.keyboard.press('End');assert.ok(await p.locator('#sc').evaluate(e=>e===document.activeElement));
  await p.keyboard.press('ArrowDown');assert.ok(await p.locator('#sa').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
test('an obsolete accordion disposer leaves the replacement and its current handlers intact',async()=>{
 const p=await page(accordion);
 try{
  const same=await p.evaluate(()=>{const old=EnderStyle.accordion.init(acc);old();const fresh=EnderStyle.accordion.init(acc);old();return EnderStyle.accordion.init(acc)===fresh;});
  assert.equal(same,true);
  await p.locator('#sa').click();await p.locator('#sc').click();await p.waitForTimeout(80);assert.equal(await p.locator('#a').evaluate(e=>e.open),false);
 }finally{await p.close();}
});
test('multiple accordions and nested single accordions retain independent native openings',async()=>{
 const p=await page('<div id="outer" data-es-accordion="multiple"><details id="aa"><summary>Outer A</summary><div id="inner" data-es-accordion="single"><details id="i1"><summary>Inner A</summary></details><details id="i2"><summary>Inner B</summary></details></div></details><details id="bb"><summary>Outer B</summary></details></div>');
 try{
  const result=await p.evaluate(async()=>{aa.open=true;bb.open=true;i1.open=true;i2.open=true;await new Promise(r=>setTimeout(r,80));return {outer:[aa.open,bb.open],inner:[i1.open,i2.open]};});
  assert.deepEqual(result,{outer:[true,true],inner:[false,true]});
 }finally{await p.close();}
});
