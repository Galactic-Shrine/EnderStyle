import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
const script=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const markup=`<!doctype html><button id="outside">Outside</button><button id="show" data-es-toast-show="toast" hidden>Show</button><div id="toast" class="es-toast" data-es-toast data-es-toast-duration="5000" data-es-toast-live="live" hidden style="position:absolute;left:100px;top:80px;width:200px;height:80px"><span data-es-toast-message>Message</span><button data-es-toast-close>Close</button></div><div id="live" role="status">Authored</div>`;
const ready=async f=>{const p=await f.browser.newPage();await p.setContent(markup);await p.addScriptTag({content:script});return p;};
test('disposed toast cannot publish a queued announcement over a newer status',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const toast=document.querySelector('#toast'),live=document.querySelector('#live');
  const stop=EnderStyle.toast.init(toast);EnderStyle.toast.show(toast,document.querySelector('#show'));stop();live.textContent='Newer status';
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  return {text:live.textContent,hidden:toast.hidden,openerHidden:document.querySelector('#show').hidden};
 });assert.deepEqual(result,{text:'Newer status',hidden:true,openerHidden:true});}finally{await f.close();}
});
test('reopening a toast discards stale hover/focus state and resumes the auto-close timer',async()=>{
 const f=await fixture();try{const p=await ready(f);await p.clock.install();await p.mouse.move(0,0);
 await p.evaluate(()=>{const t=document.querySelector('#toast');EnderStyle.toast.show(t,document.querySelector('#show'));t.dispatchEvent(new PointerEvent('pointerenter'));EnderStyle.toast.close(t);EnderStyle.toast.show(t,document.querySelector('#show'));});
 assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),false);
 await p.clock.fastForward(5100);assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),true);
 }finally{await f.close();}
});
test('a replaced toast generation cannot announce after its new instance has been disposed',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const t=document.querySelector('#toast'),live=document.querySelector('#live'),show=document.querySelector('#show');
  const old=EnderStyle.toast.init(t);EnderStyle.toast.show(t,show);old();
  const next=EnderStyle.toast.init(t);EnderStyle.toast.show(t,show);old();next();live.textContent='Intentional status';
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {text:live.textContent,visible:!t.hidden,triggerHidden:show.hidden};
 });assert.deepEqual(result,{text:'Intentional status',visible:false,triggerHidden:true});}finally{await f.close();}
});
