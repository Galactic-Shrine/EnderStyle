import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
import {readFile} from 'node:fs/promises';
const script=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const markup=`<!doctype html><button id="outside">Outside</button>
<button id="dialog-open" data-es-dialog-open="modal">Dialog</button><button id="dialog-other" data-es-dialog-open="modal">Other dialog</button>
<dialog id="modal"><button autofocus>Close</button></dialog>
<button id="drawer-open" data-es-drawer-open="drawer">Drawer</button><button id="drawer-other" data-es-drawer-open="drawer">Other drawer</button>
<dialog id="drawer" class="es-drawer"><button autofocus>Close</button></dialog>
<div id="gallery" data-es-lightbox><a id="image-open" href="https://example.invalid/first.svg" data-es-lightbox-link><img alt="First"></a><a id="image-other" href="https://example.invalid/second.svg" data-es-lightbox-link><img alt="Second"></a><dialog id="image-modal" data-es-lightbox-dialog><button autofocus>Close</button><img data-es-lightbox-image alt=""><p data-es-lightbox-caption></p><span data-es-lightbox-status></span><button data-es-lightbox-prev>Previous</button><button data-es-lightbox-next>Next</button></dialog></div>`;
const ready=async(f)=>{
 const p=await f.browser.newPage();
 await p.route('https://example.invalid/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'}));
 await p.setContent(markup);await p.addScriptTag({content:script});
 return p;
};
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
for(const [kind,opener,dialog,further] of [['dialog','#dialog-open','#modal','#dialog-other'],['drawer','#drawer-open','#drawer','#drawer-other'],['lightbox','#image-open','#image-modal','#image-other']]){
 test(kind+' preserves intentional focus outside a closed modal and survives immediate reopening',async()=>{
 const f=await fixture();try{const p=await ready(f);
 await p.locator(opener).click();
 assert.ok(await p.locator(dialog).evaluate(d=>d.open));
 await p.evaluate(({dialog})=>{document.querySelector(dialog).close();document.querySelector('#outside').focus();},{dialog});
 await frame(p);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
 await p.locator(opener).click();
 await p.evaluate(({dialog,further})=>{document.querySelector(dialog).close();const button=document.querySelector(further);button.focus();button.click();},{dialog,further});
 await frame(p);
 assert.ok(await p.locator(dialog).evaluate(d=>d.open),'stale close must not reset reopened dialog');
 if(kind==='drawer'){
  assert.equal(await p.locator(further).getAttribute('aria-expanded'),'true');
  assert.ok(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')));
 }
 if(kind==='lightbox')assert.equal(await p.locator('[data-es-lightbox-status]').textContent(),'2 / 2');
 await p.locator(dialog).evaluate(d=>d.close());await frame(p);
 assert.equal(await p.evaluate(()=>document.activeElement.id),further.slice(1));
 if(kind==='drawer')assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),false);
 }finally{await f.close();}
 });
}
test('removing an active drawer releases the page scroll lock and expanded states',async()=>{
 const f=await fixture();try{const p=await ready(f);await p.locator('#drawer-open').click();
 assert.ok(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')));
 await p.locator('#drawer').evaluate(d=>d.remove());await frame(p);
 assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),false);
 assert.equal(await p.locator('#drawer-open').getAttribute('aria-expanded'),'false');
 assert.equal(await p.locator('#drawer-other').getAttribute('aria-expanded'),'false');
 }finally{await f.close();}
});


test('drawer teardown restores authored opener attributes and stale disposers cannot erase a replacement',async()=>{
 const f=await fixture();try{const p=await ready(f);
 const state=await p.evaluate(()=>{const b=document.getElementById('drawer-open');EnderStyle.drawer.init(b)();b.hidden=false;b.setAttribute('aria-controls','authored');b.setAttribute('aria-haspopup','menu');b.setAttribute('aria-expanded','mixed');const old=EnderStyle.drawer.init(b);old();const restored=[b.hidden,b.getAttribute('aria-controls'),b.getAttribute('aria-haspopup'),b.getAttribute('aria-expanded')];const fresh=EnderStyle.drawer.init(b);old();return {restored,same:EnderStyle.drawer.init(b)===fresh,visible:!b.hidden,controls:b.getAttribute('aria-controls')};});
 assert.deepEqual(state,{restored:[false,'authored','menu','mixed'],same:true,visible:true,controls:'drawer'});await p.locator('#drawer-open').click();assert.ok(await p.locator('#drawer').evaluate(d=>d.open));
 }finally{await f.close();}
});
test('drawer disposal during the native autofocus never leaves a scroll lock behind',async()=>{
 const f=await fixture();try{const p=await ready(f);
 await p.evaluate(()=>{const b=document.getElementById('drawer-open'),other=document.getElementById('drawer-other'),d=document.getElementById('drawer');EnderStyle.drawer.init(other)();const stop=EnderStyle.drawer.init(b);d.querySelector('[autofocus]').addEventListener('focus',()=>stop(),{once:true});b.click();});await frame(p);
 assert.equal(await p.locator('#drawer').evaluate(d=>d.open),false);assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),false);
 }finally{await f.close();}
});
test('drawer rejects synthetic opening from inherited disabled, aria-disabled and inert triggers',async()=>{
 const f=await fixture();try{const p=await ready(f);
 for(const state of ['fieldset','aria','inert']){
  const open=await p.evaluate(state=>{const b=document.getElementById('drawer-open'),d=document.getElementById('drawer');const field=document.createElement(state==='fieldset'?'fieldset':'div');b.before(field);field.append(b);if(state==='fieldset')field.disabled=true;if(state==='inert')field.inert=true;if(state==='aria')b.setAttribute('aria-disabled','true');b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));const opened=d.open;if(opened)d.close();field.before(b);field.remove();b.removeAttribute('aria-disabled');return opened;},state);assert.equal(open,false,state);
 }await p.locator('#drawer-open').click();assert.ok(await p.locator('#drawer').evaluate(d=>d.open));
 }finally{await f.close();}
});


test('drawer replacement created during native autofocus keeps its own lock and controls',async()=>{
 const f=await fixture();try{const p=await ready(f);
 const result=await p.evaluate(()=>{const b=document.getElementById('drawer-open'),other=document.getElementById('drawer-other'),d=document.getElementById('drawer');EnderStyle.drawer.init(other)();const stop=EnderStyle.drawer.init(b);let fresh;d.querySelector('[autofocus]').addEventListener('focus',()=>{stop();fresh=EnderStyle.drawer.init(b);b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));},{once:true});b.click();stop();return {same:EnderStyle.drawer.init(b)===fresh,open:d.open,expanded:b.getAttribute('aria-expanded'),locked:document.documentElement.hasAttribute('data-es-drawer-lock')};});
 assert.deepEqual(result,{same:true,open:true,expanded:'true',locked:true});await p.locator('#drawer').evaluate(d=>d.close());await frame(p);assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),false);
 }finally{await f.close();}
});
