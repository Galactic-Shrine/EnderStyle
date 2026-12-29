import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('dropdown opens by keyboard, closes outside and Escape returns focus',async()=>{
 const p=await f.browser.newPage({viewport:{width:800,height:650}});
 try{
  await p.goto(f.url.replace('index.html','dropdown.html'));
  const trigger=p.locator('#start summary'); await trigger.focus();await p.keyboard.press('Space');await p.locator('#start .es-dropdown__panel').waitFor({state:'visible'});
  await p.getByRole('link',{name:'Offres'}).focus();await p.keyboard.press('Escape');
  assert.equal(await p.locator('#start').evaluate(e=>e.open),false);assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
  await trigger.click();await p.locator('#end summary').click();await p.locator('#end .es-dropdown__panel').waitFor({state:'visible'});
  assert.equal(await p.locator('#start').evaluate(e=>e.open),false);
  await p.locator('#presence').selectOption({label:'Absent'});assert.equal(await p.locator('#end').evaluate(e=>e.open),true);
  await p.locator('#outside').click();assert.equal(await p.locator('#end').evaluate(e=>e.open),false);
 }finally{await p.close();}
});
test('dropdown panels stay inside viewport and flip above when needed',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:500}});
 try{
  await p.goto(f.url.replace('index.html','dropdown.html'));
  await p.locator('#end summary').click();await p.waitForFunction(()=>document.querySelector('#end').style.getPropertyValue('--es-dropdown-max'));
  const b=await p.locator('#end .es-dropdown__panel').boundingBox();
  assert.ok(b.x>=7 && b.x+b.width<=313);
  await p.locator('#end summary').click();
  await p.locator('#bottom summary').evaluate(e=>{e.closest('.demo-bottom').style.marginBlockStart='0';e.closest('.demo-bottom').style.position='fixed';e.closest('.demo-bottom').style.bottom='0';e.closest('.demo-bottom').style.left='1rem';});
  await p.locator('#bottom summary').click();await p.waitForFunction(()=>document.querySelector('#bottom').dataset.esDropdownPlacement==='above');
  const menu=await p.locator('#bottom .es-dropdown__panel').boundingBox(),t=await p.locator('#bottom summary').boundingBox();
  assert.ok(menu.y+menu.height<=t.y+1);assert.ok(menu.y>=0);
 }finally{await p.close();}
});
test('native details dropdown remains usable without JavaScript',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:700}});
 try{await p.goto(f.url.replace('index.html','dropdown.html'));await p.locator('#start summary').click();assert.equal(await p.getByRole('link',{name:'Offres'}).isVisible(),true);assert.equal(await p.locator('#start .es-dropdown__panel').evaluate(e=>getComputedStyle(e).position),'static');}finally{await p.close();}
});
