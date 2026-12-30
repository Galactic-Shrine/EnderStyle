/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.selectsearch)return;
  const initialized=new WeakMap();
  const optionStates=new WeakMap();
  const normalize=text=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase().trim();
  function init(search){
    if(!(search instanceof HTMLInputElement)||search.type!=='search')throw new TypeError('Expected search input.');
    if(initialized.has(search))return initialized.get(search);
    const select=document.getElementById(search.dataset.esSelectSearch??'');
    if(!(select instanceof HTMLSelectElement)||(select.size<2&&!select.multiple))return()=>{};
    const original=new Set(),owner={};const previousHidden=search.hidden,previousControls=search.getAttribute('aria-controls'),forms=new Set([search.form,select.form].filter(Boolean));
    let active=true;
    const release=option=>{
      const record=optionStates.get(option);
      if(record?.owner===owner){option.hidden=record.hidden;optionStates.delete(option);}
      original.delete(option);
    };
    const update=()=>{
      if(!active)return;
      const query=normalize(search.value),current=new Set(select.options);
      for(const option of original)if(!current.has(option))release(option);
      for(const option of current){
        let record=optionStates.get(option);
        // When an option moves, the new owner inherits its authored visibility,
        // never the temporary visibility written by the previous filter.
        if(record?.owner!==owner){record={owner,hidden:record?.hidden??option.hidden};optionStates.set(option,record);}
        original.add(option);
        const hidden=record.hidden||(!option.selected&&query!==''&&!normalize(option.label).includes(query));
        if(option.hidden!==hidden)option.hidden=hidden;
      }
    };
    const reset=()=>queueMicrotask(update);
    search.hidden=false;search.setAttribute('aria-controls',select.id);
    search.addEventListener('input',update);select.addEventListener('change',update);forms.forEach(form=>form.addEventListener('reset',reset));
    const observer=new MutationObserver(update);
    // Ignore hidden, which is an output of the filter rather than an input.
    observer.observe(select,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['label','selected']});
    update();
    const dispose=()=>{if(!active)return;active=false;observer.disconnect();search.removeEventListener('input',update);select.removeEventListener('change',update);forms.forEach(form=>form.removeEventListener('reset',reset));for(const option of original)release(option);search.hidden=previousHidden;previousControls===null?search.removeAttribute('aria-controls'):search.setAttribute('aria-controls',previousControls);initialized.delete(search);};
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
