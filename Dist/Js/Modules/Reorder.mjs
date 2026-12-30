/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.reorder)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected reorder root.');
    if(roots.has(root))return roots.get(root);
    const owned=e=>e.closest('[data-es-reorder]')===root;
    const list=[...root.querySelectorAll('[data-es-reorder-list]')].find(owned),status=[...root.querySelectorAll('[data-es-reorder-status]')].find(owned);
    if(!list)return()=>{};
    const previous=new Map(),initialStatus=status?.textContent;
    let active=true;
    const rows=()=>[...list.children].filter(e=>e.matches('[data-es-reorder-item]')&&owned(e));
    const ownRow=(row,selector)=>[...row.querySelectorAll(selector)].find(e=>owned(e)&&e.closest('[data-es-reorder-item]')===row);
    const label=row=>ownRow(row,'[data-es-reorder-label]')?.textContent?.trim()||row.dataset.esReorderItem||row.id;
    function button(row,dir){return ownRow(row,'button[type=button][data-es-reorder-'+dir+']');}
    function remember(e){if(e&&!previous.has(e))previous.set(e,{hidden:e.hidden,disabled:e.disabled,text:e.textContent});}
    function canMove(row,dir){
      const all=rows(),i=all.indexOf(row),other=all[i+dir];
      return i>=0&&!!other&&!row.hidden&&!other.hidden&&!row.hasAttribute('data-es-reorder-fixed')&&!other.hasAttribute('data-es-reorder-fixed')&&
        (dir<0?row.previousElementSibling:row.nextElementSibling)===other;
    }
    function refresh(){
      if(!active)return;
      const all=rows();
      all.forEach((row,i)=>{
        const pos=ownRow(row,'[data-es-reorder-position]');
        if(pos){remember(pos);pos.textContent=String(i+1);pos.hidden=false;}
        for(const [name,dir] of [['up',-1],['down',1]]){
          const b=button(row,name);
          if(b){remember(b);b.hidden=false;b.disabled=previous.get(b).disabled||!canMove(row,dir);}
        }
      });
    }
    function move(row,dir,from){
      if(!canMove(row,dir))return false;
      const other=dir<0?row.previousElementSibling:row.nextElementSibling;
      const doc=root.ownerDocument,focus=doc.activeElement;
      const moving=dir<0?row:other,before=dir<0?other:row;
      if(list.isConnected&&typeof list.moveBefore==='function')list.moveBefore(moving,before);
      else list.insertBefore(moving,before);
      if(!active)return true;
      refresh();
      const all=rows(),index=all.indexOf(row),current=doc.activeElement;
      if(from&&row.contains(focus)&&(current===focus||current===doc.body||current===doc.documentElement)){
        if(focus.matches(':disabled')){const alternative=button(row,dir<0?'down':'up');(alternative&&!alternative.matches(':disabled')?alternative:row).focus({preventScroll:true});}
        else focus.focus({preventScroll:true});
      }
      if(status)status.textContent=(status.dataset.esReorderMessage??'{label} — {position} / {total}').replace(/\{(label|position|total)\}/g,(_,k)=>({label:label(row),position:index+1,total:all.length})[k]);
      root.dispatchEvent(new CustomEvent('es:reorder-change',{bubbles:true,detail:{order:all.map(e=>e.dataset.esReorderItem||e.id),index,item:row}}));
      return true;
    }
    function click(event){
      const b=event.target.closest('button[type=button][data-es-reorder-up],button[type=button][data-es-reorder-down]');
      if(!b||!owned(b)||b.matches(':disabled'))return;
      const row=b.closest('[data-es-reorder-item]');if(!row||row.parentElement!==list)return;
      move(row,b.hasAttribute('data-es-reorder-up')?-1:1,b);
    }
    function key(event){
      if(event.defaultPrevented||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!['ArrowUp','ArrowDown'].includes(event.key))return;
      if(event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])'))return;
      const row=event.target.closest('[data-es-reorder-item]');
      if(row&&row.parentElement===list&&owned(row)){const dir=event.key==='ArrowUp'?-1:1,control=button(row,dir<0?'up':'down');if(!control?.matches(':disabled')&&move(row,dir,event.target))event.preventDefault();}
    }
    root.addEventListener('click',click);root.addEventListener('keydown',key);refresh();
    const dispose=()=>{
      if(!active)return;active=false;root.removeEventListener('click',click);root.removeEventListener('keydown',key);
      previous.forEach((v,e)=>{e.hidden=v.hidden;if(e instanceof HTMLButtonElement)e.disabled=v.disabled;else e.textContent=v.text;});
      if(status)status.textContent=initialStatus;roots.delete(root);
    };
    dispose.refresh=refresh;roots.set(root,dispose);return dispose;
  }
  ns.reorder=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-reorder]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.reorder;
export default api;
export const init = api.init;
