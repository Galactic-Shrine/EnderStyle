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
    let current=0;const actionHidden=[next.hidden,prev.hidden,complete?.hidden];
    const original=pages.map(el=>el.hidden);
    const valid=()=>Array.from(pages[current].querySelectorAll('input,select,textarea')).every(el=>!el.willValidate||el.reportValidity());
    function render(focus){
      pages.forEach((page,i)=>{page.hidden=i!==current;});
      marks.forEach((mark,i)=>{
        if(i===current)mark.setAttribute('aria-current','step');else mark.removeAttribute('aria-current');
        mark.toggleAttribute('data-es-step-completed',i<current);
      });
      prev.hidden=current===0;next.hidden=current===pages.length-1;if(complete)complete.hidden=current!==pages.length-1;
      if(focus){const heading=pages[current].querySelector('h2,h3,h4,legend')??pages[current];if(!heading.hasAttribute('tabindex'))heading.tabIndex=-1;heading.focus();}
      root.dispatchEvent(new CustomEvent('es:stepchange',{detail:{index:current},bubbles:true}));
    }
    function forward(){if(current<pages.length-1&&valid()){current++;render(true);}}
    function backward(){if(current>0){current--;render(true);}}
    const form=root.closest('form');
    const invalid=e=>{const index=pages.findIndex(page=>page.contains(e.target));if(index>=0&&index!==current){current=index;render(false);}};
    const reset=()=>{current=0;render(false);};
    next.addEventListener('click',forward);prev.addEventListener('click',backward);
    form?.addEventListener('invalid',invalid,true);form?.addEventListener('reset',reset);
    root.setAttribute('data-es-stepper-ready','');render(false);
    const dispose=()=>{next.removeEventListener('click',forward);prev.removeEventListener('click',backward);form?.removeEventListener('invalid',invalid,true);form?.removeEventListener('reset',reset);pages.forEach((page,i)=>{page.hidden=original[i];});marks.forEach(m=>{m.removeAttribute('aria-current');m.removeAttribute('data-es-step-completed');});next.hidden=actionHidden[0];prev.hidden=actionHidden[1];if(complete)complete.hidden=actionHidden[2];root.removeAttribute('data-es-stepper-ready');initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.stepper=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-stepper]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.stepper;
export default api;
export const init = api.init;
