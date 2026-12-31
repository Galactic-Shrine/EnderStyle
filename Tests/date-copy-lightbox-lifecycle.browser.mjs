import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup,setup){
 const p=await f.browser.newPage();p.setDefaultTimeout(2500);await p.setContent('<!doctype html>'+markup);
 if(setup)await p.evaluate(setup);
 await p.addScriptTag({content:js});return p;
}
const dates=(start,end,max,min)=>'<div id="dates" data-es-date-range><input id="start" type="date" data-es-date-start value="'+start+'" max="'+max+'"><input id="end" type="date" data-es-date-end value="'+end+'" min="'+min+'"></div>';
test('date range compares native dates across year length rather than lexicographic text',async()=>{
 const p=await page(dates('10000-01-01','9999-12-31','10000-12-31','9999-01-01'));
 try{
  assert.equal(await p.locator('#start').getAttribute('max'),'9999-12-31');
  assert.equal(await p.locator('#end').getAttribute('min'),'10000-01-01');
  assert.deepEqual(await p.evaluate(()=>[document.querySelector('#start').validity.rangeOverflow,document.querySelector('#end').validity.rangeUnderflow]),[true,true]);
  await p.locator('#end').evaluate(e=>{e.value='10000-01-02';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await p.locator('#start').getAttribute('max'),'10000-01-02');
  assert.equal(await p.locator('#start').inputValue(),'10000-01-01');
 }finally{await p.close();}
});
test('date range ignores invalid authored bounds during validation and restores them exactly on teardown',async()=>{
 const p=await page(dates('2026-01-01','2026-02-01','0000-01-01','invalid'));
 try{
  assert.equal(await p.locator('#start').getAttribute('max'),'2026-02-01');
  assert.equal(await p.locator('#end').getAttribute('min'),'2026-01-01');
  await p.locator('#end').evaluate(e=>{e.value='2025-12-31';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await p.locator('#start').getAttribute('max'),'2025-12-31');assert.ok(await p.locator('#start').evaluate(e=>e.validity.rangeOverflow));
  await p.evaluate(()=>EnderStyle.daterange.init(document.querySelector('#dates'))());
  assert.equal(await p.locator('#start').getAttribute('max'),'0000-01-01');assert.equal(await p.locator('#end').getAttribute('min'),'invalid');
 }finally{await p.close();}
});
const copy=(disabled=false)=>'<div id="copy" data-es-copy data-es-copy-fallback="Fallback" data-es-copy-error="Error"><input id="source" data-es-copy-source value="Synthetic test">'+(disabled?'<fieldset id="field" disabled>':'')+'<button id="copyButton" type="button" data-es-copy-button hidden>Copy</button>'+(disabled?'</fieldset>':'')+'<span id="status" data-es-copy-status>Original</span></div><button id="outside">Outside</button>';
// Exercise only test data and a stubbed clipboard. Never use the real system clipboard.
const rejectClipboard=()=>{window.calls=0;Object.defineProperty(window,'isSecureContext',{value:true,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{calls++;throw new Error('test denied');}},configurable:true});};
test('clipboard fallback does not select or refocus the source after disposal during focus',async()=>{
 const p=await page(copy(),rejectClipboard);
 try{
  await p.evaluate(()=>{const root=document.querySelector('#copy'),source=document.querySelector('#source'),off=EnderStyle.clipboard.init(root);source.setSelectionRange(0,0);source.addEventListener('focus',()=>{off();document.querySelector('#outside').focus();},{once:true});});
  await p.locator('#copyButton').click();await p.waitForTimeout(80);
  assert.deepEqual(await p.locator('#source').evaluate(e=>[e.selectionStart,e.selectionEnd]),[0,0]);assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
  assert.equal(await p.locator('#status').textContent(),'Original');
 }finally{await p.close();}
});
test('clipboard ignores a native inherited disabled button and normal fallback still selects after reenable',async()=>{
 const p=await page(copy(true),rejectClipboard);
 try{
  await p.locator('#copyButton').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})));await p.waitForTimeout(80);
  assert.equal(await p.evaluate(()=>calls),0);assert.equal(await p.locator('#status').textContent(),'Original');
  await p.locator('#field').evaluate(e=>e.disabled=false);await p.locator('#copyButton').click();
  await p.waitForFunction(()=>document.querySelector('#status').textContent==='Fallback');
  assert.equal(await p.evaluate(()=>calls),1);assert.deepEqual(await p.locator('#source').evaluate(e=>[e.selectionStart,e.selectionEnd]),[0,14]);
 }finally{await p.close();}
});
test('clipboard does not reclaim focus when asynchronous rejection follows an intentional external focus transfer',async()=>{
 const p=await page(copy(),()=>{Object.defineProperty(window,'isSecureContext',{value:true,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>new Promise((resolve,reject)=>{window.rejectCopy=reject;})},configurable:true});});
 try{
  await p.locator('#source').evaluate(e=>e.setSelectionRange(0,0));
  await p.locator('#copyButton').click();await p.waitForFunction(()=>typeof rejectCopy==='function');
  await p.locator('#outside').focus();await p.evaluate(()=>rejectCopy(new Error('test denied')));await p.waitForTimeout(30);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');assert.deepEqual(await p.locator('#source').evaluate(e=>[e.selectionStart,e.selectionEnd]),[0,0]);
 }finally{await p.close();}
});
test('relocated clipboard source is not copied by its former control',async()=>{
 const p=await page(copy()+'<div id="other"></div>',rejectClipboard);
 try{
  await p.evaluate(()=>document.querySelector('#other').append(document.querySelector('#source')));
  await p.locator('#copyButton').click();await p.waitForTimeout(50);
  assert.equal(await p.evaluate(()=>calls),0);assert.equal(await p.locator('#status').textContent(),'Error');
 }finally{await p.close();}
});
const gallery=(captions=false)=>{
 const urls=['fr','us','es'].map(x=>new URL('../Dist/Images/Flags/4x3/'+x+'.svg',f.url).href);
 const links=urls.map((url,i)=>'<a id="link'+i+'" data-es-lightbox-link href="'+url+'" '+(captions?'data-es-lightbox-caption="Explicit '+i+'"':'')+'><img src="'+url+'" alt="Image '+i+'" width="25"></a>').join('');
 return '<div id="gallery" data-es-lightbox>'+links+'<dialog id="dialog" data-es-lightbox-dialog><img data-es-lightbox-image alt=""><span id="caption" data-es-lightbox-caption></span><span id="status" data-es-lightbox-status></span><button id="prev" type="button" data-es-lightbox-prev>Prev</button><button id="next" type="button" data-es-lightbox-next>Next</button></dialog></div><button id="outside">Outside</button>';
};
const noNavigation=()=>document.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('a'))e.preventDefault();});
test('lightbox reads explicit captions on links while finding the caption inside its dialog',async()=>{
 const p=await page(gallery(true));
 try{
  await p.evaluate(noNavigation);
  await p.locator('#link0').click();assert.ok(await p.locator('#dialog').evaluate(e=>e.open));assert.equal(await p.locator('#caption').textContent(),'Explicit 0');
  await p.locator('#next').click();assert.equal(await p.locator('#caption').textContent(),'Explicit 1');
  assert.equal(await p.locator('#status').textContent(),'2 / 3');
 }finally{await p.close();}
});
test('obsolete lightbox refresh cannot reapply aria attributes after disposal',async()=>{
 const p=await page(gallery());
 try{
  const result=await p.evaluate(()=>{const root=document.querySelector('#gallery'),link=document.querySelector('#link0'),off=EnderStyle.lightbox.init(root);off();off.refresh();return [link.getAttribute('aria-haspopup'),link.getAttribute('aria-controls'),root.hasAttribute('data-es-lightbox-ready')];});
  assert.deepEqual(result,[null,null,false]);
  await p.evaluate(()=>EnderStyle.lightbox.init(document.querySelector('#gallery')));
  assert.equal(await p.locator('#link0').getAttribute('aria-haspopup'),'dialog');
 }finally{await p.close();}
});
test('an attempted open while the lightbox is already open cannot replace its index behind the visible image',async()=>{
 const p=await page(gallery());
 try{
  await p.evaluate(noNavigation);
  await p.locator('#link0').click();assert.equal(await p.locator('#caption').textContent(),'Image 0');
  await p.locator('#link1').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{button:0,bubbles:true,cancelable:true})));
  assert.equal(await p.locator('#caption').textContent(),'Image 0');
  await p.locator('#next').click();assert.equal(await p.locator('#caption').textContent(),'Image 1');
 }finally{await p.close();}
});


