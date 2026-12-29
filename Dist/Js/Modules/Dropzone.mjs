/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.dropzone)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected file drop zone.');
    if(initialized.has(root))return initialized.get(root);
    const input=root.querySelector('input[type=file]'),output=root.querySelector('[data-es-dropzone-files]');
    if(!input)return()=>{};
    const error=root.querySelector('[data-es-dropzone-error]');
    const reject=files=>{if(error)error.hidden=false;root.dispatchEvent(new CustomEvent('es:filerejected',{bubbles:true,detail:{files}}));};
    const files=e=>e.dataTransfer?.types?.includes('Files');
    const accepts=file=>{
      const rules=input.accept.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
      return !rules.length||rules.some(rule=>rule.startsWith('.')?file.name.toLowerCase().endsWith(rule):rule.endsWith('/*')?file.type.toLowerCase().startsWith(rule.slice(0,-1)):file.type.toLowerCase()===rule);
    };
    const update=()=>{if(error)error.hidden=true;if(output)output.textContent=Array.from(input.files??[],file=>file.name).join(', ');};
    const over=e=>{if(!files(e))return;e.preventDefault();e.dataTransfer.dropEffect=input.disabled?'none':'copy';if(!input.disabled)root.setAttribute('data-es-dragover','');};
    const leave=e=>{if(!root.contains(e.relatedTarget))root.removeAttribute('data-es-dragover');};
    const drop=e=>{
      if(!files(e))return;e.preventDefault();root.removeAttribute('data-es-dragover');if(input.disabled)return;
      const dropped=Array.from(e.dataTransfer.files);
      if(!dropped.length||dropped.some(file=>!accepts(file))||(!input.multiple&&dropped.length>1)){reject(dropped);return;}
      try{const dt=new DataTransfer();dropped.forEach(file=>dt.items.add(file));input.files=dt.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}catch{reject(dropped);}
    };
    const reset=()=>queueMicrotask(update);
    root.addEventListener('dragover',over);root.addEventListener('dragleave',leave);root.addEventListener('drop',drop);
    input.addEventListener('change',update);input.form?.addEventListener('reset',reset);update();
    const dispose=()=>{root.removeEventListener('dragover',over);root.removeEventListener('dragleave',leave);root.removeEventListener('drop',drop);input.removeEventListener('change',update);input.form?.removeEventListener('reset',reset);root.removeAttribute('data-es-dragover');initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.dropzone=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-dropzone]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.dropzone;
export default api;
export const init = api.init;
