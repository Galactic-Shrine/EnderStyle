import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,openDemoTheme,closeDemoTheme} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('fixed translucent navbar reserves space and supports theme, search and account',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:850}});
 try{
  await p.goto(f.url.replace('index.html','navbar.html'));const n=p.locator('#main-navbar');
  assert.equal(await n.evaluate(e=>getComputedStyle(e).position),'fixed');
  assert.match(await n.evaluate(e=>getComputedStyle(e).backdropFilter),/blur\(10px\).*saturate\(1.25\)/);
  assert.match(await n.evaluate(e=>getComputedStyle(e).backgroundColor),/0\.5/);
  const a=await n.boundingBox(),b=await p.locator('#navbar-offset').boundingBox();assert.ok(Math.abs(a.height-b.height)<1);assert.ok(a.height>=44&&a.height<=54,'compact navbar: '+a.height);
  assert.equal(await p.locator('#navbar-content').isVisible(),true);assert.equal(await p.locator('#main-navbar [data-es-navbar-toggle]').isVisible(),false);
  await p.getByRole('searchbox').fill('composants');await p.locator('#account summary').click();await p.locator('#account-state').selectOption({label:'Absent'});assert.equal(await p.locator('#account').evaluate(e=>e.open),true);
  await openDemoTheme(p);await p.locator('button[data-es-theme-control="light"]').click();await closeDemoTheme(p);assert.equal(await p.locator('#account').evaluate(e=>e.open),false);
  assert.equal(await p.locator('#secondary-navbar').evaluate(e=>getComputedStyle(e).backdropFilter),'none');
  await p.evaluate(()=>scrollTo(0,400));assert.ok(Math.abs((await n.boundingBox()).y)<1);
 }finally{await p.close();}
});
test('mobile navbar expands, keeps nested form inside viewport, Escape closes and restores focus',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:700}});
 try{
  await p.goto(f.url.replace('index.html','navbar.html'));const toggle=p.locator('#main-navbar [data-es-navbar-toggle]');
  assert.equal(await p.locator('#navbar-content').isVisible(),false);await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  await p.locator('#account summary').click();assert.equal(await p.locator('#account-state').isVisible(),true);
  assert.equal(await p.locator('#account .es-dropdown__panel').evaluate(e=>getComputedStyle(e).position),'static');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('#account-state').focus();await p.keyboard.press('Escape');
  assert.equal(await p.locator('#account').evaluate(e=>e.open),false);await p.keyboard.press('Escape');
  assert.equal(await p.locator('#navbar-content').isVisible(),false);assert.equal(await toggle.evaluate(e=>document.activeElement===e),true);
  await p.setViewportSize({width:1280,height:750});await p.locator('#navbar-content').waitFor({state:'visible'});await toggle.waitFor({state:'hidden'});assert.equal(await p.locator('#navbar-content').isVisible(),true);assert.equal(await toggle.isVisible(),false);
 }finally{await p.close();}
});
test('navbar has usable links and form without JS',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:800},javaScriptEnabled:false});
 try{await p.goto(f.url.replace('index.html','navbar.html'));assert.equal(await p.locator('#navbar-content').isVisible(),true);await p.locator('#services summary').click();assert.equal(await p.locator('#services').getByRole('link',{name:'Interactions'}).isVisible(),true);assert.equal(await p.getByRole('searchbox').isVisible(),true);}finally{await p.close();}
});
test('navbar density is configurable without changing the responsive layout',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:850}});
 try{await p.goto(f.url.replace('index.html','navbar.html'));const n=p.locator('#main-navbar');const before=await n.boundingBox();
 await n.evaluate(e=>{e.style.setProperty('--es-navbar-padding-block','0.8rem');});await p.waitForFunction(()=>document.querySelector('#navbar-offset').getBoundingClientRect().height>60);
 const after=await n.boundingBox(); assert.ok(after.height>before.height+10);
 assert.ok(Math.abs(after.height-(await p.locator('#navbar-offset').boundingBox()).height)<1);
 }finally{await p.close();}
});
