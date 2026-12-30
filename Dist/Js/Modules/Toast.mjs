/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.toast)return;
  const initialized=new WeakMap();
  function init(toast){
    if(!(toast instanceof HTMLElement))throw new TypeError('Expected toast element.');
    if(initialized.has(toast))return initialized.get(toast).dispose;
    const message=toast.querySelector('[data-es-toast-message]');
    const live=document.getElementById(toast.dataset.esToastLive??'');
    const duration=Math.max(5000,Number(toast.dataset.esToastDuration)||0);
    const auto=Number(toast.dataset.esToastDuration)>0;
    const buttons=Array.from(document.querySelectorAll('button[data-es-toast-show]')).filter(button=>toast.id&&button.dataset.esToastShow===toast.id);
    const buttonStates=buttons.map(button=>[button,button.hidden,button.getAttribute('aria-controls')]),initialHidden=toast.hidden;
    buttons.forEach(button=>{button.hidden=false;button.setAttribute('aria-controls',toast.id);});
    let timer,frame,remaining=duration,started=0,trigger=null,hover=false,focus=false,active=true;
    const cancelAnnouncement=()=>{if(frame!==undefined){cancelAnimationFrame(frame);frame=undefined;}};
    const stop=()=>{if(timer!==undefined){clearTimeout(timer);timer=undefined;remaining=Math.max(0,remaining-(Date.now()-started));}};
    const schedule=()=>{if(active&&auto&&!hover&&!focus&&!toast.hidden){stop();started=Date.now();timer=setTimeout(close,remaining);}};
    function close(){
      if(!active)return;
      stop();cancelAnnouncement();
      const destination=toast.contains(document.activeElement)&&trigger?.isConnected&&!trigger.closest('[hidden],[inert]')&&!trigger.matches(':disabled')?trigger:null;
      toast.hidden=true;hover=false;focus=false;trigger=null;
      destination?.focus({preventScroll:true});
    }
    function show(source){
      if(!active)return;
      stop();cancelAnnouncement();trigger=source instanceof HTMLElement?source:document.activeElement instanceof HTMLElement&&!toast.contains(document.activeElement)?document.activeElement:null;remaining=duration;
      toast.hidden=false;
      // Hiding a hovered toast need not dispatch a pointerleave event.
      hover=toast.matches(':hover');focus=toast.contains(document.activeElement);
      if(live&&message){live.textContent='';frame=requestAnimationFrame(()=>{frame=undefined;if(active&&!toast.hidden&&live.isConnected)live.textContent=message.textContent;});}
      schedule();
    }
    const click=e=>{
      const button=e.target instanceof Element?e.target.closest('button'):null;
      if(!button)return;
      if(toast.id&&button.dataset.esToastShow===toast.id){show(button);}
      else if(toast.contains(button)&&button.hasAttribute('data-es-toast-close'))close();
    };
    const enter=()=>{hover=true;stop();},leave=()=>{hover=false;schedule();};
    const focusIn=()=>{focus=true;stop();},focusOut=e=>{if(!toast.contains(e.relatedTarget)){focus=false;schedule();}};
    document.addEventListener('click',click);
    toast.addEventListener('pointerenter',enter);toast.addEventListener('pointerleave',leave);
    toast.addEventListener('focusin',focusIn);toast.addEventListener('focusout',focusOut);
    const dispose=()=>{if(!active)return;active=false;stop();cancelAnnouncement();toast.hidden=initialHidden;for(const [button,hidden,controls] of buttonStates){button.hidden=hidden;controls===null?button.removeAttribute("aria-controls"):button.setAttribute("aria-controls",controls);}document.removeEventListener('click',click);toast.removeEventListener('pointerenter',enter);toast.removeEventListener('pointerleave',leave);toast.removeEventListener('focusin',focusIn);toast.removeEventListener('focusout',focusOut);initialized.delete(toast);};
    initialized.set(toast,{dispose,show,close});return dispose;
  }
  function show(toast,source){init(toast);initialized.get(toast).show(source);}
  function close(toast){init(toast);initialized.get(toast).close();}
  ns.toast=Object.freeze({init,show,close});
  const boot=()=>document.querySelectorAll('[data-es-toast]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.toast;
export default api;
export const init = api.init;
export const show = api.show;
export const close = api.close;
