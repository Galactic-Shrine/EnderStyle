import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('native select retains keyboard selection, rounded picker when supported',async()=>{
  const page=await f.browser.newPage({viewport:{width:1200,height:900}});
  try{
    await page.goto(f.url.replace('index.html','components.html'));
    const select=page.getByLabel('Langue');
    const custom=await select.evaluate(el=>CSS.supports('appearance','base-select')&&CSS.supports('selector(::picker(select))'));
    if(custom){
      await select.click();
      assert.equal(await select.evaluate(el=>el.matches(':open')),true);
      const style=await select.evaluate(el=>{const s=getComputedStyle(el,'::picker(select)');return {radius:parseFloat(s.borderTopLeftRadius),appearance:s.appearance};});
      assert.ok(style.radius>0);assert.equal(style.appearance,'base-select');
      await page.keyboard.press('Escape');
      assert.equal(await select.evaluate(el=>el.matches(':open')),false);
    }
    await select.focus();
    if(custom){await page.keyboard.press('Space');assert.equal(await select.evaluate(el=>el.matches(':open')),true);await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');}
    else{await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');}
    assert.equal(await select.inputValue(),'English');
  }finally{await page.close();}
});
test('picker prefers below when it fits, flips above for a short viewport',async(t)=>{
  const page=await f.browser.newPage();
  try{
    await page.setViewportSize({width:1440,height:1000});await page.goto(f.url.replace('index.html','components.html'));
    const select=page.getByLabel('Langue');
    if(!await select.evaluate(()=>CSS.supports('appearance','base-select')&&CSS.supports('selector(::picker(select))')&&CSS.supports('position-try-order','normal'))){t.skip('Native customizable picker or anchor positioning not supported; native select fallback tested separately.');return;}
    await select.evaluate(el=>el.scrollIntoView({block:'start'}));await select.click();
    assert.ok(await select.evaluate(el=>el.options[0].getBoundingClientRect().top>=el.getBoundingClientRect().bottom),'picker should be below');
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:1440,height:650});await page.goto(f.url.replace('index.html','components.html'));
    await select.evaluate(el=>el.scrollIntoView({block:'end'}));await select.click();
    assert.ok(await select.evaluate(el=>el.options[1].getBoundingClientRect().bottom<=el.getBoundingClientRect().top),'picker should flip above when needed');
  }finally{await page.close();}
});
