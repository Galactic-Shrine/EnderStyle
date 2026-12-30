/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.quantity)return;
  const initialized=new WeakMap();
  const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected quantity field.');
    if(initialized.has(root))return initialized.get(root);
    const input=root.querySelector(':scope > input[type="number"]');
    const buttons=[...root.querySelectorAll(':scope > button[data-es-quantity-step]')].filter(b=>b.type==='button'&&['up','down'].includes(b.dataset.esQuantityStep));
    if(!(input instanceof HTMLInputElement)||!buttons.length)return()=>{};
    const previous=buttons.map(b=>({button:b,hidden:b.hidden,disabled:b.disabled,aria:b.getAttribute('aria-disabled'),controls:b.getAttribute('aria-controls')}));
    const originalReady=root.getAttribute('data-es-quantity-ready');
    const form=input.form;let active=true;
    const available=()=>input.type==='number'&&input.step.toLowerCase()!=='any';
    function next(direction){
      // A detached native input uses exactly the same constraints and step base.
      // No custom floating-point rounding or duplicate form validation.
      if(input.readOnly||input.matches(':disabled')||!available())return null;
      const probe=input.cloneNode(false);probe.value=input.value;
      try{direction==='up'?probe.stepUp():probe.stepDown();}catch{return null;}
      return probe.value!==input.value?probe.value:null;
    }
    function update(){
      if(!active)return;
      const enhanced=available();root.toggleAttribute('data-es-quantity-ready',enhanced);
      for(const state of previous){
        const b=state.button;b.hidden=enhanced?false:state.hidden;
        b.disabled=state.disabled||input.matches(':disabled');
        const blocked=b.disabled||next(b.dataset.esQuantityStep)===null;
        if(enhanced)b.setAttribute('aria-disabled',String(blocked));else restore(b,'aria-disabled',state.aria);
        if(enhanced&&input.id)b.setAttribute('aria-controls',input.id);else restore(b,'aria-controls',state.controls);
      }
    }
    function click(event){
      const b=event.currentTarget;if(!active||b.parentElement!==root||input.parentElement!==root||b.matches(':disabled'))return;
      const value=next(b.dataset.esQuantityStep);if(value===null){update();return;}
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      if(!active||input.parentElement!==root)return;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      update();
    }
    const reset=()=>setTimeout(update,0);
    buttons.forEach(b=>b.addEventListener('click',click));
    input.addEventListener('input',update);input.addEventListener('change',update);
    form?.addEventListener('reset',reset);
    const observer=new MutationObserver(update);
    observer.observe(input,{attributes:true,attributeFilter:['min','max','step','disabled','readonly','value','type']});
    for(let ancestor=input.parentElement;ancestor;ancestor=ancestor.parentElement){
      if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    }
    update();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();
      input.removeEventListener('input',update);input.removeEventListener('change',update);
      form?.removeEventListener('reset',reset);
      for(const state of previous){
        const b=state.button;b.removeEventListener('click',click);b.hidden=state.hidden;b.disabled=state.disabled;
        restore(b,'aria-disabled',state.aria);restore(b,'aria-controls',state.controls);
      }
      restore(root,'data-es-quantity-ready',originalReady);initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.quantity=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-quantity]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.quantity;
export default api;
export const init = api.init;
