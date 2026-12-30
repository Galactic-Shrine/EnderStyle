/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.clipboard)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected clipboard root.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].find(e=>e.closest('[data-es-copy]')===root);
    const source=own('[data-es-copy-source]'),button=own('button[type=button][data-es-copy-button]'),status=own('[data-es-copy-status]');
    if(!source||!button||!status)return()=>{};
    const textInput=e=>e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement&&['text','search','url','email','tel'].includes(e.type);
    const belongs=element=>root.contains(element)&&element.closest('[data-es-copy]')===root;
    const allowed=()=>belongs(source)&&!(source instanceof HTMLInputElement&&!textInput(source))&&!source.matches(':disabled')&&!source.closest('[hidden],[inert]');
    if(!allowed())return()=>{};
    const oldHidden=button.hidden,oldBusy=button.getAttribute('aria-busy'),oldState=root.getAttribute('data-es-copy-state'),oldStatus=status.textContent;
    let active=true,busy=false;
    const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
    function announce(state){
      if(!active)return;
      root.dataset.esCopyState=state;
      status.textContent=root.getAttribute('data-es-copy-'+state)??'';
    }
    function select(previousFocus){
      if(!active||!allowed()||document.activeElement!==previousFocus)return false;
      if(textInput(source)){
        try{
          source.focus();
          // Focus handlers may destroy the enhancement or deliberately choose
          // another control. Never select through that old callback.
          if(!active||!allowed()||document.activeElement!==source)return false;
          source.select();return true;
        }catch{return false;}
      }
      const selection=source.ownerDocument.getSelection();
      if(!selection)return false;
      try{
        const range=source.ownerDocument.createRange();range.selectNodeContents(source);
        selection.removeAllRanges();selection.addRange(range);
        return true;
      }catch{return false;}
    }
    async function copy(){
      if(!active||busy||!belongs(button)||button.matches(':disabled,[aria-disabled=true]')||button.closest('[hidden],[inert]'))return;
      if(!allowed()){announce('error');return;}
      const text=textInput(source)?source.value:source.textContent,previousFocus=document.activeElement;
      busy=true;button.setAttribute('aria-busy','true');
      try{
        if(globalThis.isSecureContext&&navigator.clipboard?.writeText){
          try{await navigator.clipboard.writeText(text);if(active)announce('success');return;}catch{}
        }
        // Never execute deprecated clipboard commands; offer manual copying instead.
        if(active)announce(select(previousFocus)?'fallback':'error');
      }finally{
        busy=false;if(active)restore(button,'aria-busy',oldBusy);
      }
    }
    button.hidden=false;button.addEventListener('click',copy);
    const dispose=()=>{
      if(!active)return;active=false;
      button.removeEventListener('click',copy);button.hidden=oldHidden;
      restore(button,'aria-busy',oldBusy);restore(root,'data-es-copy-state',oldState);
      status.textContent=oldStatus;roots.delete(root);
    };
    roots.set(root,dispose);return dispose;
  }
  ns.clipboard=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-copy]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.clipboard;
export default api;
export const init = api.init;
