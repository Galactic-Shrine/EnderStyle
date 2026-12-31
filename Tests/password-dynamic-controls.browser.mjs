import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(){
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 await p.setContent('<!doctype html><meta charset="utf-8"><form id="formA"><div id="root" data-es-password><input type="password" id="pwd" value="SyntheticExample123"><fieldset id="buttons"><button id="toggle" type="button" data-es-password-toggle data-es-password-show-label="Show" data-es-password-hide-label="Hide" hidden>Toggle</button></fieldset><div data-es-password-strength hidden><meter id="meter" min="0" max="4"></meter></div></div></form><form id="formB"><fieldset id="disabledGroup" disabled></fieldset></form>');
 await p.addScriptTag({content:js});return p;
}
test('inert and aria-disabled visibility controls cannot reveal a password through synthetic clicks',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{toggle.inert=true;toggle.click();});
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  await p.evaluate(()=>{toggle.inert=false;toggle.setAttribute('aria-disabled','true');toggle.click();});
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  await p.evaluate(()=>{toggle.removeAttribute('aria-disabled');toggle.click();});
  assert.equal(await p.locator('#pwd').getAttribute('type'),'text');
  await p.evaluate(()=>toggle.setAttribute('aria-disabled','true'));
  await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
 }finally{await p.close();}
});
test('moving an enhanced password into a disabled fieldset masks it and follows its current ancestors',async()=>{
 const p=await page();
 try{
  await p.locator('#toggle').click();await p.evaluate(()=>disabledGroup.append(root));
  await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  assert.equal(await p.locator('#toggle').isDisabled(),true);
  await p.evaluate(()=>disabledGroup.disabled=false);
  await p.waitForFunction(()=>!toggle.matches(':disabled'));
  await p.locator('#toggle').click();assert.equal(await p.locator('#pwd').getAttribute('type'),'text');
  await p.evaluate(()=>disabledGroup.disabled=true);
  await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
 }finally{await p.close();}
});
test('reset follows the current form association, not the original form',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>formB.append(root));await p.locator('#pwd').fill('x');await p.locator('#toggle').click();
  await p.evaluate(()=>formA.reset());await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'text');
  await p.evaluate(()=>formB.reset());await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  assert.equal(await p.locator('#meter').evaluate(e=>e.value),4);
 }finally{await p.close();}
});
test('disabling a separate toggle fieldset remasks the visible field without disabling the input',async()=>{
 const p=await page();
 try{
  await p.locator('#toggle').click();
  await p.evaluate(()=>buttons.disabled=true);await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  assert.equal(await p.locator('#pwd').isEnabled(),true);
  await p.evaluate(()=>buttons.disabled=false);
  await p.locator('#toggle').click();assert.equal(await p.locator('#pwd').getAttribute('type'),'text');
 }finally{await p.close();}
});

test('removing a revealed password widget remasks it and permits a fresh initialization',async()=>{
 const p=await page();
 try{
  await p.locator('#toggle').click();
  await p.evaluate(()=>{window.detached=root;root.remove();});
  await p.waitForTimeout(70);
  assert.deepEqual(await p.evaluate(()=>[detached.querySelector('input').type,detached.querySelector('button').hidden]),['password',true]);
  await p.evaluate(()=>{formA.append(detached);EnderStyle.password.init(detached);});
  await p.locator('#toggle').click();assert.equal(await p.locator('#pwd').getAttribute('type'),'text');
 }finally{await p.close();}
});

test('external form association and authored toggle disable are respected after initialization',async()=>{
 const p=await page();
 try{
  await p.locator('#toggle').click();await p.evaluate(()=>{pwd.setAttribute('form','formB');toggle.disabled=true;});
  await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  assert.equal(await p.locator('#toggle').isDisabled(),true);
  await p.evaluate(()=>toggle.disabled=false);
  await p.locator('#pwd').fill('x');await p.locator('#toggle').click();
  await p.evaluate(()=>formA.reset());await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'text');
  await p.evaluate(()=>formB.reset());await p.waitForTimeout(70);
  assert.equal(await p.locator('#pwd').getAttribute('type'),'password');
  assert.equal(await p.locator('#meter').evaluate(e=>e.value),4);
 }finally{await p.close();}
});
