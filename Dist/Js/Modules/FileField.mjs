/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.filefield)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected native file field.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-file-field]')===root);
  const input=own('input[type=file][data-es-file-input]'),list=own('[data-es-file-list]'),clear=own('button[type=button][data-es-file-clear]'),status=own('[data-es-file-status]');
  if(!input||!list)return()=>{};
  const ready=root.getAttribute('data-es-file-ready'),oldList=[...list.childNodes],oldHidden=list.hidden,oldClear=clear?.hidden,oldStatus=status?.textContent,oldStatusHidden=status?.hidden,form=input.form;
  let active=true,canRemove=typeof DataTransfer==='function'&&root.hasAttribute('data-es-file-removable');
  const doc=root.ownerDocument,belongs=()=>active&&input.closest('[data-es-file-field]')===root;
  const current=()=>Array.from(input.files??[]),available=()=>belongs()&&!input.matches(':disabled');
  const locale=root.closest('[lang]')?.lang||document.documentElement.lang||undefined;
  const format=size=>{try{return new Intl.NumberFormat(locale,{style:'unit',unit:'byte',unitDisplay:'short',notation:'compact',maximumFractionDigits:1}).format(size);}catch{return String(size)+' B';}};
  function emit(){if(!belongs())return false;input.dispatchEvent(new Event('input',{bubbles:true}));if(!belongs())return false;input.dispatchEvent(new Event('change',{bubbles:true}));return belongs();}
  function refresh(){
   if(!belongs())return;
   const files=current();list.replaceChildren();list.hidden=!files.length;
   for(const [index,file] of files.entries()){
    const item=document.createElement('li');item.className='es-file-field__item';
    const name=document.createElement('span');name.className='es-file-field__name';name.textContent=file.name;
    const size=document.createElement('span');size.className='es-file-field__size';size.textContent=format(file.size);item.append(name,size);
    if(canRemove&&available()){
     const button=document.createElement('button');button.type='button';button.className='es-button es-button--secondary es-button--sm';button.dataset.esFileRemove=String(index);button.textContent=root.dataset.esFileRemoveLabel||'×';
     button.setAttribute('aria-label',(root.dataset.esFileRemoveName||'{name}').replaceAll('{name}',file.name));item.append(button);
    }list.append(item);
   }
   if(clear)clear.hidden=!files.length||!available()||clear.matches(':disabled');
   if(status){status.hidden=false;status.textContent=(files.length?status.dataset.esFileCount||'':status.dataset.esFileEmpty||'').replaceAll('{count}',String(files.length));}
  }
  function remove(index){
   const files=current();if(!active||!available()||!canRemove||!Number.isInteger(index)||index<0||index>=files.length)return;
   const before=doc.activeElement;
   try{const dt=new DataTransfer();files.forEach((f,i)=>{if(i!==index)dt.items.add(f);});input.files=dt.files;}catch{canRemove=false;refresh();input.focus();return;}
   if(!emit()||!available())return;
   const focused=doc.activeElement;
   if(focused===before||focused===doc.body||focused===doc.documentElement){
    const buttons=list.querySelectorAll('[data-es-file-remove]');
    (buttons[Math.min(index,buttons.length-1)]??input).focus({preventScroll:true});
   }
  }
  const click=e=>{if(e.defaultPrevented||!(e.target instanceof Element))return;const b=e.target.closest('button[data-es-file-remove]');if(!b||!list.contains(b)||b.closest('[data-es-file-field]')!==root||b.matches(':disabled'))return;remove(Number(b.dataset.esFileRemove));};
  function clearList(){if(!active||!available()||clear?.closest('[data-es-file-field]')!==root||clear?.matches(':disabled')||!current().length)return;input.value='';input.focus({preventScroll:true});emit();}
  const reset=()=>setTimeout(refresh,0);
  root.setAttribute('data-es-file-ready','');input.addEventListener('change',refresh);list.addEventListener('click',click);clear?.addEventListener('click',clearList);form?.addEventListener('reset',reset);
  const observer=typeof MutationObserver==='function'?new MutationObserver(refresh):null;observer?.observe(input,{attributes:true,attributeFilter:['disabled']});if(clear)observer?.observe(clear,{attributes:true,attributeFilter:['disabled']});const fieldsets=new Set();for(const element of [input,clear].filter(Boolean))for(let ancestor=element.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);fieldsets.forEach(e=>observer?.observe(e,{attributes:true,attributeFilter:['disabled']}));
  refresh();
  const dispose=()=>{if(!active)return;active=false;observer?.disconnect();input.removeEventListener('change',refresh);list.removeEventListener('click',click);clear?.removeEventListener('click',clearList);form?.removeEventListener('reset',reset);list.replaceChildren(...oldList);list.hidden=oldHidden;if(clear)clear.hidden=oldClear;if(status){status.hidden=oldStatusHidden;status.textContent=oldStatus;}ready===null?root.removeAttribute('data-es-file-ready'):root.setAttribute('data-es-file-ready',ready);roots.delete(root);};
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.filefield=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-file-field]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.filefield;
export default api;
export const init = api.init;
