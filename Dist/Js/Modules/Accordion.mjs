/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.accordion)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected accordion.');
    if(initialized.has(root))return initialized.get(root);
    const panels=()=>Array.from(root.children).filter(el=>el instanceof HTMLDetailsElement);
    const summaries=()=>panels().map(el=>el.querySelector(':scope > summary')).filter(e=>e&&e.tabIndex>=0&&!e.closest('[hidden],[inert],[aria-disabled="true"]')&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible');
    const single=()=>root.dataset.esAccordion==='single';
    let active=true;
    // The native toggle event is deferred; the last open mutation in a batch
    // represents the latest selection, not the first toggle event delivered.
    const observer=new MutationObserver(records=>{
      if(!active||!single())return;
      let chosen=null;
      for(let i=records.length-1;i>=0&&!chosen;i--){
        const r=records[i];
        if(r.type==='attributes'&&r.oldValue===null&&r.target instanceof HTMLDetailsElement&&r.target.parentElement===root&&r.target.open)chosen=r.target;
        else if(r.type==='childList'&&r.target===root)chosen=[...r.addedNodes].reverse().find(e=>e instanceof HTMLDetailsElement&&e.parentElement===root&&e.open);
      }
      if(chosen)panels().filter(el=>el!==chosen&&el.open).forEach(el=>{el.open=false;});
    });
    const key=e=>{
      if(!active||e.defaultPrevented)return;
      const items=summaries(),index=items.indexOf(e.target);if(index<0)return;
      const next={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
      if(next===undefined)return;e.preventDefault();items[next].focus();
    };
    if(single()){const open=panels().filter(el=>el.open);open.slice(1).forEach(el=>{el.open=false;});}
    observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['open'],attributeOldValue:true});root.addEventListener('keydown',key);
    const dispose=()=>{if(!active)return;active=false;observer.disconnect();root.removeEventListener('keydown',key);initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.accordion=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-accordion]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.accordion;
export default api;
export const init = api.init;
