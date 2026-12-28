import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

test('dismissible alert restores focus and can be reopened',async()=>{
 const page=await f.browser.newPage();
 try{
  await page.goto(f.url.replace('index.html','interactions.html'));
  const close=page.getByRole('button',{name:'Fermer le message'}),show=page.getByRole('button',{name:'Afficher le message'});
  const alert=page.locator('#dismissible-alert');
  assert.equal(await alert.isVisible(),true);await close.click();
  assert.equal(await alert.isVisible(),false);assert.equal(await show.evaluate(el=>document.activeElement===el),true);
  await show.click();assert.equal(await alert.isVisible(),true);
  // A disabled restore target must never leave the keyboard focus orphaned.
  await show.evaluate(el=>el.disabled=true);await close.click();assert.equal(await alert.isVisible(),true);
 }finally{await page.close();}
});
test('existing live region is updated safely as text, without HTML execution',async()=>{
 const page=await f.browser.newPage();
 try{
  await page.goto(f.url.replace('index.html','interactions.html'));
  await page.getByRole('button',{name:'Simuler une notification'}).click();
  const region=page.locator('#demo-status');
  assert.match(await region.textContent(),/notification fictive/);
  const hostile='<img src=x onerror=alert(1)>';
  assert.equal(await region.evaluate((el,text)=>EnderStyle.status.announce(el,text),hostile),true);
  assert.equal(await region.textContent(),hostile);assert.equal(await region.locator('img').count(),0);
  assert.equal(await page.evaluate(()=>EnderStyle.status.announce(document.querySelector('main'),'unsupported')),false);
 }finally{await page.close();}
});
test('static messages remain available without JavaScript and non-working buttons stay hidden',async()=>{
 const page=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:900}});
 try{
  await page.goto(f.url.replace('index.html','interactions.html'));
  assert.equal(await page.locator('#dismissible-alert').isVisible(),true);
  assert.equal(await page.locator('[data-es-dismiss]').isVisible(),false);
  assert.equal(await page.locator('[data-es-show]').isVisible(),false);
  assert.equal(await page.locator('[data-es-announce]').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await page.close();}
});