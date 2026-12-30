/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.stepper)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected stepper.');
    if(initialized.has(root))return initialized.get(root);
    const pages=Array.from(root.querySelectorAll(':scope > [data-es-step]'));
    const marks=Array.from(root.querySelectorAll(':scope > .es-stepper__steps > li'));
    if(!pages.length||marks.length!==pages.length)return()=>{};
    const next=root.querySelector(':scope > .es-stepper__actions [data-es-step-next]');
    const prev=root.querySelector(':scope > .es-stepper__actions [data-es-step-prev]');
    const complete=root.querySelector(':scope > .es-stepper__actions [data-es-step-complete]');
    if(!next||!prev)return()=>{};
    let current=0,active=true,invalidTimer=null;
    const resetTimers=new Set(),original=new Map();
    function remember(el,attrs){if(el&&!original.has(el))original.set(el,attrs.map(n=>[n,el.getAttribute(n)]));}
    remember(root,['data-es-stepper-ready']);
    pages.forEach(page=>remember(page,['hidden']));
    marks.forEach(mark=>remember(mark,['aria-current','data-es-step-completed']));
    [next,prev,complete].forEach(action=>remember(action,['hidden']));
    const generatedTabindex=new Set();
    const valid=()=>Array.from(pages[current].querySelectorAll('input,select,textarea')).every(el=>active&&(!el.willValidate||el.reportValidity()));
    function render(focus){
      if(!active)return;
      pages.forEach((page,i)=>{page.hidden=i!==current;});
      marks.forEach((mark,i)=>{
        if(i===current)mark.setAttribute('aria-current','step');else mark.removeAttribute('aria-current');
        mark.toggleAttribute('data-es-step-completed',i<current);
      });
      prev.hidden=current===0;next.hidden=current===pages.length-1;if(complete)complete.hidden=current!==pages.length-1;
      if(focus){
        const heading=pages[current].querySelector('h2,h3,h4,legend')??pages[current];
        if(!heading.hasAttribute('tabindex')){generatedTabindex.add(heading);heading.tabIndex=-1;}
        heading.focus();
      }
      // Focusing a heading can synchronously invoke application teardown.
      if(active)root.dispatchEvent(new CustomEvent('es:stepchange',{detail:{index:current},bubbles:true}));
    }
    function forward(){
      if(!active||next.matches(':disabled')||current>=pages.length-1)return;
      const from=current;
      if(valid()&&active&&current===from){current++;render(true);}
    }
    function backward(){if(active&&!prev.matches(':disabled')&&current>0){current--;render(true);}}
    const form=root.closest('form');
    function invalid(e){
      if(!active||invalidTimer!==null)return;
      const index=pages.findIndex(page=>page.contains(e.target));
      if(index<0)return;
      // Native validation dispatches one invalid event per failing field in a
      // single attempt. Keep the first erroneous step visible for native focus.
      invalidTimer=setTimeout(()=>{invalidTimer=null;},0);
      if(index!==current){current=index;render(false);}
    }
    function reset(event){
      // A later listener may cancel reset; wait until dispatch has finished.
      const id=setTimeout(()=>{resetTimers.delete(id);if(active&&!event.defaultPrevented){current=0;render(false);}},0);
      resetTimers.add(id);
    }
    const dispose=()=>{
      if(!active)return;active=false;
      if(invalidTimer!==null)clearTimeout(invalidTimer);
      resetTimers.forEach(id=>clearTimeout(id));resetTimers.clear();
      next.removeEventListener('click',forward);prev.removeEventListener('click',backward);
      form?.removeEventListener('invalid',invalid,true);form?.removeEventListener('reset',reset);
      original.forEach((attrs,el)=>attrs.forEach(([n,v])=>v===null?el.removeAttribute(n):el.setAttribute(n,v)));
      generatedTabindex.forEach(heading=>heading.removeAttribute('tabindex'));
      initialized.delete(root);
    };
    next.addEventListener('click',forward);prev.addEventListener('click',backward);
    form?.addEventListener('invalid',invalid,true);form?.addEventListener('reset',reset);
    // Register the instance before the initial stepchange can call init again.
    initialized.set(root,dispose);root.setAttribute('data-es-stepper-ready','');render(false);
    return dispose;
  }
  ns.stepper=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-stepper]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.stepper;
export default api;
export const init = api.init;
