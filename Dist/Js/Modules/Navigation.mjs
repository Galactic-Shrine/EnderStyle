/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.navigation) return;
  const initialized = new WeakMap();
  function init(nav, breakpoint = '(max-width: 47.999rem)') {
    if (!(nav instanceof Element)) throw new TypeError('Expected navigation Element.');
    if (initialized.has(nav)) return initialized.get(nav);
    const toggle = nav.querySelector('button[data-es-nav-toggle]');
    const id = toggle?.getAttribute('aria-controls');
    const panel = id ? document.getElementById(id) : null;
    if (!toggle || !panel || !nav.contains(panel)) return () => {};
    const small = matchMedia(breakpoint);
    const doc=nav.ownerDocument;
    const original=[[toggle,'hidden',toggle.getAttribute('hidden')],[toggle,'aria-expanded',toggle.getAttribute('aria-expanded')],[panel,'hidden',panel.getAttribute('hidden')]];
    const firstFocusable=()=>[...panel.querySelectorAll('a[href],button,summary,input:not([type=hidden]),select,textarea,[tabindex]')].find(e=>e.tabIndex>=0&&!e.matches(':disabled')&&!e.closest('[hidden],[inert],[aria-disabled="true"]')&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible');
    let open = false,active=true;
    function apply() {
      if(!active)return;
      const wasFocused = panel.contains(doc.activeElement);
      const toggleFocused = doc.activeElement === toggle;
      toggle.hidden = !small.matches;
      panel.hidden = small.matches && !open;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
      if (panel.hidden && wasFocused&&!toggle.matches(':disabled')) toggle.focus();
      if (active&&toggle.hidden&&toggleFocused) firstFocusable()?.focus();
    }
    function click() { if (active&&small.matches&&!toggle.matches(':disabled')) { open = !open; apply(); } }
    function keydown(event) {
      if (active&&!event.defaultPrevented&&event.key === 'Escape' && small.matches && open) { const before=doc.activeElement;event.preventDefault(); open = false; apply(); if(active&&(doc.activeElement===before||doc.activeElement===doc.body||doc.activeElement===doc.documentElement)&&!toggle.matches(':disabled'))toggle.focus(); }
    }
    function resize() { if(active){open = false; apply();} }
    toggle.addEventListener('click',click); nav.addEventListener('keydown',keydown); small.addEventListener('change',resize);
    const dispose = () => {
      if(!active)return;active=false;
      toggle.removeEventListener('click',click); nav.removeEventListener('keydown',keydown); small.removeEventListener('change',resize);
      original.forEach(([e,n,v])=>v===null?e.removeAttribute(n):e.setAttribute(n,v));initialized.delete(nav);
    };
    initialized.set(nav,dispose); apply(); return dispose;
  }
  ns.navigation = Object.freeze({init});
  const boot = () => document.querySelectorAll('[data-es-nav]').forEach(nav=>init(nav));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
;
const api = globalThis.EnderStyle.navigation;
export default api;
export const init = api.init;
