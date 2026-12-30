/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.repeater)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected repeating fields.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-repeat]')===root);
  const list=own('[data-es-repeat-list]')[0],template=own('template[data-es-repeat-template]')[0],add=own('button[type=button][data-es-repeat-add]')[0],status=own('[data-es-repeat-status]')[0];
  if(!list||!template||!add||template.content.children.length!==1||!template.content.firstElementChild.matches('[data-es-repeat-row]'))return()=>{};
  const rows=()=>[...list.children].filter(e=>e.matches('[data-es-repeat-row]'));
  const bound=(v,f)=>v!==undefined&&/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))?Number(v):f;
  const min=bound(root.dataset.esRepeatMin,0),max=Math.max(min,bound(root.dataset.esRepeatMax,Infinity));
  const saved=new Map(),initial=(el,keys)=>{if(el&&!saved.has(el))saved.set(el,keys.map(k=>[k,el.getAttribute(k)]));};
  initial(root,['data-es-repeat-ready']);initial(add,['hidden','aria-disabled','aria-controls']);initial(status,['hidden']);
  const oldStatus=status?.textContent;
  const nextIndex=()=>rows().reduce((next,e)=>Math.max(next,bound(e.dataset.esRepeatRow,0)+1),1);
  let active=true,serial=nextIndex();
  const fields=e=>[...e.querySelectorAll('input:not([type=hidden]),select,textarea,button,[tabindex]')].filter(x=>!x.disabled&&!x.hidden&&x.tabIndex>=0&&x.getClientRects().length);
  const firstField=e=>fields(e).find(x=>x.matches('input,select,textarea'))??fields(e)[0];
  function announce(message){if(status&&message){status.textContent=message.replaceAll('{count}',String(rows().length));status.hidden=false;}}
  function refresh(){
   const count=rows().length;add.setAttribute('aria-disabled',String(add.disabled||count>=max));add.hidden=false;
   for(const row of rows()){
    for(const button of row.querySelectorAll('button[type=button][data-es-repeat-remove]')){
      if(button.closest('[data-es-repeat]')!==root||button.closest('[data-es-repeat-row]')!==row)continue;
      initial(button,['hidden','aria-disabled']);button.hidden=false;button.setAttribute('aria-disabled',String(button.disabled||count<=min));
    }
   }
  }
  function clone(){
   // Application code may have inserted rows since init, including fields without IDs.
   // Advance past those indices too while keeping our own sequence monotonic.
   serial=Math.max(serial,nextIndex());
   const row=template.content.firstElementChild.cloneNode(true),attrs=['id','name','for','aria-labelledby','aria-describedby','aria-controls','list'];
   for(let tries=0;tries<100;tries++){
    const index=serial++,nodes=[row,...row.querySelectorAll('*')];if(!Number.isSafeInteger(index))return null;
    const ids=nodes.filter(e=>e.id).map(e=>e.id.replaceAll('__INDEX__',String(index)));
    if(ids.length!==new Set(ids).size)return null;
    if(ids.some(id=>document.getElementById(id)))continue;
    for(const el of nodes)for(const attr of attrs)if(el.hasAttribute(attr))el.setAttribute(attr,el.getAttribute(attr).replaceAll('__INDEX__',String(index)));
    row.dataset.esRepeatRow=String(index);return row;
   }return null;
  }
  function addRow(){
    if(!active||add.disabled||rows().length>=max)return;
    const row=clone();if(!row)return;
    list.append(row);refresh();firstField(row)?.focus();announce(status?.dataset.esRepeatAdded);
    root.dispatchEvent(new CustomEvent('enderstyle:repeat-add',{bubbles:true,detail:{row,index:row.dataset.esRepeatRow}}));
  }
  function removeRow(button){
   const row=button.closest('[data-es-repeat-row]'),all=rows(),index=all.indexOf(row);
   if(index<0||button.disabled||all.length<=min)return;
   const next=all[index+1]??all[index-1],hadFocus=row.contains(document.activeElement);
   row.remove();for(const el of saved.keys())if(row.contains(el))saved.delete(el);refresh();if(hadFocus)(next&&firstField(next)||add).focus();announce(status?.dataset.esRepeatRemoved);
   root.dispatchEvent(new CustomEvent('enderstyle:repeat-remove',{bubbles:true,detail:{row,index:row.dataset.esRepeatRow}}));
  }
  function click(e){if(e.defaultPrevented||!(e.target instanceof Element))return;const b=e.target.closest('button[type=button][data-es-repeat-remove]');if(!b||b.closest('[data-es-repeat]')!==root)return;removeRow(b);}
  // Native form reset resets values of current rows; it deliberately does not destroy or recreate rows.
  add.addEventListener('click',addRow);list.addEventListener('click',click);root.setAttribute('data-es-repeat-ready','');if(status)status.hidden=false;if(list.id)add.setAttribute('aria-controls',list.id);refresh();
  const dispose=()=>{if(!active)return;active=false;add.removeEventListener('click',addRow);list.removeEventListener('click',click);for(const [el,attrs] of saved)for(const [k,v] of attrs)v===null?el.removeAttribute(k):el.setAttribute(k,v);if(status)status.textContent=oldStatus;roots.delete(root);};
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.repeater=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-repeat]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.repeater;
export default api;
export const init = api.init;
