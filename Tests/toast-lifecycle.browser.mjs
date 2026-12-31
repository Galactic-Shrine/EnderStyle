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


test('dynamic toast triggers become available and transfer without stale aria ownership',async()=>{
 const f=await fixture();try{const p=await ready(f);
  await p.evaluate(()=>{const t=document.createElement('div');t.id='second-toast';t.dataset.esToast='';t.hidden=true;document.body.append(t);EnderStyle.toast.init(t);const b=document.createElement('button');b.id='dynamic';b.hidden=true;b.setAttribute('aria-controls','authored');b.dataset.esToastShow='toast';b.textContent='Dynamic';document.body.append(b);});
  const b=p.locator('#dynamic');await b.waitFor({state:'visible',timeout:2000});assert.equal(await b.getAttribute('aria-controls'),'toast');
  await p.evaluate(()=>{document.getElementById('dynamic').dataset.esToastShow='second-toast';});await p.waitForFunction(()=>document.getElementById('dynamic').getAttribute('aria-controls')==='second-toast');
  await p.evaluate(()=>EnderStyle.toast.init(document.getElementById('toast'))());assert.ok(await b.isVisible());assert.equal(await b.getAttribute('aria-controls'),'second-toast');
  await b.click();assert.equal(await p.locator('#second-toast').evaluate(e=>e.hidden),false);
  await b.evaluate(e=>e.removeAttribute('data-es-toast-show'));await p.waitForFunction(()=>document.getElementById('dynamic').hidden);assert.equal(await b.getAttribute('aria-controls'),'authored');
 }finally{await f.close();}
});
test('timed toast pauses while the document is hidden and resumes remaining time',async()=>{
 const f=await fixture();try{const p=await ready(f);await p.clock.install();await p.mouse.move(0,0);
  await p.evaluate(()=>{let hidden=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});window.setHidden=value=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'));};EnderStyle.toast.show(document.getElementById('toast'),document.getElementById('show'));});
  await p.clock.fastForward(2000);await p.evaluate(()=>setHidden(true));await p.clock.fastForward(10000);assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),false);
  await p.evaluate(()=>setHidden(false));await p.clock.fastForward(2500);assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),false);await p.clock.fastForward(600);assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),true);
 }finally{await f.close();}
});
test('synthetic clicks on inaccessible toast triggers and dismissal controls do not act',async()=>{
 const f=await fixture();try{const p=await ready(f);
  for(const mode of ['fieldset','aria','inert']){await p.evaluate(mode=>{const b=document.getElementById('show'),w=document.createElement(mode==='fieldset'?'fieldset':'div');b.before(w);w.append(b);if(mode==='fieldset')w.disabled=true;if(mode==='inert')w.inert=true;if(mode==='aria')b.setAttribute('aria-disabled','true');b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));w.before(b);w.remove();b.removeAttribute('aria-disabled');},mode);assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),true,mode);}
  await p.locator('#show').click();assert.ok(await p.locator('#toast').isVisible());const close=p.locator('[data-es-toast-close]');await close.evaluate(e=>{e.setAttribute('aria-disabled','true');e.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));});assert.ok(await p.locator('#toast').isVisible());await close.evaluate(e=>e.removeAttribute('aria-disabled'));await close.click();assert.equal(await p.locator('#toast').evaluate(e=>e.hidden),true);
 }finally{await f.close();}
});


test('removing an initialized toast releases triggers and cancels pending announcements',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const t=document.getElementById('toast'),b=document.getElementById('show'),live=document.getElementById('live');EnderStyle.toast.show(t,b);t.remove();live.textContent='Other status';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {text:live.textContent,hidden:b.hidden,controls:b.getAttribute('aria-controls')};
 });assert.deepEqual(result,{text:'Other status',hidden:true,controls:null});}finally{await f.close();}
});
