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
