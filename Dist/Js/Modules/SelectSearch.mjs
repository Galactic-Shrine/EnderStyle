/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.selectsearch)return;
  const initialized=new WeakMap();
  const normalize=text=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase().trim();
  function init(search){
    if(!(search instanceof HTMLInputElement)||search.type!=='search')throw new TypeError('Expected search input.');
    if(initialized.has(search))return initialized.get(search);
    const select=document.getElementById(search.dataset.esSelectSearch??'');
    if(!(select instanceof HTMLSelectElement)||(select.size<2&&!select.multiple))return()=>{};
    const original=new Map();const previousHidden=search.hidden;
    const update=()=>{
      const query=normalize(search.value);
      for(const option of select.options){
        if(!original.has(option))original.set(option,option.hidden);
        option.hidden=original.get(option)||(!option.selected&&query!==''&&!normalize(option.label).includes(query));
      }
    };
    const reset=()=>queueMicrotask(update);
    search.hidden=false;search.setAttribute('aria-controls',select.id);
    search.addEventListener('input',update);select.addEventListener('change',update);select.form?.addEventListener('reset',reset);
    update();
    const dispose=()=>{search.removeEventListener('input',update);select.removeEventListener('change',update);select.form?.removeEventListener('reset',reset);for(const [option,hidden] of original)option.hidden=hidden;search.hidden=previousHidden;search.removeAttribute('aria-controls');initialized.delete(search);};
    initialized.set(search,dispose);return dispose;
  }
  ns.selectsearch=Object.freeze({init});
  const boot=()=>document.querySelectorAll('input[type=search][data-es-select-search]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.selectsearch;
export default api;
export const init = api.init;
