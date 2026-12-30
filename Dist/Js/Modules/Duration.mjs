/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.duration)return;
  const initialized=new WeakMap();
  const units=Object.freeze({seconds:1,minutes:60,hours:3600,days:86400});
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected duration field.');
    if(initialized.has(root))return initialized.get(root);
    const fields=[...root.querySelectorAll('input[type="number"][data-es-duration-unit]')].filter(e=>e.closest('[data-es-duration]')===root);
    const result=[...root.querySelectorAll('[data-es-duration-result]')].find(e=>e.closest('[data-es-duration]')===root);
    const output=result&&[...result.querySelectorAll('output')].find(e=>e.closest('[data-es-duration]')===root&&e.closest('[data-es-duration-result]')===result);
    const unit=root.getAttribute('data-es-duration-output-unit')??'seconds';
    if(!fields.length||!(result instanceof HTMLElement)||!(output instanceof HTMLOutputElement)||
      !Object.hasOwn(units,unit)||fields.some(e=>!Object.hasOwn(units,e.dataset.esDurationUnit))||
      new Set(fields.map(e=>e.dataset.esDurationUnit)).size!==fields.length)return()=>{};
    const previous={hidden:result.hidden,text:output.value,ready:root.getAttribute('data-es-duration-ready')};
    const fallback=output.getAttribute('data-es-duration-empty')??output.value;
    const language=root.closest('[lang]')?.lang||document.documentElement.lang||undefined;
    let format;try{format=new Intl.NumberFormat(language,{maximumFractionDigits:6,useGrouping:false});}
    catch{format=new Intl.NumberFormat(undefined,{maximumFractionDigits:6,useGrouping:false});}
    let active=true;
    function update(){
      if(!active)return;
      let total=0,hasValue=false,valid=true;
      for(const field of fields){
        if(field.matches(':disabled'))continue;
        if(!field.validity.valid){valid=false;break;}
        if(field.value==='')continue;
        const value=field.valueAsNumber;
        if(!Number.isFinite(value)||value<0){valid=false;break;}
        hasValue=true;total+=value*units[field.dataset.esDurationUnit];
        if(!Number.isFinite(total)||total>Number.MAX_SAFE_INTEGER){valid=false;break;}
      }
      const text=valid&&hasValue?format.format(total/units[unit]):fallback;
      if(output.value!==text)output.value=text;
    }
    const forms=new Set(fields.map(e=>e.form).filter(Boolean));
    const reset=()=>setTimeout(update,0);
    for(const field of fields){field.addEventListener('input',update);field.addEventListener('change',update);}
    forms.forEach(form=>form.addEventListener('reset',reset));
    const observer=new MutationObserver(update);
    const fieldsets=new Set();
    for(const field of fields){
      observer.observe(field,{attributes:true,attributeFilter:['min','max','step','required','disabled','value','type']});
      for(let node=field.parentElement;node;node=node.parentElement){if(node instanceof HTMLFieldSetElement)fieldsets.add(node);}
    }
    fieldsets.forEach(e=>observer.observe(e,{attributes:true,attributeFilter:['disabled']}));
    result.hidden=false;root.setAttribute('data-es-duration-ready','');update();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();
      for(const field of fields){field.removeEventListener('input',update);field.removeEventListener('change',update);}
      forms.forEach(form=>form.removeEventListener('reset',reset));
      result.hidden=previous.hidden;output.value=previous.text;
      if(previous.ready===null)root.removeAttribute('data-es-duration-ready');else root.setAttribute('data-es-duration-ready',previous.ready);
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.duration=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-duration]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.duration;
export default api;
export const init = api.init;
