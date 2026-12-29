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
      root.style.removeProperty('--es-dropdown-shift-y');root.style.removeProperty('--es-dropdown-width');
      root.style.removeProperty('--es-dropdown-max');
      root.removeAttribute('data-es-dropdown-placement');
      if (getComputedStyle(panel).position !== 'absolute') return;
      const bounds = root.getBoundingClientRect();
      const spaces = {below: Math.max(0, innerHeight-bounds.bottom-12), above: Math.max(0,bounds.top-12),
        right: Math.max(0,innerWidth-bounds.right-12), left: Math.max(0,bounds.left-12)};
      const height = Math.min(panel.scrollHeight + 2,448);
      const width = panel.getBoundingClientRect().width;
      const opposite = {below:'above',above:'below',right:'left',left:'right'};
      const preferred = Object.hasOwn(opposite, root.dataset.esDropdownDirection) ? root.dataset.esDropdownDirection : 'below';
      const order = [preferred,opposite[preferred], ...['below','above','right','left'].filter(p=>p!==preferred&&p!==opposite[preferred])];
      const vertical = p => p === 'below' || p === 'above';
      // First fit in design-supplied direction; then its opposite; then perpendicular sides.
      const fixed = root.dataset.esDropdownMode === 'fixed';
      let direction = fixed ? preferred : order.find(p => vertical(p) ? spaces[p]>=height : spaces[p]>=width && innerHeight-16>=height);
      // A long menu still needs a scrollable panel when no full fit exists.
      if (!direction) direction = spaces.below>=spaces.above ? 'below':'above';
      root.dataset.esDropdownPlacement = direction;
      root.style.setProperty('--es-dropdown-max', Math.max(24, Math.min(vertical(direction)?spaces[direction]:innerHeight-16,448))+'px');
      if(fixed && !vertical(direction)) root.style.setProperty('--es-dropdown-width',Math.max(24,spaces[direction])+'px');
      const menu = panel.getBoundingClientRect();
      const shift = fixed && !vertical(direction) ? 0 : Math.min(0, innerWidth-8-menu.right) + Math.max(0,8-menu.left);
      const shiftY = vertical(direction)?0:Math.min(0,innerHeight-8-menu.bottom)+Math.max(0,8-menu.top);
      root.style.setProperty('--es-dropdown-shift', shift+'px');
      root.style.setProperty('--es-dropdown-shift-y',shiftY+'px');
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
      root.style.removeProperty('--es-dropdown-shift');root.style.removeProperty('--es-dropdown-shift-y');root.style.removeProperty('--es-dropdown-width');root.style.removeProperty('--es-dropdown-max');
      initialized.delete(root);
    };
    initialized.set(root,dispose);sync();return dispose;
  }
  ns.dropdown = Object.freeze({init});
  const boot=()=>document.querySelectorAll('details[data-es-dropdown]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.dropdown;
export default api;
export const init = api.init;
