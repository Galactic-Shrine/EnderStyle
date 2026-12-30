/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.spoiler)return;const initialized=new WeakMap();
function init(details){if(!(details instanceof HTMLDetailsElement))return ()=>{};if(initialized.has(details))return initialized.get(details);const content=details.querySelector(':scope > [data-es-spoiler-content]');if(!content||!('inert' in content))return ()=>{};
 const oldInert=content.inert,oldAria=content.getAttribute('aria-hidden'),oldReady=details.getAttribute('data-es-spoiler-ready');let active=true;const sync=()=>{if(!active)return;content.inert=!details.open;if(details.open)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden','true');};sync();details.dataset.esSpoilerReady='';details.addEventListener('toggle',sync);
 const dispose=()=>{if(!active)return;active=false;details.removeEventListener('toggle',sync);if(oldReady===null)details.removeAttribute('data-es-spoiler-ready');else details.setAttribute('data-es-spoiler-ready',oldReady);content.inert=oldInert;if(oldAria===null)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden',oldAria);initialized.delete(details);};initialized.set(details,dispose);return dispose;
}
 ns.spoiler=Object.freeze({init});const boot=()=>document.querySelectorAll('details[data-es-spoiler]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
const api = globalThis.EnderStyle.spoiler;
export default api;
export const init = api.init;
