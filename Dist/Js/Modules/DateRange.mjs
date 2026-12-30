/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.daterange)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected date range.');
    if(initialized.has(root))return initialized.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].find(e=>e.closest('[data-es-date-range]')===root||!e.closest('[data-es-date-range]'));
    const start=own('input[type=date][data-es-date-start]'),end=own('input[type=date][data-es-date-end]');
    if(!start||!end)return()=>{};
    const startMax=start.getAttribute('max'),endMin=end.getAttribute('min'),forms=new Set([start.form,end.form].filter(Boolean));
    let active=true;
    const restore=(input,attr,value)=>value===null?input.removeAttribute(attr):input.setAttribute(attr,value);
    const probe=root.ownerDocument.createElement('input');probe.type='date';
    const dateKey=value=>{
      // Let the browser reject invalid authored dates, then compare their
      // numeric calendar parts without assuming a four-digit year.
      probe.value=value??'';
      if(!probe.value)return null;
      const [year,month,day]=probe.value.split('-').map(part=>BigInt(part));
      return year*10000n+month*100n+day;
    };
    const bound=(authored,value,lower)=>{
      const actual=dateKey(value);
      if(actual===null)return authored;
      const baseline=dateKey(authored);
      if(baseline===null)return value;
      return (lower?actual>baseline:actual<baseline)?value:authored;
    };
    const update=()=>{
      if(!active)return;
      restore(end,'min',bound(endMin,start.value,true));
      restore(start,'max',bound(startMax,end.value,false));
    };
    const reset=()=>queueMicrotask(update);
    for(const input of [start,end]){input.addEventListener('input',update);input.addEventListener('change',update);}
    forms.forEach(form=>form.addEventListener('reset',reset));update();
    const dispose=()=>{if(!active)return;active=false;for(const input of [start,end]){input.removeEventListener('input',update);input.removeEventListener('change',update);}forms.forEach(form=>form.removeEventListener('reset',reset));restore(start,'max',startMax);restore(end,'min',endMin);initialized.delete(root);};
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
