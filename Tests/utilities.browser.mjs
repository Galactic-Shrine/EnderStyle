import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('responsive display, direction, spacing and text utilities work',async()=>{
 const page=await f.browser.newPage();
 try{
  await page.setViewportSize({width:375,height:900});await page.goto(f.url.replace('index.html','utilities.html'));
  const box=page.locator('#utility-spacing');
  assert.equal(await box.evaluate(e=>getComputedStyle(e).paddingTop),'8px');
  assert.equal(await box.evaluate(e=>getComputedStyle(e).gap),'8px');
  assert.equal(await box.evaluate(e=>getComputedStyle(e).flexDirection),'column');
  assert.equal(await page.getByText('Affiché sur mobile.').isVisible(),true);
  assert.equal(await page.getByText('Affiché sur tablette et ordinateur.').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1280,height:900});
  assert.equal(await box.evaluate(e=>getComputedStyle(e).paddingTop),'16px');
  assert.equal(await box.evaluate(e=>getComputedStyle(e).gap),'16px');
  assert.equal(await box.evaluate(e=>getComputedStyle(e).flexDirection),'row');
  assert.equal(await page.getByText('Affiché sur mobile.').isVisible(),false);
  assert.equal(await page.getByText('Affiché sur tablette et ordinateur.').isVisible(),true);
 }finally{await page.close();}
});
test('skip link is revealed on focus and screen-reader label is retained',async()=>{
 const page=await f.browser.newPage({viewport:{width:375,height:900}});
 try{
  await page.goto(f.url.replace('index.html','utilities.html'));
  const skip=page.getByRole('link',{name:'Aller au contenu'});
  assert.equal(await skip.evaluate(e=>getComputedStyle(e).clipPath),'inset(50%)');
  await page.keyboard.press('Tab');assert.equal(await skip.evaluate(e=>document.activeElement===e),true);
  assert.equal(await skip.evaluate(e=>getComputedStyle(e).clipPath),'none');
  await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content');
  assert.equal(await page.getByRole('button',{name:'Valider la démonstration'}).count(),1);
 }finally{await page.close();}
});