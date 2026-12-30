/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.dialog) return;
  const initialized = new WeakMap(), pending = new WeakMap();
  function init(button) {
    if (!(button instanceof HTMLButtonElement)) throw new TypeError('Expected dialog opener button.');
    if (initialized.has(button)) return initialized.get(button);
    const dialog = document.getElementById(button.dataset.esDialogOpen ?? '');
    if (typeof HTMLDialogElement === 'undefined' || !(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== 'function') return () => {};
    const original = ['hidden','aria-controls','aria-haspopup','aria-keyshortcuts'].map(name=>[name,button.getAttribute(name)]);
    const owner = {};
    let active = true;
    const available = () => active && button.isConnected && !button.closest('[hidden],[inert]') && !button.matches(':disabled,[aria-disabled=true]');
    const open = () => {
      if (dialog.open || !available() || !dialog.isConnected) return;
      // A native close event is queued; a previous generation may still be pending.
      pending.get(dialog)?.cancel();
      const cancel = () => {dialog.removeEventListener('close',restore);if(pending.get(dialog)?.restore===restore)pending.delete(dialog);};
      const restore = () => {
        if(dialog.open)return;
        cancel();
        const focused=document.activeElement;
        if(available()&&(!focused||focused===document.body||focused===document.documentElement||dialog.contains(focused)))button.focus({preventScroll:true});
      };
      // showModal synchronously focuses a control; teardown from that callback
      // must be able to cancel the close listener of this generation.
      pending.set(dialog,{owner,restore,cancel});
      dialog.addEventListener('close',restore);
      try{dialog.showModal();}catch(error){cancel();throw error;}
    };
    const shortcut=button.dataset.esDialogShortcut === 'Alt+S';
    const scope=button.closest('nav') ?? button;
    const onShortcut=event=>{
      if(event.defaultPrevented||event.repeat||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||(event.code!=='KeyS'&&event.key.toLowerCase()!=='s'))return;
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])'))return;
      if(!available()||!button.getClientRects().length||document.querySelector('dialog[open]'))return;
      event.preventDefault();open();
    };
    if(shortcut){button.setAttribute('aria-keyshortcuts','Alt+S');scope.addEventListener('keydown',onShortcut);}
    button.addEventListener('click',open); button.hidden = false;
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
    const dispose = () => {
      if(!active)return;
      active=false;
      if(pending.get(dialog)?.owner===owner)pending.get(dialog).cancel();
      button.removeEventListener('click',open);
      if(shortcut)scope.removeEventListener('keydown',onShortcut);
      for(const [name,value] of original)value===null?button.removeAttribute(name):button.setAttribute(name,value);
      initialized.delete(button);
    };
    initialized.set(button,dispose);return dispose;
  }
  ns.dialog = Object.freeze({init});
  const boot=()=>document.querySelectorAll('button[data-es-dialog-open]').forEach(button=>init(button));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
;
const api = globalThis.EnderStyle.dialog;
export default api;
export const init = api.init;
