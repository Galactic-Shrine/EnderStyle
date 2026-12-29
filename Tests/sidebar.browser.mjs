import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('sidebar groups are accessible without JS and layout stacks responsively',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:1200,height:800}});
 try{await p.goto(f.url.replace('index.html','sidebar.html'));let a=await p.locator('#sidebar').boundingBox(),b=await p.locator('.es-sidebar-content').boundingBox();assert.ok(a.x+a.width<=b.x);
 await p.locator('.es-sidebar__section summary').click();assert.equal(await p.locator('#sidebar').getByRole('link',{name:'Menus',exact:true}).isVisible(),false);await p.locator('.es-sidebar__section summary').click();assert.equal(await p.locator('#sidebar').getByRole('link',{name:'Menus',exact:true}).isVisible(),true);
 await p.setViewportSize({width:320,height:800});a=await p.locator('#sidebar').boundingBox();b=await p.locator('.es-sidebar-content').boundingBox();assert.ok(a.y+a.height<=b.y);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await p.getByRole('button',{name:'Gauche'}).isVisible(),false);
 }finally{await p.close();}
});
test('all four drawer positions use native modality, restore focus and lock scrolling',async()=>{
 const p=await f.browser.newPage({viewport:{width:1000,height:700},reducedMotion:'reduce'});
 try{await p.goto(f.url.replace('index.html','sidebar.html'));
 for(const [name,id] of [['Gauche','left'],['Droite','right'],['Haut','top'],['Bas','bottom']]){
  const trigger=p.getByRole('button',{name,exact:true}),d=p.locator('#drawer-'+id);await trigger.click();await d.waitFor({state:'visible'});
  assert.equal(await d.evaluate(e=>e.matches(':modal')),true);assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),true);
  const a=await d.boundingBox(); assert.ok(id==='left'?a.x<1:id==='right'?Math.abs(a.x+a.width-1000)<1:id==='top'?a.y<1:Math.abs(a.y+a.height-700)<1);
  assert.equal(await d.evaluate(e=>getComputedStyle(e).animationName),'none');
  await p.keyboard.press('Escape');await d.waitFor({state:'hidden'});await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-es-drawer-lock'));
  assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
 }
 }finally{await p.close();}
});
test('drawer backdrop dismissal is opt-in and mobile drawer fits viewport',async()=>{
 const p=await f.browser.newPage({viewport:{width:800,height:700},reducedMotion:'reduce'});
 try{await p.goto(f.url.replace('index.html','sidebar.html'));await p.getByRole('button',{name:'Gauche',exact:true}).click();await p.mouse.click(700,300);await p.locator('#drawer-left').waitFor({state:'hidden'});
 await p.getByRole('button',{name:'Droite',exact:true}).click();await p.mouse.click(20,300);assert.equal(await p.locator('#drawer-right').evaluate(e=>e.open),true);
 await p.setViewportSize({width:320,height:650});const b=await p.locator('#drawer-right').boundingBox();assert.ok(b.x>=0&&b.x+b.width<=321);
 await p.locator('#drawer-right').getByRole('button',{name:'Fermer'}).click();await p.locator('#drawer-right').waitFor({state:'hidden'});
 }finally{await p.close();}
});
