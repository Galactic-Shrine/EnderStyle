/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.conditional)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected conditional field group.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-conditional]')===root);
  const controls=own('select[data-es-condition-control],input[type=radio][data-es-condition-control],input[type=checkbox][data-es-condition-control]');
  const targets=own('fieldset[data-es-condition-value],fieldset[data-es-condition-values],fieldset[data-es-condition-empty]');
  if(!controls.length||!targets.length)return()=>{};
  const ready=root.getAttribute('data-es-condition-ready'),saved=targets.map(e=>({e,hidden:e.hidden,disabled:e.disabled}));
  const required=own('[data-es-condition-required]').filter(e=>e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement).map(e=>({e,required:e.required}));
  const forms=new Set(controls.map(e=>e.form).filter(Boolean));
  let active=true;
  const values=()=>new Set(controls.flatMap(e=>e instanceof HTMLSelectElement?[...e.selectedOptions].map(x=>x.value):e.checked?[e.value]:[]).filter(v=>v!==''));
  function refresh(){
   if(!active)return;
   const chosen=values(),focused=document.activeElement;let restore=false;
   for(const {e,hidden,disabled} of saved){
    const rules=e.hasAttribute('data-es-condition-value')?[e.dataset.esConditionValue]:(e.dataset.esConditionValues??'').trim().split(/\s+/).filter(Boolean);
    const matches=e.hasAttribute('data-es-condition-empty')?chosen.size===0:rules.some(v=>chosen.has(v)),show=e.hasAttribute('data-es-condition-not')?!matches:matches;
    if((!show||hidden)&&e.contains(focused))restore=true;
    e.hidden=hidden||!show;e.disabled=disabled||Boolean(hidden)||!show;
   }
   for(const {e,required:original} of required){
    const owners=targets.filter(t=>t.contains(e));e.required=original||Boolean(owners.length&&owners.every(t=>!t.hidden&&!t.disabled)&&!e.matches(':disabled'));
   }
   if(restore){const focus=controls.find(e=>!e.matches(':disabled')&&e.getClientRects().length);focus?.focus({preventScroll:true});}
  }
  const reset=()=>setTimeout(refresh,0);
  for(const control of controls){control.addEventListener('change',refresh);control.addEventListener('input',refresh);}
  for(const form of forms)form.addEventListener('reset',reset);
  root.setAttribute('data-es-condition-ready','');refresh();
  const dispose=()=>{if(!active)return;active=false;for(const control of controls){control.removeEventListener('change',refresh);control.removeEventListener('input',refresh);}for(const form of forms)form.removeEventListener('reset',reset);for(const {e,hidden,disabled} of saved){e.hidden=hidden;e.disabled=disabled;}for(const {e,required:originalRequired} of required)e.required=originalRequired;ready===null?root.removeAttribute('data-es-condition-ready'):root.setAttribute('data-es-condition-ready',ready);roots.delete(root);};dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.conditional=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-conditional]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.conditional;
export default api;
export const init = api.init;
