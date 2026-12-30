/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.scrollregion)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected scroll region.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-scroll-region]')===root);
  const viewport=own('[data-es-scroll-viewport]'),track=own('[data-es-scroll-track]'),controls=own('[data-es-scroll-controls]'),prev=own('button[type=button][data-es-scroll-prev]'),next=own('button[type=button][data-es-scroll-next]'),progress=own('[data-es-scroll-progress]');
  if(!viewport||!track||!viewport.contains(track))return()=>{};
  const attrs=new Map([[root,['data-es-scroll-ready','data-es-scroll-start','data-es-scroll-end']],[controls,['hidden']],[prev,['aria-disabled','aria-controls']],[next,['aria-disabled','aria-controls']],[progress,['hidden']]].filter(([e])=>e).map(([e,keys])=>[e,keys.map(k=>[k,e.getAttribute(k)])]));
  const oldProgress=progress?.textContent;
  let active=true,frame=0;
  const vertical=root.dataset.esScrollAxis==='block',rtl=()=>!vertical&&getComputedStyle(viewport).direction==='rtl';
  const geometry=()=>{const max=Math.max(0,vertical?viewport.scrollHeight-viewport.clientHeight:viewport.scrollWidth-viewport.clientWidth);const raw=vertical?viewport.scrollTop:rtl()?-viewport.scrollLeft:viewport.scrollLeft;return {max,pos:Math.max(0,Math.min(max,raw))};};
  function update(){
   frame=0;if(!active)return;
   const {max,pos}=geometry(),start=pos<=1,end=max-pos<=1;
   root.toggleAttribute('data-es-scroll-start',start);root.toggleAttribute('data-es-scroll-end',end);
   for(const [button,disabled] of [[prev,start],[next,end]])if(button){button.setAttribute('aria-disabled',String(disabled||button.matches(':disabled')));}
   if(progress){progress.textContent=String(max?Math.round(pos/max*100):100);progress.hidden=false;}
  }
  function schedule(){if(!frame&&active)frame=requestAnimationFrame(update);}
  function move(dir,button){
   if(!active||!button||button.closest('[data-es-scroll-region]')!==root||button.matches(':disabled'))return;
   // The reflected ARIA state can lag a native disabled change by one frame.
   // Determine whether movement is possible from current native geometry.
   const {max,pos}=geometry();if(dir<0?pos<=1:max-pos<=1)return;
   const size=vertical?viewport.clientHeight:viewport.clientWidth;
   const amount=Math.max(1,size*.8)*dir;
   const smooth=root.hasAttribute('data-es-scroll-smooth')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   viewport.scrollBy(vertical?{top:amount,behavior:smooth?'smooth':'instant'}:{left:rtl()?-amount:amount,behavior:smooth?'smooth':'instant'});schedule();
  }
  const goPrev=()=>move(-1,prev),goNext=()=>move(1,next);
  viewport.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);prev?.addEventListener('click',goPrev);next?.addEventListener('click',goNext);
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;observer?.observe(viewport);observer?.observe(track);
  const mutation=typeof MutationObserver==='function'?new MutationObserver(schedule):null;mutation?.observe(track,{childList:true,subtree:true,characterData:true});
  const stateObserver=typeof MutationObserver==='function'?new MutationObserver(schedule):null;
  const fieldsets=new Set();
  for(const button of [prev,next].filter(Boolean)){
   stateObserver?.observe(button,{attributes:true,attributeFilter:['disabled']});
   for(let ancestor=button.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
  }
  fieldsets.forEach(e=>stateObserver?.observe(e,{attributes:true,attributeFilter:['disabled']}));
  if(controls)controls.hidden=false;
  if(viewport.id){prev?.setAttribute('aria-controls',viewport.id);next?.setAttribute('aria-controls',viewport.id);}
  root.setAttribute('data-es-scroll-ready','');update();
  const dispose=()=>{
   if(!active)return;active=false;if(frame)cancelAnimationFrame(frame);observer?.disconnect();mutation?.disconnect();stateObserver?.disconnect();
   viewport.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);prev?.removeEventListener('click',goPrev);next?.removeEventListener('click',goNext);
   attrs.forEach((values,e)=>values.forEach(([k,v])=>v===null?e.removeAttribute(k):e.setAttribute(k,v)));
   if(progress)progress.textContent=oldProgress;roots.delete(root);
  };
  dispose.refresh=update;roots.set(root,dispose);return dispose;
 }
 ns.scrollregion=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-scroll-region]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.scrollregion;
export default api;
export const init = api.init;
