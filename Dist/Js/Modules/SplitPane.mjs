/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.splitpane)return;
  const initialized=new WeakMap();
  const number=(root,name,fallback)=>{const raw=root.getAttribute(name);if(raw===null||raw.trim()==='')return fallback;const value=Number(raw);return Number.isFinite(value)?value:fallback;};
  const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected split pane.');
    if(initialized.has(root))return initialized.get(root);
    const panes=[...root.querySelectorAll(':scope > [data-es-split-pane]')],handle=root.querySelector(':scope > [data-es-split-handle]');
    const axis=root.getAttribute('data-es-split-axis')??'horizontal';
    if(panes.length!==2||!(handle instanceof HTMLElement)||!['horizontal','vertical'].includes(axis)||
      !(handle.getAttribute('aria-label')?.trim()||handle.getAttribute('aria-labelledby')?.trim()))return()=>{};
    const vertical=axis==='vertical';
    let min=Math.max(0,Math.min(100,number(root,'data-es-split-min',20)));
    let max=Math.max(0,Math.min(100,number(root,'data-es-split-max',80)));
    if(min>=max){min=20;max=80;}
    const step=Math.max(.1,Math.min(100,number(root,'data-es-split-step',5)));
    const attributes=['role','tabindex','aria-orientation','aria-valuemin','aria-valuemax','aria-valuenow','aria-controls','hidden'];
    const previous=attributes.map(n=>[n,handle.getAttribute(n)]);
    const oldReady=root.getAttribute('data-es-split-ready'),oldRatio=root.style.getPropertyValue('--es-split-ratio'),oldPriority=root.style.getPropertyPriority('--es-split-ratio');
    const oldDragging=root.getAttribute('data-es-split-dragging');
    let value,pointer=null,offset=0,active=true;
    const clamp=v=>Math.min(max,Math.max(min,v));
    function set(next,notify=true){
      if(!active||!Number.isFinite(next))return;
      const updated=clamp(Math.round(clamp(next)*100)/100);
      if(updated===value)return;
      value=updated;root.style.setProperty('--es-split-ratio',String(value/100));
      handle.setAttribute('aria-valuenow',String(value));
      if(notify)root.dispatchEvent(new CustomEvent('enderstyle:split',{bubbles:true,detail:{value,axis}}));
    }
    const rtl=()=>!vertical&&getComputedStyle(root).direction==='rtl';
    function key(event){
      let next=value;
      if(event.key==='Home')next=min;else if(event.key==='End')next=max;
      else {
        const increment=event.shiftKey?step*2:step;
        if(vertical&&event.key==='ArrowDown')next+=increment;
        else if(vertical&&event.key==='ArrowUp')next-=increment;
        else if(!vertical&&event.key==='ArrowRight')next+=rtl()?-increment:increment;
        else if(!vertical&&event.key==='ArrowLeft')next+=rtl()?increment:-increment;
        else return;
      }
      event.preventDefault();set(next);
    }
    const coordinate=event=>vertical?event.clientY:event.clientX;
    function down(event){
      if(!active||pointer!==null||event.button!==0||event.isPrimary===false)return;
      event.preventDefault();handle.focus({preventScroll:true});
      // A focus listener may have disposed/replaced this instance synchronously.
      if(!active||handle.parentElement!==root||!handle.isConnected)return;
      const rect=handle.getBoundingClientRect();offset=coordinate(event)-(vertical?rect.top+rect.height/2:rect.left+rect.width/2);
      pointer=event.pointerId;root.setAttribute('data-es-split-dragging','');
      try{handle.setPointerCapture(pointer);}catch{pointer=null;restore(root,'data-es-split-dragging',oldDragging);}
    }
    function move(event){
      if(event.pointerId!==pointer)return;
      const rect=root.getBoundingClientRect(),hr=handle.getBoundingClientRect();
      const available=vertical?root.clientHeight-hr.height:root.clientWidth-hr.width;
      if(available<=0)return;
      let distance=coordinate(event)-offset-(vertical?rect.top+root.clientTop:rect.left+root.clientLeft);
      if(rtl())distance=root.clientWidth-distance;
      set((distance-(vertical?hr.height:hr.width)/2)/available*100);
    }
    function stop(event){
      if(pointer===null||(event&&event.pointerId!==pointer))return;
      const id=pointer;pointer=null;restore(root,'data-es-split-dragging',oldDragging);
      try{if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);}catch{}
    }
    handle.hidden=false;handle.setAttribute('role','separator');handle.tabIndex=0;
    handle.setAttribute('aria-orientation',vertical?'horizontal':'vertical');
    handle.setAttribute('aria-valuemin',String(min));handle.setAttribute('aria-valuemax',String(max));
    if(panes[0].id)handle.setAttribute('aria-controls',panes[0].id);
    root.setAttribute('data-es-split-ready','');set(number(root,'data-es-split-initial',50),false);
    handle.addEventListener('keydown',key);handle.addEventListener('pointerdown',down);handle.addEventListener('pointermove',move);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(name,stop);
    const dispose=()=>{
      if(!active)return;stop();active=false;
      handle.removeEventListener('keydown',key);handle.removeEventListener('pointerdown',down);handle.removeEventListener('pointermove',move);
      for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.removeEventListener(name,stop);
      previous.forEach(([n,v])=>restore(handle,n,v));restore(root,'data-es-split-ready',oldReady);restore(root,'data-es-split-dragging',oldDragging);
      if(oldRatio)root.style.setProperty('--es-split-ratio',oldRatio,oldPriority);else root.style.removeProperty('--es-split-ratio');
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.splitpane=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-split]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.splitpane;
export default api;
export const init = api.init;
