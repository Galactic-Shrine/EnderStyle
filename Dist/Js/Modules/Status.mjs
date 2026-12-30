/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.status)return;
  const initialized=new WeakMap();

  // Live regions must already be in the DOM. Treat message strictly as text.
  function announce(region,message){
    if(!(region instanceof Element)||!region.isConnected||typeof message!=='string')return false;
    const role=region.getAttribute('role');
    if(!['status','alert','log'].includes(role)&&!['polite','assertive'].includes(region.getAttribute('aria-live')))return false;
    if(region.closest('[hidden]'))return false;
    region.textContent=message;
    return true;
  }
  function focusable(element){
    if(!(element instanceof HTMLElement)||!element.isConnected||element.closest('[hidden],[inert]')||element.matches(':disabled'))return false;
    return element.hasAttribute('tabindex')||element.tabIndex>=0;
  }
  function connect(button,handler,target){
    if(initialized.has(button))return initialized.get(button);
    const previousHidden=button.hidden,priorControls=button.getAttribute('aria-controls');
    button.hidden=false;
    button.setAttribute('aria-controls',target.id);
    const isCurrent=()=>initialized.get(button)===dispose;
    const invoke=()=>{if(isCurrent())handler(isCurrent);};
    const dispose=()=>{
      if(!isCurrent())return;
      button.removeEventListener('click',invoke);
      button.hidden=previousHidden;
      priorControls===null?button.removeAttribute('aria-controls'):button.setAttribute('aria-controls',priorControls);
      initialized.delete(button);
    };
    initialized.set(button,dispose);button.addEventListener('click',invoke);return dispose;
  }
  function initDismiss(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected dismiss button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esDismiss??'');
    const destination=document.getElementById(button.dataset.esFocusReturn??'');
    // Keep an alert available if a reliable focus destination was not supplied.
    if(!target||!target.hasAttribute('data-es-dismissible')||!target.contains(button)||!destination||target.contains(destination))return ()=>{};
    return connect(button,isCurrent=>{
      if(!focusable(destination))return;
      destination.focus({preventScroll:true});
      // Focus handlers may dispose or replace this enhancement synchronously.
      if(!isCurrent()||document.activeElement!==destination)return;
      target.hidden=true;
    },target);
  }
  function initShow(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected show button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esShow??'');
    if(!target||!target.hasAttribute('data-es-dismissible')||target.contains(button))return ()=>{};
    return connect(button,()=>{target.hidden=false;},target);
  }
  function initAnnounce(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected announcement button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esAnnounce??'');
    const msg=button.getAttribute('data-es-message');
    if(!target||msg===null)return ()=>{};
    const role=target.getAttribute('role');
    if(!['status','alert','log'].includes(role)&&!['polite','assertive'].includes(target.getAttribute('aria-live')))return ()=>{};
    return connect(button,()=>announce(target,msg),target);
  }
  ns.status=Object.freeze({announce,initDismiss,initShow,initAnnounce});
  const boot=()=>{
    document.querySelectorAll('button[data-es-dismiss]').forEach(initDismiss);
    document.querySelectorAll('button[data-es-show]').forEach(initShow);
    document.querySelectorAll('button[data-es-announce]').forEach(initAnnounce);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
;
const api = globalThis.EnderStyle.status;
export default api;
export const announce = api.announce;
export const initDismiss = api.initDismiss;
export const initShow = api.initShow;
export const initAnnounce = api.initAnnounce;
