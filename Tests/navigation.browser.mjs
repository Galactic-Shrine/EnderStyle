import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
const url=()=>f.url.replace('index.html','navigation.html');

test('mobile navigation toggles native links, Escape and responsive resize',async()=>{
  const page=await f.browser.newPage({viewport:{width:375,height:900}});
  try{
    await page.goto(url());const toggle=page.getByRole('button',{name:'Menu',exact:true}),nav=page.getByRole('navigation',{name:'Navigation principale'});
    const link=nav.getByRole('link',{name:'Formulaires'});
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await link.isVisible(),false);
    await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert.equal(await link.isVisible(),true);
    await link.focus();await page.keyboard.press('Escape');assert.equal(await link.isVisible(),false);assert.equal(await toggle.evaluate(el=>document.activeElement===el),true);
    await page.setViewportSize({width:1200,height:900});await link.waitFor({state:'visible'});assert.equal(await toggle.isVisible(),false);
    await page.setViewportSize({width:375,height:900});await toggle.waitFor({state:'visible'});assert.equal(await link.isVisible(),false);
  }finally{await page.close();}
});
test('navigation and details remain useful without JavaScript',async()=>{
  const page=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:900}});
  try{
    await page.goto(url());assert.equal(await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('link',{name:'Formulaires'}).isVisible(),true);
    assert.equal(await page.getByRole('button',{name:'Menu',exact:true}).isVisible(),false);
    await page.locator('.es-disclosure summary').nth(1).click();assert.equal(await page.locator('.es-disclosure').nth(1).getAttribute('open'),'');
    assert.equal(await page.locator('.es-disclosure').nth(0).getAttribute('open'),null);
  }finally{await page.close();}
});
test('table scrolls inside its region on mobile without overflowing document',async()=>{
  const page=await f.browser.newPage({viewport:{width:320,height:900}});
  try{
    await page.goto(url());const region=page.getByRole('region',{name:'Tableau des composants, défilement horizontal'});
    assert.ok(await region.evaluate(el=>el.scrollWidth>el.clientWidth));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await region.focus();assert.ok(await region.evaluate(el=>getComputedStyle(el).outlineStyle!=='none'));
    assert.equal(await page.getByRole('columnheader',{name:'Statut'}).count(),1);
  }finally{await page.close();}
});
test('native modal closes by Escape and form action, restoring focus',async()=>{
  const page=await f.browser.newPage({viewport:{width:375,height:900}});
  try{
    await page.goto(url());const opener=page.getByRole('button',{name:'Ouvrir le dialogue'});
    await opener.click();const modal=page.getByRole('dialog',{name:'Dialogue de démonstration'});
    assert.equal(await modal.isVisible(),true);assert.ok(await modal.evaluate(el=>el.matches(':modal')));
    await page.keyboard.press('Escape');assert.equal(await modal.isVisible(),false);
    await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-es-dialog-open'));
    await opener.click();await modal.getByRole('button',{name:'Confirmer'}).click();assert.equal(await modal.isVisible(),false);
    assert.equal(await page.locator('#demo-dialog').evaluate(el=>el.returnValue),'ok');
    await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-es-dialog-open'));
  }finally{await page.close();}
});