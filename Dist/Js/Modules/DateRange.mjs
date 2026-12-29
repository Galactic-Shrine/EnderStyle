/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.daterange)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected date range.');
    if(initialized.has(root))return initialized.get(root);
    const start=root.querySelector('input[type=date][data-es-date-start]'),end=root.querySelector('input[type=date][data-es-date-end]');
    if(!start||!end)return()=>{};
    const startMax=start.getAttribute('max'),endMin=end.getAttribute('min');
    const restore=(input,attr,value)=>value===null?input.removeAttribute(attr):input.setAttribute(attr,value);
    const update=()=>{
      const min=[endMin,start.value].filter(Boolean).sort().at(-1)??null;
      const max=[startMax,end.value].filter(Boolean).sort()[0]??null;
      restore(end,'min',min);restore(start,'max',max);
    };
    const reset=()=>queueMicrotask(update);
    for(const input of [start,end]){input.addEventListener('input',update);input.addEventListener('change',update);}
    start.form?.addEventListener('reset',reset);update();
    const dispose=()=>{for(const input of [start,end]){input.removeEventListener('input',update);input.removeEventListener('change',update);}start.form?.removeEventListener('reset',reset);restore(start,'max',startMax);restore(end,'min',endMin);initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.daterange=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-date-range]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.daterange;
export default api;
export const init = api.init;
