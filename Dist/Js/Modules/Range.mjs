/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.range)return;
  const initialized=new WeakMap();
  function init(input){
    if(!(input instanceof HTMLInputElement)||input.type!=='range')throw new TypeError('Expected range input.');
    if(initialized.has(input))return initialized.get(input);
    const output=document.getElementById(input.getAttribute('data-es-range-output')??'');
    if(!(output instanceof HTMLOutputElement)||!input.id||!output.htmlFor.contains(input.id))return()=>{};
    let active=true;
    const sync=()=>{if(active)output.value=input.value+(input.getAttribute('data-es-range-suffix')??'');};
    const reset=()=>queueMicrotask(sync);const form=input.form;
    input.addEventListener('input',sync);input.addEventListener('change',sync);form?.addEventListener('reset',reset);sync();
    const dispose=()=>{if(!active)return;active=false;input.removeEventListener('input',sync);input.removeEventListener('change',sync);form?.removeEventListener('reset',reset);initialized.delete(input);};
    initialized.set(input,dispose);return dispose;
  }
  ns.range=Object.freeze({init});
  const boot=()=>document.querySelectorAll('input[type=range][data-es-range-output]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.range;
export default api;
export const init = api.init;
