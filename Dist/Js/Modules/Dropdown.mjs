/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.dropdown) return;
  const initialized = new WeakMap();
  function activate(root) {
    document.querySelectorAll('details[data-es-dropdown][open]').forEach(other=>{
      if(other !== root && !other.contains(root) && !root.contains(other)) other.open=false;
    });
  }
  // Native toggle events are asynchronous and can arrive in the order of the first
  // opening, not the last selection. Attribute mutations preserve the actual order.
  const openings = new MutationObserver(records=>{
    const seen=new Set();
    for(let i=records.length-1;i>=0;i--){
      const {target,oldValue}=records[i];
      if(oldValue!==null || seen.has(target) || !initialized.has(target) || !target.open)continue;
      seen.add(target);activate(target);
    }
  });
  let activeCount=0;
  function init(root) {
    if (!(root instanceof HTMLDetailsElement)) throw new TypeError('Expected details element.');
    if (initialized.has(root)) return initialized.get(root);
    const trigger = root.querySelector(':scope > summary');
    const panel = root.querySelector(':scope > .es-dropdown__panel');
    if (!trigger || !panel) return () => {};
    function place() {
      if (!root.open) return;
      const scrollTop=panel.scrollTop,scrollLeft=panel.scrollLeft;
      root.style.removeProperty('--es-dropdown-shift');
      root.style.removeProperty('--es-dropdown-shift-y');root.style.removeProperty('--es-dropdown-width');
      root.style.removeProperty('--es-dropdown-max');
      root.removeAttribute('data-es-dropdown-placement');
      if (getComputedStyle(panel).position !== 'absolute') return;
      const bounds = root.getBoundingClientRect();
      const viewportWidth=document.documentElement.clientWidth,viewportHeight=document.documentElement.clientHeight;
      const available={below:viewportHeight-bounds.bottom,above:bounds.top,right:viewportWidth-bounds.right,left:bounds.left};
      const margin={below:'marginTop',above:'marginBottom',right:'marginLeft',left:'marginRight'};
      const style=getComputedStyle(panel);
      const height = Math.min(panel.scrollHeight+(parseFloat(style.borderTopWidth)||0)+(parseFloat(style.borderBottomWidth)||0),448);
      const width = panel.getBoundingClientRect().width;
      // The public Sass gap is configurable: measure the real margin for each
      // placement rather than reserving a fixed amount of viewport space.
      const spaces={};
      for(const direction of Object.keys(available)){
        root.dataset.esDropdownPlacement=direction;
        const gap=parseFloat(getComputedStyle(panel)[margin[direction]])||0;
        spaces[direction]=Math.max(0,available[direction]-8-Math.max(0,gap));
      }
      const opposite = {below:'above',above:'below',right:'left',left:'right'};
      const preferred = Object.hasOwn(opposite, root.dataset.esDropdownDirection) ? root.dataset.esDropdownDirection : 'below';
      const order = [preferred,opposite[preferred], ...['below','above','right','left'].filter(p=>p!==preferred&&p!==opposite[preferred])];
      const vertical = p => p === 'below' || p === 'above';
      // First fit in design-supplied direction; then its opposite; then perpendicular sides.
      const fixed = root.dataset.esDropdownMode === 'fixed';
      let direction = fixed ? preferred : order.find(p => vertical(p) ? spaces[p]>=height : spaces[p]>=width && viewportHeight-16>=height);
      // A long menu still needs a scrollable panel when no full fit exists.
      if (!direction) direction = spaces.below>=spaces.above ? 'below':'above';
      root.dataset.esDropdownPlacement = direction;
      root.style.setProperty('--es-dropdown-max', Math.max(24, Math.min(vertical(direction)?spaces[direction]:viewportHeight-16,448))+'px');
      if(fixed && !vertical(direction)) root.style.setProperty('--es-dropdown-width',Math.max(24,spaces[direction])+'px');
      const menu = panel.getBoundingClientRect();
      const shift = fixed && !vertical(direction) ? 0 : Math.min(0, viewportWidth-8-menu.right) + Math.max(0,8-menu.left);
      const shiftY = vertical(direction)?0:Math.min(0,viewportHeight-8-menu.bottom)+Math.max(0,8-menu.top);
      root.style.setProperty('--es-dropdown-shift', shift+'px');
      root.style.setProperty('--es-dropdown-shift-y',shiftY+'px');
      // Intermediate measurements can clamp scrolling before the final size is applied.
      panel.scrollTop=scrollTop;panel.scrollLeft=scrollLeft;
    }
    function sync() { if(root.open)place(); }
    // Scrolling inside this panel does not move its own anchor. Ancestor scrolling
    // still repositions nested menus, whose anchors may have moved.
    function onScroll(event){if(!(event.target instanceof Node)||!panel.contains(event.target))place();}
    function guardAction(event){
      const item=event.target instanceof Element?event.target.closest('a[href],button'):null;
      if(item&&panel.contains(item)&&(item.matches(':disabled')||item.getAttribute('aria-disabled')==='true')){event.preventDefault();event.stopImmediatePropagation();}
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
    panel.addEventListener('click',guardAction,true);panel.addEventListener('auxclick',guardAction,true);
    document.addEventListener('click',closeOutside);
    window.addEventListener('resize',place);
    window.addEventListener('scroll',onScroll,{capture:true,passive:true});
    const dispose = () => {
      if(initialized.get(root)!==dispose)return;
      root.removeEventListener('toggle',sync);root.removeEventListener('keydown',keydown);
      panel.removeEventListener('click',guardAction,true);panel.removeEventListener('auxclick',guardAction,true);
      document.removeEventListener('click',closeOutside);
      window.removeEventListener('resize',place);window.removeEventListener('scroll',onScroll,true);
      root.removeAttribute('data-es-dropdown-ready');root.removeAttribute('data-es-dropdown-placement');
      root.style.removeProperty('--es-dropdown-shift');root.style.removeProperty('--es-dropdown-shift-y');root.style.removeProperty('--es-dropdown-width');root.style.removeProperty('--es-dropdown-max');
      initialized.delete(root);
      if(--activeCount===0)openings.disconnect();
    };
    initialized.set(root,dispose);
    if(activeCount++===0)openings.observe(document,{subtree:true,attributes:true,attributeFilter:['open'],attributeOldValue:true});
    if(root.open){activate(root);place();}
    return dispose;
  }
  ns.dropdown = Object.freeze({init});
  const boot=()=>document.querySelectorAll('details[data-es-dropdown]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.dropdown;
export default api;
export const init = api.init;
