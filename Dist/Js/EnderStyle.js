/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.theme) return;
  const themes = new Set(['light', 'dark', 'auto', 'ender']);
  const initialized = new WeakMap();

  function setTheme(root, value) {
    if (!(root instanceof Element) || !themes.has(value)) return false;
    root.setAttribute('data-es-theme', value);
    return true;
  }

  function initThemeControls(container, root = document.documentElement) {
    if (!(container instanceof Element) || !(root instanceof Element)) throw new TypeError('Expected theme Elements.');
    if (initialized.has(container)) return initialized.get(container);
    let initial = root.getAttribute('data-es-theme');
    if (!themes.has(initial)) setTheme(root, initial = 'auto');
    const sync = () => {
      const current = root.getAttribute('data-es-theme');
      container.querySelectorAll('button[data-es-theme-control]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.esThemeControl === current));
      });
    };
    const handler = event => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest('button[data-es-theme-control]');
      if (!button || !container.contains(button) || button.disabled) return;
      if (setTheme(root, button.dataset.esThemeControl)) sync();
    };
    container.addEventListener('click', handler);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-es-theme'] });
    observer.observe(container, { childList: true, subtree: true });
    const dispose = () => {
      container.removeEventListener('click', handler);
      observer.disconnect();
      initialized.delete(container);
    };
    initialized.set(container, dispose);
    sync();
    return dispose;
  }

  ns.theme = Object.freeze({ set: setTheme, init: initThemeControls });
  const boot = () => {
    document.querySelectorAll('[data-es-theme-switcher]').forEach(container => {
      const target = container.getAttribute('data-es-theme-target');
      const root = target ? document.getElementById(target) : document.documentElement;
      if (root) initThemeControls(container, root);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
;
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
    button.addEventListener('click',open); button.hidden = false;
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
    const dispose = () => {button.removeEventListener('click',open);button.hidden=true;initialized.delete(button);};
    initialized.set(button,dispose);return dispose;
  }
  ns.dialog = Object.freeze({init});
  const boot=()=>document.querySelectorAll('button[data-es-dialog-open]').forEach(button=>init(button));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.tabs) return;
  const initialized = new WeakMap();

  function init(root) {
    if (!(root instanceof Element)) throw new TypeError('Expected tabs Element.');
    if (initialized.has(root)) return initialized.get(root);
    const list = [...root.querySelectorAll('[data-es-tablist]')].find(el=>el.closest('[data-es-tabs]')===root);
    if (!list) return () => {};
    const tabs = [...list.querySelectorAll('a[data-es-tab]')].filter(el=>el.closest('[data-es-tabs]')===root);
    if (!tabs.length) return () => {};
    const panels = [], ids = [], usedTabs = new Set(), usedPanels = new Set();
    for (const tab of tabs) {
      const href = tab.getAttribute('href') ?? '';
      if (!href.startsWith('#') || href.length < 2) return () => {};
      let target;
      try { target = decodeURIComponent(href.slice(1)); } catch { return () => {}; }
      const panel = document.getElementById(target);
      if (!panel || panel.closest('[data-es-tabs]') !== root || !panel.hasAttribute('data-es-tabpanel') || usedPanels.has(panel)) return () => {};
      const id = tab.id || target + '-tab';
      const existing = document.getElementById(id);
      if ((existing && existing !== tab) || usedTabs.has(id)) return () => {};
      usedPanels.add(panel); usedTabs.add(id); panels.push(panel); ids.push(id);
    }
    const original = new Map();
    function remember(element, names) {
      original.set(element, names.map(name=>[name,element.getAttribute(name)]));
    }
    remember(root,['data-es-tabs-ready']);
    remember(list,['role','aria-orientation']);
    const vertical = list.dataset.esOrientation === 'vertical';
    list.setAttribute('role','tablist');
    list.setAttribute('aria-orientation',vertical?'vertical':'horizontal');
    root.setAttribute('data-es-tabs-ready','');
    tabs.forEach((tab,i)=>{
      remember(tab,['id','role','aria-controls','aria-selected','tabindex']);
      remember(panels[i],['role','aria-labelledby','tabindex','hidden']);
      tab.id=ids[i];tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panels[i].id);
      panels[i].setAttribute('role','tabpanel');panels[i].setAttribute('aria-labelledby',tab.id);panels[i].tabIndex=0;
    });
    let selected=panels.findIndex(p=>'#'+p.id===globalThis.location.hash);
    if(selected<0)selected=0;
    function select(index,focus=false){
      selected=(index+tabs.length)%tabs.length;
      tabs.forEach((tab,i)=>{
        const active=i===selected;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;panels[i].hidden=!active;
      });
      if(focus)tabs[selected].focus();
    }
    function clicked(event){
      if(!(event.target instanceof Element))return;
      const i=tabs.indexOf(event.target.closest('a[data-es-tab]'));
      if(i<0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      event.preventDefault();select(i,true);
    }
    function keydown(event){
      const i=tabs.indexOf(event.target);if(i<0)return;
      const rtl=getComputedStyle(list).direction==='rtl';let next;
      switch(event.key){
        case 'Home':next=0;break;case 'End':next=tabs.length-1;break;
        case 'ArrowRight':if(vertical)return;next=i+(rtl?-1:1);break;
        case 'ArrowLeft':if(vertical)return;next=i+(rtl?1:-1);break;
        case 'ArrowDown':if(!vertical)return;next=i+1;break;
        case 'ArrowUp':if(!vertical)return;next=i-1;break;
        case ' ':case 'Enter':next=i;break;
        default:return;
      }
      event.preventDefault();select(next,true);
    }
    const hashChanged=()=>{
      const index=panels.findIndex(p=>'#'+p.id===globalThis.location.hash);
      if(index>=0&&index!==selected){select(index);panels[index].scrollIntoView({block:'nearest'});}
    };
    list.addEventListener('click',clicked);list.addEventListener('keydown',keydown);
    globalThis.addEventListener('hashchange',hashChanged);select(selected);
    const dispose=()=>{
      list.removeEventListener('click',clicked);list.removeEventListener('keydown',keydown);globalThis.removeEventListener('hashchange',hashChanged);
      for(const [element,attrs] of original)for(const [name,value] of attrs)value===null?element.removeAttribute(name):element.setAttribute(name,value);
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.tabs=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-tabs]').forEach(root=>init(root));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.status)return;
  const initialized=new WeakMap();

  // Live regions must already be in the DOM. Treat message strictly as text.
  function announce(region,message){
    if(!(region instanceof Element)||!region.isConnected||typeof message!=='string')return false;
    const role=region.getAttribute('role');
    if(!['status','alert','log'].includes(role)&&!['polite','assertive'].includes(region.getAttribute('aria-live')))return false;
    if(region.closest('[hidden]'))return false;
    region.textContent=message;
    return true;
  }
  function focusable(element){
    if(!(element instanceof HTMLElement)||!element.isConnected||element.closest('[hidden],[inert]')||element.matches(':disabled'))return false;
    return element.hasAttribute('tabindex')||element.tabIndex>=0;
  }
  function connect(button,handler,target){
    if(initialized.has(button))return initialized.get(button);
    const previousHidden=button.hidden,priorControls=button.getAttribute('aria-controls');
    button.hidden=false;
    button.setAttribute('aria-controls',target.id);
    button.addEventListener('click',handler);
    const dispose=()=>{
      button.removeEventListener('click',handler);
      button.hidden=previousHidden;
      priorControls===null?button.removeAttribute('aria-controls'):button.setAttribute('aria-controls',priorControls);
      initialized.delete(button);
    };
    initialized.set(button,dispose);return dispose;
  }
  function initDismiss(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected dismiss button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esDismiss??'');
    const destination=document.getElementById(button.dataset.esFocusReturn??'');
    // Keep an alert available if a reliable focus destination was not supplied.
    if(!target||!target.hasAttribute('data-es-dismissible')||!target.contains(button)||!destination||target.contains(destination))return ()=>{};
    return connect(button,()=>{
      if(!focusable(destination))return;
      destination.focus({preventScroll:true});
      if(document.activeElement!==destination)return;
      target.hidden=true;
    },target);
  }
  function initShow(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected show button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esShow??'');
    if(!target||!target.hasAttribute('data-es-dismissible')||target.contains(button))return ()=>{};
    return connect(button,()=>{target.hidden=false;},target);
  }
  function initAnnounce(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected announcement button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esAnnounce??'');
    const msg=button.getAttribute('data-es-message');
    if(!target||msg===null)return ()=>{};
    const role=target.getAttribute('role');
    if(!['status','alert','log'].includes(role)&&!['polite','assertive'].includes(target.getAttribute('aria-live')))return ()=>{};
    return connect(button,()=>announce(target,msg),target);
  }
  ns.status=Object.freeze({announce,initDismiss,initShow,initAnnounce});
  const boot=()=>{
    document.querySelectorAll('button[data-es-dismiss]').forEach(initDismiss);
    document.querySelectorAll('button[data-es-show]').forEach(initShow);
    document.querySelectorAll('button[data-es-announce]').forEach(initAnnounce);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
;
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
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle ??= {};
  if(ns.navbar)return;
  const initialized=new WeakMap();
  function init(nav) {
    if(!(nav instanceof Element))throw new TypeError('Expected navbar element.');
    if(initialized.has(nav))return initialized.get(nav);
    const toggle=nav.querySelector('button[data-es-navbar-toggle]');
    const panel=toggle?.getAttribute('aria-controls') ? document.getElementById(toggle.getAttribute('aria-controls')):null;
    if(!toggle||!panel||!nav.contains(panel))return()=>{};
    const breakpoint=nav.classList.contains('es-navbar--expand-md')?'47.999rem':nav.classList.contains('es-navbar--expand-xl')?'74.999rem':'61.999rem';
    const mobile=matchMedia('(max-width:'+breakpoint+')');
    let open=false;
    const spacerId=nav.getAttribute('data-es-navbar-spacer');
    const spacer=spacerId?document.getElementById(spacerId):null;
    const fixed=nav.classList.contains('es-navbar--fixed')&&spacer?.classList.contains('es-navbar__spacer')&&!nav.contains(spacer);
    function size(){if(fixed){const style=getComputedStyle(nav);const edge=nav.classList.contains('es-navbar--bottom')?style.insetBlockEnd:style.insetBlockStart;const gap=Number.parseFloat(edge)||0;spacer.style.setProperty('--es-navbar-offset',(nav.getBoundingClientRect().height+Math.max(0,gap))+'px');}}
    function apply(){
      const inside=panel.contains(document.activeElement), onToggle=document.activeElement===toggle;
      toggle.hidden=!mobile.matches;panel.hidden=mobile.matches&&!open;toggle.setAttribute('aria-expanded',String(!panel.hidden));
      if(panel.hidden){
        panel.querySelectorAll('details[data-es-dropdown][open]').forEach(x=>x.open=false);
        if(inside)toggle.focus();
      }
      if(toggle.hidden&&onToggle)panel.querySelector('a[href],summary,button:not(:disabled),input:not(:disabled)')?.focus();
      size();
    }
    function click(){if(mobile.matches){open=!open;apply();}}
    function key(e){if(e.key==='Escape'&&mobile.matches&&open){e.preventDefault();open=false;apply();toggle.focus();}}
    function outside(e){if(mobile.matches&&open&&!nav.contains(e.target)){open=false;apply();}}
    function resize(){open=false;apply();}
    nav.setAttribute('data-es-navbar-ready','');
    if(fixed)nav.setAttribute('data-es-navbar-fixed','');
    const observer=fixed&&typeof ResizeObserver==='function'?new ResizeObserver(size):null;
    observer?.observe(nav);toggle.addEventListener('click',click);nav.addEventListener('keydown',key);document.addEventListener('click',outside);mobile.addEventListener('change',resize);window.addEventListener('resize',size);
    const dispose=()=>{
      observer?.disconnect();toggle.removeEventListener('click',click);nav.removeEventListener('keydown',key);document.removeEventListener('click',outside);mobile.removeEventListener('change',resize);window.removeEventListener('resize',size);
      nav.removeAttribute('data-es-navbar-ready');nav.removeAttribute('data-es-navbar-fixed');if(fixed)spacer.style.removeProperty('--es-navbar-offset');
      toggle.hidden=true;panel.hidden=false;toggle.setAttribute('aria-expanded','true');initialized.delete(nav);
    };
    initialized.set(nav,dispose);apply();return dispose;
  }
  ns.navbar=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-navbar]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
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
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.range)return;
  const initialized=new WeakMap();
  function init(input){
    if(!(input instanceof HTMLInputElement)||input.type!=='range')throw new TypeError('Expected range input.');
    if(initialized.has(input))return initialized.get(input);
    const output=document.getElementById(input.getAttribute('data-es-range-output')??'');
    if(!(output instanceof HTMLOutputElement)||!input.id||!output.htmlFor.contains(input.id))return()=>{};
    const sync=()=>{output.value=input.value+(input.getAttribute('data-es-range-suffix')??'');};
    const reset=()=>queueMicrotask(sync);const form=input.form;
    input.addEventListener('input',sync);input.addEventListener('change',sync);form?.addEventListener('reset',reset);sync();
    const dispose=()=>{input.removeEventListener('input',sync);input.removeEventListener('change',sync);form?.removeEventListener('reset',reset);initialized.delete(input);};
    initialized.set(input,dispose);return dispose;
  }
  ns.range=Object.freeze({init});
  const boot=()=>document.querySelectorAll('input[type=range][data-es-range-output]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

