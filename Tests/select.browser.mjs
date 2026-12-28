import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('native customizable select opens a rounded picker and retains keyboard selection',async()=>{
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