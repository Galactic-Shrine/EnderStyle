/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.accordion)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected accordion.');
    if(initialized.has(root))return initialized.get(root);
    const panels=()=>Array.from(root.children).filter(el=>el instanceof HTMLDetailsElement);
    const summaries=()=>panels().map(el=>el.querySelector(':scope > summary')).filter(Boolean);
    const single=()=>root.dataset.esAccordion==='single';
    const toggle=e=>{if(single()&&panels().includes(e.target)&&e.target.open)panels().filter(el=>el!==e.target&&el.open).forEach(el=>{el.open=false;});};
    const key=e=>{
      const items=summaries(),index=items.indexOf(e.target);if(index<0)return;
      const next={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
      if(next===undefined)return;e.preventDefault();items[next].focus();
    };
    if(single()){const open=panels().filter(el=>el.open);open.slice(1).forEach(el=>{el.open=false;});}
    root.addEventListener('toggle',toggle,true);root.addEventListener('keydown',key);
    const dispose=()=>{root.removeEventListener('toggle',toggle,true);root.removeEventListener('keydown',key);initialized.delete(root);};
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
