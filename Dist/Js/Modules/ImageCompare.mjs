/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.imagecompare)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected image comparison.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-compare]')===root);
  const stage=own('[data-es-compare-stage]')[0],layers=own('[data-es-compare-layer]'),range=own('input[type=range][data-es-compare-range]')[0],controls=own('[data-es-compare-controls]')[0],output=own('[data-es-compare-output]')[0];
  const reset=own('button[type=button][data-es-compare-reset]')[0];
  if(!stage||layers.length!==2||!layers.every(e=>stage.contains(e))||!range||!controls)return()=>{};
  const originalReady=root.getAttribute('data-es-compare-ready'),oldPosition=stage.style.getPropertyValue('--es-compare-position'),oldHidden=controls.hidden,oldOutput=output?.textContent;
  const start=range.valueAsNumber,form=range.form,oldResetDisabled=reset?.disabled;
  let active=true;
  const belongs=()=>active&&range.closest('[data-es-compare]')===root;
  function updateReset(){if(belongs()&&reset)reset.disabled=oldResetDisabled||range.matches(':disabled');}
  function refresh(){
   if(!belongs())return;updateReset();
   const min=range.min===''?0:Number(range.min),max=range.max===''?100:Number(range.max),value=range.valueAsNumber;
   if(!Number.isFinite(min)||!Number.isFinite(max)||!Number.isFinite(value)||max<=min)return;
   const percent=Math.max(0,Math.min(100,(value-min)/(max-min)*100));
   stage.style.setProperty('--es-compare-position',percent+'%');
   if(output)output.textContent=String(Math.round(percent));
  }
  function restore(){
   if(!belongs()||range.matches(':disabled')||reset?.matches(':disabled')||reset?.closest('[data-es-compare]')!==root)return;
   range.valueAsNumber=start;range.dispatchEvent(new Event('input',{bubbles:true}));
   if(belongs())range.dispatchEvent(new Event('change',{bubbles:true}));
  }
  const formReset=()=>setTimeout(refresh,0);
  root.setAttribute('data-es-compare-ready','');controls.hidden=false;
  range.addEventListener('input',refresh);range.addEventListener('change',refresh);reset?.addEventListener('click',restore);form?.addEventListener('reset',formReset);
  const observer=new MutationObserver(updateReset);
  if(reset){observer.observe(range,{attributes:true,attributeFilter:['disabled']});for(let ancestor=range.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});}
  refresh();
  const dispose=()=>{
   if(!active)return;active=false;observer.disconnect();range.removeEventListener('input',refresh);range.removeEventListener('change',refresh);reset?.removeEventListener('click',restore);form?.removeEventListener('reset',formReset);
   originalReady===null?root.removeAttribute('data-es-compare-ready'):root.setAttribute('data-es-compare-ready',originalReady);
   oldPosition?stage.style.setProperty('--es-compare-position',oldPosition):stage.style.removeProperty('--es-compare-position');
   controls.hidden=oldHidden;if(reset)reset.disabled=oldResetDisabled;if(output)output.textContent=oldOutput;roots.delete(root);
  };
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.imagecompare=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-compare]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.imagecompare;
export default api;
export const init = api.init;
