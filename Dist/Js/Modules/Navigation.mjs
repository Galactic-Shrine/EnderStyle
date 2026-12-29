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
    let open = false;
    function apply() {
      const wasFocused = panel.contains(document.activeElement);
      const toggleFocused = document.activeElement === toggle;
      toggle.hidden = !small.matches;
      panel.hidden = small.matches && !open;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
      if (panel.hidden && wasFocused) toggle.focus();
      if (toggle.hidden && toggleFocused) panel.querySelector('a[href],button:not(:disabled)')?.focus();
    }
    function click() { if (small.matches) { open = !open; apply(); } }
    function keydown(event) {
      if (event.key === 'Escape' && small.matches && open) { event.preventDefault(); open = false; apply(); toggle.focus(); }
    }
    function resize() { open = false; apply(); }
    toggle.addEventListener('click',click); nav.addEventListener('keydown',keydown); small.addEventListener('change',resize);
    const dispose = () => {
      toggle.removeEventListener('click',click); nav.removeEventListener('keydown',keydown); small.removeEventListener('change',resize);
      toggle.hidden = true; panel.hidden = false; toggle.setAttribute('aria-expanded','true'); initialized.delete(nav);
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
