import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage();p.setDefaultTimeout(2500);await p.setContent('<!doctype html>'+markup);await p.addScriptTag({content:js});return p;
}
const themes='<div id="outerTarget" data-es-theme="dark"></div><div id="innerTarget" data-es-theme="ender"></div><div id="outerTheme" data-es-theme-switcher data-es-theme-target="outerTarget"><button id="outerDark" type="button" data-es-theme-control="dark" aria-pressed="mixed">Dark</button><button id="outerLight" type="button" data-es-theme-control="light">Light</button><div id="innerTheme" data-es-theme-switcher data-es-theme-target="innerTarget"><button id="innerLight" type="button" data-es-theme-control="light">Light</button><button id="innerEnder" type="button" data-es-theme-control="ender">Ender</button></div><fieldset id="themeFieldset" disabled><button id="disabledTheme" type="button" data-es-theme-control="auto">Auto</button></fieldset></div>';
test('nested themes keep both targets and pressed states independent',async()=>{
 const p=await page(themes);
 try{
  await p.locator('#innerLight').click();assert.equal(await p.locator('#outerTarget').getAttribute('data-es-theme'),'dark');assert.equal(await p.locator('#innerTarget').getAttribute('data-es-theme'),'light');
  await p.locator('#outerLight').click();assert.equal(await p.locator('#innerTarget').getAttribute('data-es-theme'),'light');
  await p.locator('#outerDark').click();assert.equal(await p.locator('#innerLight').getAttribute('aria-pressed'),'true');assert.equal(await p.locator('#innerEnder').getAttribute('aria-pressed'),'false');
 }finally{await p.close();}
});
test('theme disposal restores authored pressed attributes and stale disposers leave the replacement active',async()=>{
 const p=await page(themes);
 try{
  const result=await p.evaluate(()=>{const root=document.querySelector('#outerTheme'),target=document.querySelector('#outerTarget'),button=document.querySelector('#outerDark'),light=document.querySelector('#outerLight');const off=EnderStyle.theme.init(root,target);off();const restored=[button.getAttribute('aria-pressed'),light.getAttribute('aria-pressed'),target.dataset.esTheme];const fresh=EnderStyle.theme.init(root,target);off();return {restored,same:EnderStyle.theme.init(root,target)===fresh,pressed:button.getAttribute('aria-pressed')};});
  assert.deepEqual(result,{restored:['mixed',null,'dark'],same:true,pressed:'true'});
  await p.locator('#outerLight').click();assert.equal(await p.locator('#outerTarget').getAttribute('data-es-theme'),'light');
 }finally{await p.close();}
});
test('theme controls do not toggle from inherited disabled state or aria-disabled synthetic clicks',async()=>{
 const p=await page(themes);
 try{
  await p.locator('#disabledTheme').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(await p.locator('#outerTarget').getAttribute('data-es-theme'),'dark');
  await p.locator('#outerLight').evaluate(e=>{e.setAttribute('aria-disabled','true');e.click();});assert.equal(await p.locator('#outerTarget').getAttribute('data-es-theme'),'dark');
  await p.locator('#themeFieldset').evaluate(e=>e.disabled=false);await p.locator('#disabledTheme').click();assert.equal(await p.locator('#outerTarget').getAttribute('data-es-theme'),'auto');
 }finally{await p.close();}
});
const dialog='<nav id="nav"><div id="editable" contenteditable tabindex="0">Edit</div><button id="opener" type="button" data-es-dialog-open="dlg" data-es-dialog-shortcut="Alt+S" hidden aria-controls="author-target" aria-haspopup="menu" aria-keyshortcuts="Alt+X">Open</button></nav><dialog id="dlg"><button id="inside" autofocus type="button">Inside</button></dialog>';
test('dialog opener restores authored state exactly and old disposer cannot affect replacement',async()=>{
 const p=await page(dialog);
 try{
  const result=await p.evaluate(()=>{const b=document.querySelector('#opener'),off=EnderStyle.dialog.init(b);off();const restored=[b.hidden,b.getAttribute('aria-controls'),b.getAttribute('aria-haspopup'),b.getAttribute('aria-keyshortcuts')];const fresh=EnderStyle.dialog.init(b);off();return {restored,same:EnderStyle.dialog.init(b)===fresh,hidden:b.hidden};});
  assert.deepEqual(result,{restored:[true,'author-target','menu','Alt+X'],same:true,hidden:false});
  await p.locator('#opener').click();assert.ok(await p.locator('#dlg').evaluate(e=>e.open));await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.querySelector('#dlg').open);assert.equal(await p.evaluate(()=>document.activeElement.id),'opener');
 }finally{await p.close();}
});
test('dialog opener and shortcut ignore native inherited disabled and editable controls',async()=>{
 const p=await page('<fieldset id="field" disabled>'+dialog+'</fieldset>');
 try{
  await p.locator('#opener').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));
  assert.equal(await p.locator('#dlg').evaluate(e=>e.open),false);
  const consumed=await p.locator('#nav').evaluate(e=>!e.dispatchEvent(new KeyboardEvent('keydown',{key:'s',altKey:true,code:'KeyS',bubbles:true,cancelable:true})));
  assert.equal(consumed,false);assert.equal(await p.locator('#dlg').evaluate(e=>e.open),false);
  await p.locator('#field').evaluate(e=>e.disabled=false);
  await p.locator('#editable').focus();await p.keyboard.press('Alt+s');assert.equal(await p.locator('#dlg').evaluate(e=>e.open),false);
  await p.locator('#opener').focus();await p.keyboard.press('Alt+s');assert.ok(await p.locator('#dlg').evaluate(e=>e.open));
 }finally{await p.close();}
});
test('destroying a dialog opener during native autofocus leaves no stale close listener',async()=>{
 const p=await page(dialog);
 try{
  const result=await p.evaluate(()=>{const b=document.querySelector('#opener'),d=document.querySelector('#dlg'),inside=document.querySelector('#inside'),off=EnderStyle.dialog.init(b);const listeners=new Set(),add=d.addEventListener.bind(d),remove=d.removeEventListener.bind(d);d.addEventListener=(type,fn,...args)=>{if(type==='close')listeners.add(fn);return add(type,fn,...args);};d.removeEventListener=(type,fn,...args)=>{if(type==='close')listeners.delete(fn);return remove(type,fn,...args);};inside.addEventListener('focus',()=>off(),{once:true});b.click();return {listeners:listeners.size,open:d.open};});
  assert.deepEqual(result,{listeners:0,open:true});
  await p.locator('#dlg').evaluate(d=>d.close());await p.evaluate(()=>EnderStyle.dialog.init(document.querySelector('#opener')));
  await p.locator('#opener').click();assert.ok(await p.locator('#dlg').evaluate(e=>e.open));
 }finally{await p.close();}
});
const palette=(disabled=false)=>'<div id="command" data-es-command data-es-command-shortcut><div id="fallback" data-es-command-fallback><div id="body" data-es-command-body><div data-es-command-search><input id="query" autofocus type="search" data-es-command-query></div><button type="button" data-es-command-item>Action</button></div></div>'+(disabled?'<fieldset id="commandField" disabled>':'')+'<button id="commandOpen" type="button" data-es-command-open hidden>Open commands</button>'+(disabled?'</fieldset>':'')+'<dialog id="commandDialog" data-es-command-dialog><button id="close" type="button" data-es-command-close>Close</button></dialog></div><button id="outside">Outside</button>';
test('disabled command palette open button cannot open by synthetic click or consume shortcut',async()=>{
 const p=await page(palette(true));
 try{
  await p.locator('#commandOpen').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));assert.equal(await p.locator('#commandDialog').evaluate(e=>e.open),false);
  const consumed=await p.locator('#command').evaluate(e=>!e.dispatchEvent(new KeyboardEvent('keydown',{key:'k',altKey:true,bubbles:true,cancelable:true})));assert.equal(consumed,false);
  await p.locator('#commandField').evaluate(e=>e.disabled=false);
  await p.locator('#commandOpen').focus();await p.keyboard.press('Alt+k');assert.ok(await p.locator('#commandDialog').evaluate(e=>e.open));await p.keyboard.press('Escape');assert.equal(await p.locator('#commandDialog').evaluate(e=>e.open),false);
 }finally{await p.close();}
});
test('disposing a command palette from native autofocus preserves external focus and author fallback',async()=>{
 const p=await page(palette());
 try{
  await p.evaluate(()=>{const root=document.querySelector('#command'),off=EnderStyle.commandpalette.init(root);document.querySelector('#query').addEventListener('focus',()=>{off();document.querySelector('#outside').focus();},{once:true});});
  await p.locator('#commandOpen').click();assert.equal(await p.locator('#commandDialog').evaluate(e=>e.open),false);assert.equal(await p.locator('#body').evaluate(e=>e.parentElement.id),'fallback');assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
  await p.evaluate(()=>EnderStyle.commandpalette.init(document.querySelector('#command')));
  await p.locator('#commandOpen').click();assert.ok(await p.locator('#commandDialog').evaluate(e=>e.open));assert.equal(await p.evaluate(()=>document.activeElement.id),'query');
 }finally{await p.close();}
});
test('a relocated theme control restores its authored state and is adopted by the destination without stale updates',async()=>{
 const p=await page(themes);
 try{
  await p.evaluate(()=>document.querySelector('#innerTheme').append(document.querySelector('#outerDark')));
  await p.waitForFunction(()=>document.querySelector('#outerDark').getAttribute('aria-pressed')==='false');
  await p.locator('#outerDark').click();assert.equal(await p.locator('#outerTarget').getAttribute('data-es-theme'),'dark');assert.equal(await p.locator('#innerTarget').getAttribute('data-es-theme'),'dark');
  await p.evaluate(()=>EnderStyle.theme.init(document.querySelector('#outerTheme'),document.querySelector('#outerTarget'))());
  assert.equal(await p.locator('#outerDark').getAttribute('aria-pressed'),'true');
  await p.evaluate(()=>EnderStyle.theme.init(document.querySelector('#innerTheme'),document.querySelector('#innerTarget'))());
  assert.equal(await p.locator('#outerDark').getAttribute('aria-pressed'),'mixed');
 }finally{await p.close();}
});
test('a command palette refresh cannot change a nested palette group',async()=>{
 const make=(id,nested='')=>'<div id="'+id+'" data-es-command><div data-es-command-fallback><div data-es-command-body><div data-es-command-search><input type="search" data-es-command-query></div><div id="'+id+'Group" data-es-command-group><button type="button" data-es-command-item>Action</button></div>'+nested+'</div></div><button type="button" data-es-command-open hidden>Open</button><dialog data-es-command-dialog><button type="button" data-es-command-close>Close</button></dialog></div>';
 const p=await page(make('outerPalette',make('innerPalette')));
 try{
  const result=await p.evaluate(()=>{const nested=document.querySelector('#innerPaletteGroup');nested.hidden=true;EnderStyle.commandpalette.init(document.querySelector('#outerPalette')).refresh();return nested.hidden;});
  assert.equal(result,true);
 }finally{await p.close();}
});


test('exported custom theme identifiers can be switched without altering built-in themes',async()=>{
 const p=await page('<div id="target" data-es-theme="custom-ocean"></div><div data-es-theme-switcher data-es-theme-target="target"><button id="ocean" data-es-theme-control="custom-ocean">Ocean</button><button id="light" data-es-theme-control="light">Light</button></div>');
 try{
  const target=p.locator('#target');assert.equal(await target.getAttribute('data-es-theme'),'custom-ocean');assert.equal(await p.locator('#ocean').getAttribute('aria-pressed'),'true');
  await p.locator('#light').click();assert.equal(await target.getAttribute('data-es-theme'),'light');await p.locator('#ocean').click();assert.equal(await target.getAttribute('data-es-theme'),'custom-ocean');
  assert.equal(await target.evaluate(e=>EnderStyle.theme.set(e,'custom-<script>')),false);assert.equal(await target.getAttribute('data-es-theme'),'custom-ocean');
 }finally{await p.close();}
});
