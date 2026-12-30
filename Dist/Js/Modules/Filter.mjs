/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.filter)return;
  const roots=new WeakMap();
  const fold=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected filter root.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-filter]')===root);
    const input=own('input[data-es-filter-query]')[0];
    if(!input)return()=>{};
    const controls=own('[data-es-filter-controls]'),empty=own('[data-es-filter-empty]'),counts=own('[data-es-filter-count]'),resets=own('button[type=button][data-es-filter-reset]');
    const states=new Map([...controls,...empty,...resets].map(e=>[e,e.hidden]));
    const countText=counts.map(e=>e.textContent),form=input.form;
    const items=new Map();
    let active=true;
    const belongs=element=>root.contains(element)&&element.closest('[data-es-filter]')===root;
    const unavailable=()=>input.matches(':disabled')||input.readOnly||!belongs(input);
    function refresh(){
      if(!active)return;
      const current=own('[data-es-filter-item]');
      for(const [item,old] of items)if(!current.includes(item)){
        item.toggleAttribute('data-es-filter-excluded',old);items.delete(item);
      }
      const tokens=fold(input.value).split(/\s+/).filter(Boolean);
      let count=0;
      for(const item of current){
        if(!items.has(item))items.set(item,item.hasAttribute('data-es-filter-excluded'));
        const value=fold(item.dataset.esFilterText??item.textContent);
        const match=!item.hidden&&!items.get(item)&&tokens.every(token=>value.includes(token));
        item.toggleAttribute('data-es-filter-excluded',!match);
        if(match)count++;
      }
      counts.forEach(e=>{if(e.textContent!==String(count))e.textContent=String(count);});
      empty.forEach(e=>e.hidden=count!==0);
      resets.forEach(e=>{if(belongs(e))e.hidden=!input.value||unavailable()||e.matches(':disabled');});
    }
    function clear(event){
      const button=event.currentTarget;
      if(!active||!belongs(button)||button.matches(':disabled')||unavailable()||!input.value)return;
      const previousFocus=document.activeElement;
      input.value='';
      input.dispatchEvent(new Event('input',{bubbles:true}));
      if(!active||unavailable())return;
      // Preserve focus explicitly transferred by application callbacks.
      const current=document.activeElement;
      if(current===previousFocus||!current||current===document.body||current===document.documentElement)input.focus();
    }
    const reset=()=>setTimeout(refresh,0);
    controls.forEach(e=>e.hidden=false);
    input.addEventListener('input',refresh);
    form?.addEventListener('reset',reset);
    resets.forEach(e=>e.addEventListener('click',clear));
    const observer=new MutationObserver(refresh);
    observer.observe(input,{attributes:true,attributeFilter:['disabled','readonly','value']});
    const fieldsets=new Set();
    for(const control of [input,...resets]){
      if(control!==input)observer.observe(control,{attributes:true,attributeFilter:['disabled']});
      for(let ancestor=control.parentElement;ancestor;ancestor=ancestor.parentElement){
        if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
      }
    }
    for(const fieldset of fieldsets)observer.observe(fieldset,{attributes:true,attributeFilter:['disabled']});
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();
      input.removeEventListener('input',refresh);
      form?.removeEventListener('reset',reset);
      resets.forEach(e=>e.removeEventListener('click',clear));
      for(const [e,old] of items)e.toggleAttribute('data-es-filter-excluded',old);
      for(const [e,hidden] of states)e.hidden=hidden;
      counts.forEach((e,i)=>e.textContent=countText[i]);roots.delete(root);
    };
    dispose.refresh=refresh;
    roots.set(root,dispose);return dispose;
  }
  ns.filter=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-filter]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.filter;
export default api;
export const init = api.init;
