/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.drawer)return;
  const initialized=new WeakMap(), states=new WeakMap(), active=new Set();
  let removalObserver=null;
  function unlock(dialog){
    active.delete(dialog);
    if(!active.size){document.documentElement.removeAttribute('data-es-drawer-lock');removalObserver?.disconnect();removalObserver=null;}
  }
  function lock(dialog){
    active.add(dialog);document.documentElement.setAttribute('data-es-drawer-lock','');
    // A framework host may unmount a dialog without invoking close().
    if(!removalObserver){
      removalObserver=new MutationObserver(()=>{
        for(const panel of [...active])if(!panel.isConnected){
          if(panel.open)panel.close();
          states.get(panel)?.closed();
        }
      });
      removalObserver.observe(document.documentElement,{childList:true,subtree:true});
    }
  }
  function state(dialog){
    if(states.has(dialog))return states.get(dialog);
    let opener=null,startedOutside=false;
    const controls=new Set();
    function outside(e){const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);}
    function pointer(e){startedOutside=outside(e);}
    function click(e){if(dialog.dataset.esDrawerDismiss==='outside'&&startedOutside&&outside(e))dialog.close();startedOutside=false;}
    function closed(){
      // Ignore a queued close event if this dialog was already reopened.
      if(dialog.open&&dialog.isConnected)return;
      unlock(dialog);controls.forEach(b=>b.setAttribute('aria-expanded','false'));
      const focused=document.activeElement;
      if(opener?.isConnected&&!opener.hidden&&!opener.disabled&&(!focused||focused===document.body||focused===document.documentElement||dialog.contains(focused)))opener.focus({preventScroll:true});
      opener=null;startedOutside=false;
    }
    dialog.addEventListener('pointerdown',pointer);dialog.addEventListener('click',click);dialog.addEventListener('close',closed);
    const value={controls,closed,open(button){
      if(dialog.open||button.disabled||!dialog.isConnected)return;
      opener=button;startedOutside=false;dialog.showModal();lock(dialog);
      controls.forEach(b=>b.setAttribute('aria-expanded','true'));
    },remove(){
      if(controls.size)return;
      if(dialog.open)dialog.close();
      unlock(dialog);dialog.removeEventListener('pointerdown',pointer);dialog.removeEventListener('click',click);dialog.removeEventListener('close',closed);states.delete(dialog);
    }};
    states.set(dialog,value);return value;
  }
  function init(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected drawer opener button.');
    if(initialized.has(button))return initialized.get(button);
    const dialog=document.getElementById(button.dataset.esDrawerOpen??'');
    if(typeof HTMLDialogElement==='undefined'||!(dialog instanceof HTMLDialogElement)||!dialog.classList.contains('es-drawer')||typeof dialog.showModal!=='function')return()=>{};
    const s=state(dialog);s.controls.add(button);
    const open=()=>s.open(button);
    button.hidden=false;button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.setAttribute('aria-expanded',String(dialog.open));button.addEventListener('click',open);
    const dispose=()=>{button.removeEventListener('click',open);button.hidden=true;button.setAttribute('aria-expanded','false');s.controls.delete(button);s.remove();initialized.delete(button);};
    initialized.set(button,dispose);return dispose;
  }
  ns.drawer=Object.freeze({init});
  const boot=()=>document.querySelectorAll('button[data-es-drawer-open]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.drawer;
export default api;
export const init = api.init;
