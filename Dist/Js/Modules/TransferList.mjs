/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.transferlist)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected transfer list.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-transfer]')===root);
    const source=own('select[multiple][data-es-transfer-source]'),fallback=own('[data-es-transfer-fallback]'),panel=own('[data-es-transfer-panel]'),left=own('select[multiple][data-es-transfer-available]'),right=own('select[multiple][data-es-transfer-selected]');
    const add=own('button[type=button][data-es-transfer-add]'),remove=own('button[type=button][data-es-transfer-remove]'),all=own('button[type=button][data-es-transfer-add-all]'),none=own('button[type=button][data-es-transfer-remove-all]');
    const count=own('[data-es-transfer-count]'),error=own('[data-es-transfer-error]'),status=own('[data-es-transfer-status]');
    if(!source||!fallback||!fallback.contains(source)||!panel||!left||!right||!add||!remove||left.name||right.name||source.required&&!error)return()=>{};
    const saved=[fallback,panel,error,status].filter(Boolean).map(e=>[e,e.hidden]);
    const buttons=[add,remove,all,none].filter(Boolean),originalDisabled=new Map([left,right,...buttons].map(e=>[e,e.disabled]));
    const countText=count?.textContent,errorText=error?.textContent,originalLeft=[...left.childNodes],originalRight=[...right.childNodes];
    const form=source.form,doc=root.ownerDocument;
    let active=true,options=[];
    const belongs=()=>active&&source.closest('[data-es-transfer]')===root;
    const unusable=o=>o.disabled||o.hidden||o.parentElement?.matches('optgroup[disabled],optgroup[hidden]');
    function available(select,onlySelected){return [...select.options].filter(o=>!o.disabled&&!o.hidden&&(!onlySelected||o.selected));}
    function controls(){
      const disabled=source.matches(':disabled');
      left.disabled=disabled||originalDisabled.get(left);right.disabled=disabled||originalDisabled.get(right);
      for(const [b,select,selected] of [[add,left,true],[remove,right,true],[all,left,false],[none,right,false]])if(b)b.disabled=disabled||originalDisabled.get(b)||select.matches(':disabled')||!available(select,selected).length;
    }
    function refresh(){
      if(!belongs())return;
      // Preserve the temporary highlights by the source option identity, not its
      // index, which may change when application code inserts or renames options.
      const highlighted=new Map([left,right].map(select=>[select,new Set([...select.selectedOptions].map(o=>options[Number(o.value)]))]));
      options=[...source.options];
      // The named native select remains the only submitted field.
      for(const [select,selected] of [[left,false],[right,true]]){
        const nodes=options.flatMap((o,i)=>{
          if(o.selected!==selected||o.hidden||o.parentElement?.matches('optgroup[hidden]'))return [];
          const n=document.createElement('option');n.value=String(i);n.textContent=o.label;n.disabled=unusable(o);n.selected=!n.disabled&&highlighted.get(select).has(o);return[n];
        });
        select.replaceChildren(...nodes);
      }
      if(count)count.textContent=String(options.filter(o=>o.selected&&!unusable(o)).length);
      if(error&&source.validity.valid){error.hidden=true;error.textContent='';}
      controls();
    }
    function move(from,to,onlySelected){
      if(!belongs()||source.matches(':disabled')||from.matches(':disabled'))return;
      const before=doc.activeElement;
      const chosen=available(from,onlySelected).map(o=>options[Number(o.value)]).filter(o=>o&&o.closest('select')===source&&!unusable(o));
      if(!chosen.length)return;
      chosen.forEach(o=>o.selected=to);
      source.dispatchEvent(new Event('input',{bubbles:true}));
      if(!belongs())return;
      source.dispatchEvent(new Event('change',{bubbles:true}));
      if(!belongs())return;
      const current=doc.activeElement,destination=to?right:left;
      if((current===before||current===doc.body||current===doc.documentElement)&&!destination.matches(':disabled'))destination.focus({preventScroll:true});
    }
    const bind=(from,to,selected)=>event=>{
      const b=event.currentTarget;if(b.closest('[data-es-transfer]')===root&&!b.matches(':disabled'))move(from,to,selected);
    };
    const listeners=[[add,bind(left,true,true)],[remove,bind(right,false,true)],[all,bind(left,true,false)],[none,bind(right,false,false)]].filter(([e])=>e);
    const invalid=event=>{if(!error)return;event.preventDefault();error.textContent=source.validationMessage;error.hidden=false;
      if(![left,right].includes(document.activeElement))left.focus({preventScroll:false});};
    const reset=()=>setTimeout(()=>{if(active){if(error){error.hidden=true;error.textContent='';}refresh();}},0);
    fallback.hidden=true;panel.hidden=false;if(status)status.hidden=false;
    listeners.forEach(([e,fn])=>e.addEventListener('click',fn));left.addEventListener('change',controls);right.addEventListener('change',controls);
    source.addEventListener('input',refresh);source.addEventListener('change',refresh);source.addEventListener('invalid',invalid);form?.addEventListener('reset',reset);
    const observer=new MutationObserver(records=>{
      if(!belongs())return;
      // Source/fieldset disabled changes need only update controls; option changes
      // rebuild the mirrors while preserving selected identities.
      if(records.some(r=>r.target===source?r.type!=='attributes'||r.attributeName!=='disabled':source.contains(r.target)))refresh();
      else controls();
    });
    observer.observe(source,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden','label','selected','value']});
    const fieldsets=new Set();
    for(const element of [source,left,right,...buttons])for(let ancestor=element.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
    fieldsets.forEach(e=>observer.observe(e,{attributes:true,attributeFilter:['disabled']}));
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();listeners.forEach(([e,fn])=>e.removeEventListener('click',fn));left.removeEventListener('change',controls);right.removeEventListener('change',controls);
      source.removeEventListener('input',refresh);source.removeEventListener('change',refresh);source.removeEventListener('invalid',invalid);form?.removeEventListener('reset',reset);
      left.replaceChildren(...originalLeft);right.replaceChildren(...originalRight);
      saved.forEach(([e,v])=>e.hidden=v);originalDisabled.forEach((v,e)=>e.disabled=v);
      if(count)count.textContent=countText;if(error)error.textContent=errorText;roots.delete(root);
    };
    dispose.refresh=refresh;roots.set(root,dispose);return dispose;
  }
  ns.transferlist=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-transfer]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.transferlist;
export default api;
export const init = api.init;
