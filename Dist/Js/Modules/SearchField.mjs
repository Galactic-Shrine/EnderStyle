/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.searchfield)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected search field.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-search-field]')===root);
  const input=own('input[type=search][data-es-search-input]'),clear=own('button[type=button][data-es-search-clear]');
  if(!input||!clear)return()=>{};
  const oldReady=root.getAttribute('data-es-search-ready'),oldHidden=clear.hidden,oldDisabled=clear.getAttribute('aria-disabled'),oldControls=clear.getAttribute('aria-controls'),form=input.form;
  let active=true;
  function refresh(){
   if(!active)return;
   const unavailable=input.matches(':disabled')||input.readOnly||clear.matches(':disabled'),empty=input.value==='';
   clear.hidden=empty||unavailable;clear.setAttribute('aria-disabled',String(empty||unavailable));
  }
  function clearValue(){
   if(!active||clear.matches(':disabled')||input.matches(':disabled')||input.readOnly||input.value==='')return;
   input.value='';input.focus({preventScroll:true});
   if(!active)return;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   if(!active)return;
   input.dispatchEvent(new Event('change',{bubbles:true}));
   if(!active)return;
   refresh();
   root.dispatchEvent(new CustomEvent('enderstyle:search-clear',{bubbles:true,detail:{input}}));
  }
  const reset=()=>setTimeout(refresh,0);
  root.setAttribute('data-es-search-ready','');if(input.id)clear.setAttribute('aria-controls',input.id);
  input.addEventListener('input',refresh);input.addEventListener('change',refresh);input.addEventListener('search',refresh);clear.addEventListener('click',clearValue);form?.addEventListener('reset',reset);
  const observer=typeof MutationObserver==='function'?new MutationObserver(refresh):null;observer?.observe(input,{attributes:true,attributeFilter:['disabled','readonly','value']});observer?.observe(clear,{attributes:true,attributeFilter:['disabled']});
  // Native disabled state may come from any ancestor of either control.
  const fieldsets=new Set();
  for(const control of [input,clear]){
   for(let ancestor=control.parentElement;ancestor;ancestor=ancestor.parentElement){
    if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
   }
  }
  for(const fieldset of fieldsets)observer?.observe(fieldset,{attributes:true,attributeFilter:['disabled']});
  refresh();
  const dispose=()=>{if(!active)return;active=false;observer?.disconnect();input.removeEventListener('input',refresh);input.removeEventListener('change',refresh);input.removeEventListener('search',refresh);clear.removeEventListener('click',clearValue);form?.removeEventListener('reset',reset);
   oldReady===null?root.removeAttribute('data-es-search-ready'):root.setAttribute('data-es-search-ready',oldReady);oldDisabled===null?clear.removeAttribute('aria-disabled'):clear.setAttribute('aria-disabled',oldDisabled);oldControls===null?clear.removeAttribute('aria-controls'):clear.setAttribute('aria-controls',oldControls);clear.hidden=oldHidden;roots.delete(root);
  };dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.searchfield=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-search-field]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.searchfield;
export default api;
export const init = api.init;
