/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.drawer)return;
  const initialized=new WeakMap(), states=new WeakMap(), active=new Set();
  function unlock(dialog){
    active.delete(dialog);
    if(!active.size)document.documentElement.removeAttribute('data-es-drawer-lock');
  }
  function state(dialog){
    if(states.has(dialog))return states.get(dialog);
    let opener=null,startedOutside=false;
    const controls=new Set();
    function outside(e){const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);}
    function pointer(e){startedOutside=outside(e);}
    function click(e){if(dialog.dataset.esDrawerDismiss==='outside'&&startedOutside&&outside(e))dialog.close();startedOutside=false;}
    function closed(){
      unlock(dialog);controls.forEach(b=>b.setAttribute('aria-expanded','false'));
      if(opener?.isConnected&&!opener.hidden&&!opener.disabled)opener.focus({preventScroll:true});
      opener=null;
    }
    dialog.addEventListener('pointerdown',pointer);dialog.addEventListener('click',click);dialog.addEventListener('close',closed);
    const value={controls,open(button){
      if(dialog.open||button.disabled)return;
      opener=button;dialog.showModal();active.add(dialog);document.documentElement.setAttribute('data-es-drawer-lock','');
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
