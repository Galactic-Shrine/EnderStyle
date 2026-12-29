/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.dialog) return;
  const initialized = new WeakMap();
  function init(button) {
    if (!(button instanceof HTMLButtonElement)) throw new TypeError('Expected dialog opener button.');
    if (initialized.has(button)) return initialized.get(button);
    const dialog = document.getElementById(button.dataset.esDialogOpen ?? '');
    if (typeof HTMLDialogElement === 'undefined' || !(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== 'function') return () => {};
    const open = () => {
      if (dialog.open || button.disabled) return;
      dialog.showModal();
      const restore = () => { if (button.isConnected && !button.hidden && !button.disabled) button.focus({preventScroll:true}); };
      dialog.addEventListener('close',restore,{once:true});
    };
    const shortcut=button.dataset.esDialogShortcut === 'Alt+S';
    const scope=button.closest('nav') ?? button;
    const onShortcut=event=>{
      if(event.defaultPrevented||event.repeat||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||(event.code!=='KeyS'&&event.key.toLowerCase()!=='s'))return;
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
      if(button.hidden||button.disabled||!button.getClientRects().length||document.querySelector('dialog[open]'))return;
      event.preventDefault();open();
    };
    if(shortcut){button.setAttribute('aria-keyshortcuts','Alt+S');scope.addEventListener('keydown',onShortcut);}
    button.addEventListener('click',open); button.hidden = false;
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
    const dispose = () => {button.removeEventListener('click',open);if(shortcut){scope.removeEventListener('keydown',onShortcut);button.removeAttribute('aria-keyshortcuts');}button.hidden=true;initialized.delete(button);};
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
