/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.dropdown) return;
  const initialized = new WeakMap();
  function init(root) {
    if (!(root instanceof HTMLDetailsElement)) throw new TypeError('Expected details element.');
    if (initialized.has(root)) return initialized.get(root);
    const trigger = root.querySelector(':scope > summary');
    const panel = root.querySelector(':scope > .es-dropdown__panel');
    if (!trigger || !panel) return () => {};
    function place() {
      if (!root.open) return;
      root.style.removeProperty('--es-dropdown-shift');
      root.style.removeProperty('--es-dropdown-max');
      root.removeAttribute('data-es-dropdown-placement');
      if (getComputedStyle(panel).position !== 'absolute') return;
      const bounds = root.getBoundingClientRect();
      const below = Math.max(0, innerHeight - bounds.bottom - 12);
      const above = Math.max(0, bounds.top - 12);
      const height = panel.scrollHeight + 2;
      if (height > below && above > below) root.dataset.esDropdownPlacement = 'above';
      const available = root.dataset.esDropdownPlacement === 'above' ? above : below;
      root.style.setProperty('--es-dropdown-max', Math.max(24, Math.min(available, 448)) + 'px');
      const menu = panel.getBoundingClientRect();
      const shift = Math.min(0, innerWidth - 8 - menu.right) + Math.max(0,8 - menu.left);
      root.style.setProperty('--es-dropdown-shift', shift + 'px');
    }
    function sync() {
      if (root.open) {
        document.querySelectorAll('details[data-es-dropdown][open]').forEach(other=>{
          if(other !== root && !other.contains(root) && !root.contains(other)) other.open=false;
        });
        place();
      }
    }
    function closeOutside(event) {
      if (root.open && !root.contains(event.target)) root.open = false;
    }
    function keydown(event) {
      if (event.key === 'Escape' && root.open) {
        event.preventDefault(); event.stopPropagation(); root.open = false; trigger.focus();
      }
    }
    root.setAttribute('data-es-dropdown-ready','');
    root.addEventListener('toggle',sync);
    root.addEventListener('keydown',keydown);
    document.addEventListener('click',closeOutside);
    window.addEventListener('resize',place);
    window.addEventListener('scroll',place,{capture:true,passive:true});
    const dispose = () => {
      root.removeEventListener('toggle',sync);root.removeEventListener('keydown',keydown);
      document.removeEventListener('click',closeOutside);
      window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);
      root.removeAttribute('data-es-dropdown-ready');root.removeAttribute('data-es-dropdown-placement');
      root.style.removeProperty('--es-dropdown-shift');root.style.removeProperty('--es-dropdown-max');
      initialized.delete(root);
    };
    initialized.set(root,dispose);sync();return dispose;
  }
  ns.dropdown = Object.freeze({init});
  const boot=()=>document.querySelectorAll('details[data-es-dropdown]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
