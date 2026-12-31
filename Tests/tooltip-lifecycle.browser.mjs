import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
async function page(authored=false){
 const p=await f.browser.newPage({viewport:{width:950,height:600}});
 const root=authored?' data-es-tooltip-ready="authored" data-es-tooltip-open="authored-open"':'';
 const bubble=authored?' data-es-overlay-positioned="author-position" data-es-overlay-placement="left" style="--es-overlay-x:12px !important;--es-overlay-y:17px" popover="manual"':'';
 await p.setContent('<!doctype html><style>'+css+'</style><button id="outside">Outside</button><div id="tipRoot" class="es-tooltip" data-es-tooltip'+root+'><button id="target" aria-describedby="other" data-es-tooltip-target>Trigger</button><span id="tip" class="es-tooltip__bubble" role="tooltip"'+bubble+'>Help</span></div><span id="other">Description</span>');
 await p.addScriptTag({content:js});return p;
}
test('tooltip disposal restores authored ready, open, native popover, position attributes and inline priorities',async()=>{
 const p=await page(true);try{
  await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible'});
  const result=await p.evaluate(()=>{
   EnderStyle.overlay.initTooltip(tipRoot)();
   return {ready:tipRoot.getAttribute('data-es-tooltip-ready'),open:tipRoot.getAttribute('data-es-tooltip-open'),popover:tip.getAttribute('popover'),positioned:tip.getAttribute('data-es-overlay-positioned'),placement:tip.getAttribute('data-es-overlay-placement'),x:tip.style.getPropertyValue('--es-overlay-x'),xp:tip.style.getPropertyPriority('--es-overlay-x'),y:tip.style.getPropertyValue('--es-overlay-y'),description:target.getAttribute('aria-describedby'),native:tip.matches(':popover-open')};
  });
  assert.deepEqual(result,{ready:'authored',open:'authored-open',popover:'manual',positioned:'author-position',placement:'left',x:'12px',xp:'important',y:'17px',description:'other',native:false});
 }finally{await p.close();}
});
test('disposing or replacing a tooltip during beforetoggle cancels the obsolete native opening',async()=>{
 for(const replace of [false,true])for(const stopImmediate of [false,true]){
  const p=await page();try{
   const r=await p.evaluate(async({replace,stopImmediate})=>{
    const stop=EnderStyle.overlay.initTooltip(tipRoot);
    tip.addEventListener('beforetoggle',e=>{if(e.newState!=='open')return;stop();if(replace)EnderStyle.overlay.initTooltip(tipRoot);if(stopImmediate)e.stopImmediatePropagation();},{once:true});
    target.focus();await Promise.resolve();await Promise.resolve();
    return {native:tip.matches(':popover-open'),open:tipRoot.hasAttribute('data-es-tooltip-open'),ready:tipRoot.hasAttribute('data-es-tooltip-ready'),popover:tip.getAttribute('popover'),description:target.getAttribute('aria-describedby')};
   },{replace,stopImmediate});
   assert.deepEqual(r,{native:false,open:false,ready:replace,popover:replace?'manual':null,description:replace?'other tip':'other'},JSON.stringify({replace,stopImmediate,r}));
   if(replace){await p.locator('#outside').focus();await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible'});await p.keyboard.press('Escape');await p.locator('#tip').waitFor({state:'hidden'});assert.ok(await p.locator('#target').evaluate(e=>e===document.activeElement));}
  }finally{await p.close();}
 }
});
test('disposing during a native close and reinitializing preserves the replacement and original baseline',async()=>{
 const p=await page();try{
  await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible'});
  await p.evaluate(()=>{const stop=EnderStyle.overlay.initTooltip(tipRoot);tip.addEventListener('beforetoggle',e=>{if(e.newState==='closed'){stop();EnderStyle.overlay.initTooltip(tipRoot);}},{once:true});});
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!tip.matches(':popover-open'));
  assert.ok(await p.locator('#tipRoot').evaluate(e=>e.hasAttribute('data-es-tooltip-ready')&&!e.hasAttribute('data-es-tooltip-open')));
  await p.locator('#outside').focus();await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible'});
  await p.evaluate(()=>EnderStyle.overlay.initTooltip(tipRoot)());
  assert.equal(await p.locator('#tip').getAttribute('popover'),null);assert.equal(await p.locator('#target').getAttribute('aria-describedby'),'other');
 }finally{await p.close();}
});
test('an author-canceled beforetoggle does not claim an open tooltip or steal focus',async()=>{
 const p=await page();try{
  await p.evaluate(()=>tip.addEventListener('beforetoggle',e=>{if(e.newState==='open')e.preventDefault();},{once:true}));
  await p.locator('#target').focus();
  assert.ok(await p.locator('#target').evaluate(e=>e===document.activeElement));assert.equal(await p.locator('#tip').evaluate(e=>e.matches(':popover-open')),false);
  assert.equal(await p.locator('#tipRoot').getAttribute('data-es-tooltip-open'),null);
  await p.locator('#outside').focus();await p.locator('#target').focus();await p.locator('#tip').waitFor({state:'visible'});
 }finally{await p.close();}
});

test('replacement can request its own opening while the old beforetoggle is still on the stack',async()=>{
 const p=await page();try{
  await p.evaluate(()=>{const stop=EnderStyle.overlay.initTooltip(tipRoot);
   tip.addEventListener('beforetoggle',e=>{if(e.newState==='open'){stop();EnderStyle.overlay.initTooltip(tipRoot);target.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));}},{once:true});
   target.focus();
  });
  await p.waitForFunction(()=>tip.matches(':popover-open')&&tipRoot.hasAttribute('data-es-tooltip-open')&&tip.hasAttribute('data-es-overlay-positioned'),null,{timeout:3000});
  assert.equal(await p.locator('#tip').getAttribute('popover'),'manual');
  assert.equal(await p.locator('#target').getAttribute('aria-describedby'),'other tip');
  await p.keyboard.press('Escape');await p.locator('#tip').waitFor({state:'hidden',timeout:3000});
  assert.ok(await p.locator('#target').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
