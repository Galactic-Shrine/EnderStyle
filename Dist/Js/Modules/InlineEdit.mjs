/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.inlineedit)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected inline editor.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].find(e=>e.closest('[data-es-inline-edit]')===root);
    const view=own('[data-es-edit-view]'),display=own('[data-es-edit-value]'),panel=own('[data-es-edit-panel]'),field=own('[data-es-edit-field]');
    const start=own('button[type=button][data-es-edit-start]'),save=own('button[type=button][data-es-edit-save]'),cancel=own('button[type=button][data-es-edit-cancel]');
    const supported=field instanceof HTMLTextAreaElement||field instanceof HTMLSelectElement&&!field.multiple||
        field instanceof HTMLInputElement&&['text','number','email','url','tel','search','date','time'].includes(field.type);
    if(!view||!display||!panel||!supported||!start||!save||!cancel||!panel.contains(field)||field.matches(':disabled')||field.readOnly)return()=>{};
    const original=[view,panel,start,save,cancel].map(e=>[e,e.hidden]);
    const oldDisplay=display.textContent,oldEditing=root.getAttribute('data-es-editing'),form=field.form;
    let committed=field.value,editing=false,active=true;
    function text(){
      const value=field instanceof HTMLSelectElement?field.selectedOptions[0]?.textContent??'':field.value;
      display.textContent=value||root.getAttribute('data-es-edit-empty-label')||'';
    }
    function show(open,focus=false){
      if(!active)return;
      editing=open;view.hidden=open;panel.hidden=!open;root.toggleAttribute('data-es-editing',open);
      if(focus)(open?field:start).focus();
    }
    function open(){if(!active||editing||field.matches(':disabled')||field.readOnly)return;committed=field.value;show(true,true);}
    function accept(){
      if(!active||!editing||field.matches(':disabled')||field.readOnly||!field.reportValidity()||!active)return;
      const value=field.value,changed=value!==committed;committed=value;text();show(false,true);
      if(active&&changed)root.dispatchEvent(new CustomEvent('es:inlineedit-change',{detail:{value},bubbles:true}));
    }
    function rollback(){
      if(!active||!editing)return;
      const changed=field.value!==committed;field.value=committed;text();
      if(changed){
        field.dispatchEvent(new Event('input',{bubbles:true}));
        if(!active)return;
        field.dispatchEvent(new Event('change',{bubbles:true}));
        if(!active)return;
      }
      // Do not conceal a required field whose original value was invalid.
      show(!field.validity.valid,true);
    }
    const keys=event=>{
      if(!active||!editing||event.defaultPrevented||!(event.target instanceof Element)||event.target.closest('[data-es-inline-edit]')!==root)return;
      if(event.key==='Escape'){event.preventDefault();rollback();}
      else if(event.key==='Enter'&&event.target===field&&field instanceof HTMLInputElement){event.preventDefault();accept();}
    };
    const invalid=()=>{if(!editing)show(true,false);};
    const reset=()=>setTimeout(()=>{if(active){committed=field.value;text();show(!field.validity.valid);}},0);
    start.hidden=false;save.hidden=false;cancel.hidden=false;text();show(!field.validity.valid);
    start.addEventListener('click',open);save.addEventListener('click',accept);cancel.addEventListener('click',rollback);
    root.addEventListener('keydown',keys);field.addEventListener('invalid',invalid);form?.addEventListener('reset',reset);
    const dispose=()=>{
      if(!active)return;active=false;
      start.removeEventListener('click',open);save.removeEventListener('click',accept);cancel.removeEventListener('click',rollback);
      root.removeEventListener('keydown',keys);field.removeEventListener('invalid',invalid);form?.removeEventListener('reset',reset);
      original.forEach(([e,v])=>e.hidden=v);display.textContent=oldDisplay;
      oldEditing===null?root.removeAttribute('data-es-editing'):root.setAttribute('data-es-editing',oldEditing);
      roots.delete(root);
    };
    dispose.refresh=()=>{if(active&&!editing){committed=field.value;text();show(!field.validity.valid);}};
    roots.set(root,dispose);return dispose;
  }
  ns.inlineedit=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-inline-edit]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.inlineedit;
export default api;
export const init = api.init;
