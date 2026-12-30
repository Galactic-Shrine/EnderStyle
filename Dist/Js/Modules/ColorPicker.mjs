/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.colorpicker)return;
  const roots=new WeakMap(),valid=v=>/^#[0-9a-f]{6}$/i.test(v);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected color picker.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-color]')===root);
    const picker=own('input[type=color][data-es-color-input]')[0],hex=own('input[type=text][data-es-color-hex]')[0],preview=own('[data-es-color-preview]'),output=own('[data-es-color-output]'),controls=own('[data-es-color-controls]');
    if(!picker||picker.type!=='color'||hex?.name)return()=>{};
    const swatches=own('button[type=button][data-es-color-value]').filter(e=>valid(e.dataset.esColorValue));
    const hidden=[...controls,...swatches,...(hex?[hex]:[])].map(e=>[e,e.hidden]);
    const oldHex=hex?.value,oldInvalid=hex?.getAttribute('aria-invalid'),oldHexDisabled=hex?.disabled;
    const oldSwatches=swatches.map(e=>[e,e.getAttribute('aria-pressed'),e.disabled]);
    const oldPreview=preview.map(e=>[e,e.style.getPropertyValue('--es-color-preview')]),oldOutput=output.map(e=>e.textContent);
    const form=picker.form;
    let active=true,internal=false;
    const belongs=()=>active&&picker.closest('[data-es-color]')===root;
    function paint(){
      if(!belongs())return null;
      const value=picker.value.toLowerCase();
      preview.forEach(e=>e.style.setProperty('--es-color-preview',value));output.forEach(e=>e.textContent=value.toUpperCase());
      swatches.forEach(e=>{e.setAttribute('aria-pressed',String(e.dataset.esColorValue.toLowerCase()===value));e.disabled=picker.matches(':disabled')||oldSwatches.find(row=>row[0]===e)[2];});
      if(hex)hex.disabled=picker.matches(':disabled')||oldHexDisabled;
      return value;
    }
    function sync(){
      const value=paint();
      if(value!==null&&hex&&!internal){hex.value=value.toUpperCase();hex.removeAttribute('aria-invalid');}
    }
    function dispatch(type){if(!belongs())return false;internal=true;try{picker.dispatchEvent(new Event(type,{bubbles:true}));}finally{internal=false;}return belongs();}
    function fromHex(event){
      if(!belongs()||!hex||hex.closest('[data-es-color]')!==root||picker.matches(':disabled')||hex.matches(':disabled'))return;
      const value=hex.value,ok=valid(value);hex.toggleAttribute('aria-invalid',!ok);
      if(!ok){hex.setAttribute('aria-invalid','true');return;}
      if(picker.value!==value.toLowerCase()){picker.value=value;if(!dispatch('input'))return;}
      if(paint()===null)return;
      if(event.type==='change'){hex.value=picker.value.toUpperCase();dispatch('change');}
    }
    function choose(event){
      const b=event.currentTarget;if(!belongs()||b.closest('[data-es-color]')!==root||picker.matches(':disabled')||b.matches(':disabled'))return;
      if(picker.value!==b.dataset.esColorValue.toLowerCase()){picker.value=b.dataset.esColorValue;sync();if(dispatch('input'))dispatch('change');}
      else sync();
    }
    const reset=()=>setTimeout(()=>{if(active)sync();},0);
    controls.forEach(e=>e.hidden=false);swatches.forEach(e=>e.hidden=false);if(hex)hex.hidden=false;
    picker.addEventListener('input',sync);picker.addEventListener('change',sync);hex?.addEventListener('input',fromHex);hex?.addEventListener('change',fromHex);
    swatches.forEach(e=>e.addEventListener('click',choose));form?.addEventListener('reset',reset);
    // Disabled state is native and can change on an ancestor fieldset. Paint only:
    // an invalid draft in the auxiliary hex field must not be overwritten.
    const observer=new MutationObserver(paint);
    observer.observe(picker,{attributes:true,attributeFilter:['disabled']});
    for(let ancestor=picker.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    sync();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();picker.removeEventListener('input',sync);picker.removeEventListener('change',sync);
      hex?.removeEventListener('input',fromHex);hex?.removeEventListener('change',fromHex);form?.removeEventListener('reset',reset);
      swatches.forEach(e=>e.removeEventListener('click',choose));hidden.forEach(([e,v])=>e.hidden=v);
      if(hex){hex.value=oldHex;hex.disabled=oldHexDisabled;oldInvalid===null?hex.removeAttribute('aria-invalid'):hex.setAttribute('aria-invalid',oldInvalid);}
      oldSwatches.forEach(([e,v,d])=>{v===null?e.removeAttribute('aria-pressed'):e.setAttribute('aria-pressed',v);e.disabled=d;});
      oldPreview.forEach(([e,v])=>v?e.style.setProperty('--es-color-preview',v):e.style.removeProperty('--es-color-preview'));
      output.forEach((e,i)=>e.textContent=oldOutput[i]);roots.delete(root);
    };
    dispose.refresh=sync;roots.set(root,dispose);return dispose;
  }
  ns.colorpicker=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-color]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.colorpicker;
export default api;
export const init = api.init;
