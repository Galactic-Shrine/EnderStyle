/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.spoiler)return;const initialized=new WeakMap();
function init(details){if(!(details instanceof HTMLDetailsElement))return ()=>{};if(initialized.has(details))return initialized.get(details);const content=details.querySelector(':scope > [data-es-spoiler-content]');if(!content||!('inert' in content))return ()=>{};
 const oldInert=content.inert,oldAria=content.getAttribute('aria-hidden');const sync=()=>{content.inert=!details.open;if(details.open)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden','true');};sync();details.dataset.esSpoilerReady='';details.addEventListener('toggle',sync);
 const dispose=()=>{details.removeEventListener('toggle',sync);delete details.dataset.esSpoilerReady;content.inert=oldInert;if(oldAria===null)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden',oldAria);initialized.delete(details);};initialized.set(details,dispose);return dispose;
}
 ns.spoiler=Object.freeze({init});const boot=()=>document.querySelectorAll('details[data-es-spoiler]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
const api = globalThis.EnderStyle.spoiler;
export default api;
export const init = api.init;