test('transferred lightbox links retain the new owner and restore authored aria when no longer eligible',async()=>{
 const p=await page(gallery().replace('id="link0"','id="link0" aria-haspopup="menu" aria-controls="authored-menu"')+'<div id="other-gallery" data-es-lightbox><dialog id="other-dialog" data-es-lightbox-dialog><img data-es-lightbox-image alt=""><span data-es-lightbox-caption></span></dialog></div><div id="authored-menu"></div>');
 try{
  const link=p.locator('#link0');assert.equal(await link.getAttribute('aria-controls'),'dialog');
  await p.evaluate(()=>{const first=EnderStyle.lightbox.init(document.getElementById('gallery')),other=document.getElementById('other-gallery'),next=EnderStyle.lightbox.init(other);other.prepend(document.getElementById('link0'));next.refresh();first();});
  assert.equal(await link.getAttribute('aria-controls'),'other-dialog');assert.equal(await link.getAttribute('aria-haspopup'),'dialog');
  await link.evaluate(e=>e.target='_blank');await p.waitForFunction(()=>document.getElementById('link0').getAttribute('aria-controls')==='authored-menu');assert.equal(await link.getAttribute('aria-haspopup'),'menu');
  await link.evaluate(e=>e.removeAttribute('target'));await p.waitForFunction(()=>document.getElementById('link0').getAttribute('aria-controls')==='other-dialog');
  await link.evaluate(e=>e.removeAttribute('data-es-lightbox-link'));await p.waitForFunction(()=>document.getElementById('link0').getAttribute('aria-controls')==='authored-menu');assert.equal(await link.getAttribute('aria-haspopup'),'menu');
 }finally{await p.close();}
});
test('open lightbox follows local gallery changes without navigating to removed items',async()=>{
 const p=await page(gallery().replace('<img data-es-lightbox-image','<form method="dialog"><button id="close" autofocus>Close</button></form><img data-es-lightbox-image'));try{
  await p.evaluate(noNavigation);await p.locator('#link0').click();assert.equal(await p.locator('#caption').textContent(),'Image 0');
  await p.locator('#link0').evaluate(e=>e.remove());await p.waitForFunction(()=>document.getElementById('caption').textContent==='Image 1');assert.equal(await p.locator('#status').textContent(),'1 / 2');
  await p.locator('#next').click();assert.equal(await p.locator('#caption').textContent(),'Image 2');
  await p.locator('#link2').evaluate(e=>e.remove());await p.waitForFunction(()=>document.getElementById('caption').textContent==='Image 1');assert.equal(await p.locator('#status').textContent(),'1 / 1');assert.equal(await p.evaluate(()=>document.activeElement.id),'close');
  await p.locator('#link1').evaluate(e=>e.remove());await p.waitForFunction(()=>!document.getElementById('dialog').open);
 }finally{await p.close();}
});


test('new and reordered lightbox links update the active index by element identity',async()=>{
 const p=await page(gallery());try{
  await p.evaluate(noNavigation);await p.locator('#link1').click();assert.equal(await p.locator('#caption').textContent(),'Image 1');
  await p.evaluate(()=>{const root=document.getElementById('gallery'),selected=document.getElementById('link1'),added=document.getElementById('link2').cloneNode(true);added.id='new-link';added.dataset.esLightboxCaption='New';root.prepend(added);root.prepend(selected);});
  await p.waitForFunction(()=>document.getElementById('status').textContent==='1 / 4');assert.equal(await p.locator('#caption').textContent(),'Image 1');assert.equal(await p.locator('#new-link').getAttribute('aria-controls'),'dialog');
  await p.locator('#next').click();assert.equal(await p.locator('#caption').textContent(),'New');
  await p.locator('#new-link').evaluate(e=>e.dataset.esLightboxCaption='Updated');await p.waitForFunction(()=>document.getElementById('caption').textContent==='Updated');
 }finally{await p.close();}
});
