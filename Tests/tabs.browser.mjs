import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const url=()=>f.url.replace('index.html','interactions.html');

test('tabs support click, arrow keys, Home, End, roving focus and responsive layout',async()=>{
 const page=await f.browser.newPage({viewport:{width:375,height:900}});
 try{
  await page.goto(url());const a=page.getByRole('tab',{name:'Aperçu'}),b=page.getByRole('tab',{name:'Composants'}),c=page.getByRole('tab',{name:'Détails'});
  assert.equal(await a.getAttribute('aria-selected'),'true');assert.equal(await b.getAttribute('tabindex'),'-1');
  await b.click();assert.equal(await b.getAttribute('aria-selected'),'true');assert.equal(await page.locator('#tab-apercu').isVisible(),false);
  assert.equal(await page.getByRole('tabpanel',{name:'Composants'}).isVisible(),true);assert.ok(await b.evaluate(el=>document.activeElement===el));
  await page.keyboard.press('ArrowRight');assert.equal(await c.getAttribute('aria-selected'),'true');
  await page.keyboard.press('ArrowRight');assert.equal(await a.getAttribute('aria-selected'),'true');
  await page.keyboard.press('End');assert.equal(await c.getAttribute('aria-selected'),'true');
  await page.keyboard.press('Home');assert.equal(await a.getAttribute('aria-selected'),'true');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(url()+'#tab-details');await page.waitForFunction(()=>document.querySelector('[aria-controls=tab-details]').getAttribute('aria-selected')==='true');assert.equal(await c.getAttribute('aria-selected'),'true');
 }finally{await page.close();}
});
test('tabs without JavaScript preserve all sections and normal anchor links',async()=>{
 const page=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:900}});
 try{
  await page.goto(url());assert.equal(await page.locator('[data-es-tabpanel]:visible').count(),3);
  assert.equal(await page.getByRole('tab').count(),0);
  await page.getByRole('link',{name:'Détails'}).click();assert.ok(page.url().endsWith('#tab-details'));
 }finally{await page.close();}
});
test('tabs init is idempotent and dispose restores fallback attributes',async()=>{
 const page=await f.browser.newPage();
 try{await page.goto(url());
  const state=await page.evaluate(()=>{
   const root=document.querySelector('[data-es-tabs]');
   const a=EnderStyle.tabs.init(root),b=EnderStyle.tabs.init(root);const same=a===b;
   a();const restored=[...root.querySelectorAll('[data-es-tabpanel]')].every(p=>!p.hidden&&!p.hasAttribute('role'));
   const fallbackLinks=[...root.querySelectorAll('[data-es-tab]')].every(t=>!t.hasAttribute('role'));
   EnderStyle.tabs.init(root);
   return {same,restored,fallbackLinks,reinitialized:root.hasAttribute('data-es-tabs-ready')};
  });
  assert.deepEqual(state,{same:true,restored:true,fallbackLinks:true,reinitialized:true});
 }finally{await page.close();}
});