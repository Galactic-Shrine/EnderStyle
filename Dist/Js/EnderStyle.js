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

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.syntax)return;
  const LIMIT=250000, TOKENS=50000;
  const types=new Set(['plain','comment','tag','attribute','string','keyword','number','operator','punctuation','property','selector','variable','function','directive','constant','entity']);
  const aliases=new Map([['htm','html'],['xml','html'],['svg','html'],['js','javascript'],['mjs','javascript'],['sass','scss'],['py','python'],['cs','csharp'],['c#','csharp'],['c++','cpp']]);
  const custom=new Map();
  const wordsets={
    javascript:new Set('as async await break case catch class const continue debugger default delete do else export extends finally for from function get if import in instanceof let new of return set static super switch throw try typeof var void while with yield'.split(' ')),
    php:new Set('abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends final finally fn for foreach function global goto if implements include include_once instanceof insteadof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while xor yield'.split(' ')),
    json:new Set()
  };
  const constants=new Set(['true','false','null','undefined','NaN','Infinity','TRUE','FALSE','NULL']);
  function plain(s){return s?[{type:'plain',value:s}]:[];}
  function collector(){
    const tokens=[];
    return {tokens, add(type,value){if(!value)return;const last=tokens[tokens.length-1];if(last?.type===type)last.value+=value;else tokens.push({type,value});if(tokens.length>TOKENS)throw new RangeError('Token limit');}, append(items){for(const x of items)this.add(x.type,x.value);}};
  }
  function sticky(re,source,i){re.lastIndex=i;return re.exec(source)?.[0]??'';}
  const space=/\s+/y, identifier=/[$_\p{ID_Start}][$\u200c\u200d_\p{ID_Continue}]*/yu;
  const number=/(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?)/y;
  const cssWord=/(?:--)?[-_a-zA-Z][-\w]*/y;
  const tagWord=/[a-zA-Z_][\w:.-]*/y, attrWord=/[^\s"'<>/=]+/y;
  function endAt(source,i,needle){const end=source.indexOf(needle,i);return end<0?source.length:end+needle.length;}
  function lineEnd(source,i,stopPhp=false){let j=i;while(j<source.length&&source[j]!=='\n'&&source[j]!=='\r'&&!(stopPhp&&source.startsWith('?>',j)))j++;return j;}
  function quoted(source,i,q){let j=i+1;while(j<source.length){if(source[j]==='\\'){j=Math.min(j+2,source.length);continue;}if(source[j++]===q)break;}return j;}
  // A bounded lexical scanner, not a compiler or formatter: preserves every byte of text.
  function lexCode(source,lang,stopPhp=false,start=0){
    const c=collector();let i=start,depth=0,previous='';
    const css=lang==='css'||lang==='scss',scss=lang==='scss',php=lang==='php',js=lang==='javascript',json=lang==='json';
    function take(type,end){const v=source.slice(i,end);c.add(type,v);if(type!=='plain'&&type!=='comment')previous=v;i=end;}
    while(i<source.length){
      if(stopPhp&&source.startsWith('?>',i))break;
      const ch=source[i],next=source[i+1];
      let m=sticky(space,source,i);if(m){take('plain',i+m.length);continue;}
      if(source.startsWith('/*',i)&&!json){take('comment',endAt(source,i+2,'*/'));continue;}
      if((js||php||scss)&&source.startsWith('//',i)){take('comment',lineEnd(source,i,stopPhp));continue;}
      if(php&&ch==='#'&&next!=='['){take('comment',lineEnd(source,i,stopPhp));continue;}
      if(ch==='"'||ch==="'"||(js&&ch.charCodeAt(0)===96)){take('string',quoted(source,i,ch));continue;}
      if(php&&source.startsWith('<<<',i)){
        const header=source.slice(i,lineEnd(source,i)).match(/^<<<[ \t]*['"]?([A-Za-z_]\w*)['"]?[ \t]*$/);
        if(header){let j=lineEnd(source,i);while(j<source.length){while(source[j]==='\r'||source[j]==='\n')j++;const end=lineEnd(source,j);if(source.slice(j,end).trim().replace(/;$/,'')===header[1]){j=end;break;}j=end;}take('string',j);continue;}
      }
      if(php&&source.startsWith('<?',i)){m=sticky(/<\?(?:php|=)?/iy,source,i);take('directive',i+m.length);continue;}
      if(php&&source.startsWith('?>',i)){take('directive',i+2);continue;}
      if((php||scss)&&ch==='$'){
        m=sticky(identifier,source,i);if(m&&m.length>1){take('variable',i+m.length);continue;}
      }
      if(css&&ch==='@'){m=sticky(cssWord,source,i+1);if(m){take('directive',i+1+m.length);continue;}}
      if(css&&ch==='#'){m=sticky(/#[a-fA-F0-9]{3,8}(?![\w-])/y,source,i);if(m&&depth){take('constant',i+m.length);continue;}m=sticky(cssWord,source,i+1);if(m){take('selector',i+1+m.length);continue;}}
      if(css&&ch==='.'&&next&&!/\d/.test(next)){m=sticky(cssWord,source,i+1);if(m){take('selector',i+1+m.length);continue;}}
      m=sticky(number,source,i);if(m){take('number',i+m.length);continue;}
      if(js&&ch==='/'&&(!previous||['=','(',':',',','[','return','=>','!','?','{',';'].includes(previous))){
        let j=i+1,cl=false,done=false;for(;j<source.length&&source[j]!=='\n'&&source[j]!=='\r';j++){
          if(source[j]==='\\'){j++;continue;}if(source[j]==='[')cl=true;else if(source[j]===']')cl=false;else if(source[j]==='/'&&!cl){j++;while(/[a-z]/i.test(source[j]??''))j++;done=true;break;}
        }if(done){take('string',j);continue;}
      }
      m=sticky(css?cssWord:identifier,source,i);
      if(m){
        let after=i+m.length;while(after<source.length&&/\s/.test(source[after]))after++;
        const word=php?m.toLowerCase():m;
        const type=constants.has(m)?'constant':wordsets[lang]?.has(word)?'keyword':
          css&&depth&&source[after]===':'?'property':css&&depth===0&&source[after]!=='('?'selector':
          source[after]==='('?'function':css&&m.startsWith('--')?'variable':'plain';
        take(type,i+m.length);continue;
      }
      if(ch==='{')depth++;else if(ch==='}')depth=Math.max(0,depth-1);
      const op=sticky(/(?:===|!==|=>|->|::|\?\?|\?\.|\+\+|--|&&|\|\||==|!=|<=|>=|[=+\-*\/%!?&|^~<>])/y,source,i);
      if(op){take('operator',i+op.length);continue;}
      take('[]{}(),;:.'.includes(ch)?'punctuation':'plain',i+1);
    }
    return {tokens:c.tokens,end:i};
  }
  function lexMarkup(source){
    const c=collector();let i=0;
    while(i<source.length){
      if(source.startsWith('<!--',i)){const j=endAt(source,i+4,'-->');c.add('comment',source.slice(i,j));i=j;continue;}
      if(source.startsWith('<?',i)){
        const opening=sticky(/<\?(?:php|=)?/iy,source,i);c.add('directive',opening);const r=lexCode(source,'php',true,i+opening.length);c.append(r.tokens);i=r.end;if(source.startsWith('?>',i)){c.add('directive','?>');i+=2;}continue;
      }
      if(/^<!doctype\b/i.test(source.slice(i,i+10))){const j=endAt(source,i+2,'>');c.add('directive',source.slice(i,j));i=j;continue;}
      if(source[i]==='<'&&(/[A-Za-z]/.test(source[i+1]??'')||(source[i+1]==='/'&&/[A-Za-z]/.test(source[i+2]??'')))){
        const close=source[i+1]==='/',prefix=close?'</':'<';c.add('punctuation',prefix);i+=prefix.length;
        const name=sticky(tagWord,source,i);c.add('tag',name);i+=name.length;let self=false;
        while(i<source.length){
          let m=sticky(space,source,i);if(m){c.add('plain',m);i+=m.length;continue;}
          if(source.startsWith('/>',i)){c.add('punctuation','/>');i+=2;self=true;break;}
          if(source[i]==='>'){c.add('punctuation','>');i++;break;}
          if(source[i]==='"'||source[i]==="'"){const j=quoted(source,i,source[i]);c.add('string',source.slice(i,j));i=j;continue;}
          if(source[i]==='='){c.add('operator','=');i++;continue;}
          m=sticky(attrWord,source,i);if(m){c.add('attribute',m);i+=m.length;continue;}
          c.add('plain',source[i++]);
        }
        const lower=name.toLowerCase();
        if(!close&&!self&&(lower==='script'||lower==='style')){
          const match=new RegExp('</'+lower+'\\s*>','ig');match.lastIndex=i;const found=match.exec(source),j=found?.index??source.length;
          c.append(lexCode(source.slice(i,j),lower==='script'?'javascript':'css').tokens);i=j;
        }
        continue;
      }
      if(source[i]==='&'){const entity=sticky(/&(?:#[xX][0-9a-fA-F]+|#\d+|[A-Za-z][A-Za-z0-9]+);/y,source,i);if(entity){c.add('entity',entity);i+=entity.length;continue;}}
      let j=i+1;while(j<source.length&&source[j]!=='<'&&source[j]!=='&')j++;c.add('plain',source.slice(i,j));i=j;
    }
    return c.tokens;
  }
  function normalize(value){const s=String(value??'').trim().toLowerCase();return aliases.get(s)??s;}
  function tokenize(input,language){
    const source=String(input??''),lang=normalize(language);if(source.length>LIMIT)return plain(source);
    try{
      let result;
      if(custom.has(lang))result=custom.get(lang)(source);
      else if(lang==='html'||(lang==='php'&&/<\?(?:php|=)?/i.test(source)))result=lexMarkup(source);
      else if(['css','scss','javascript','php','json'].includes(lang))result=lexCode(source,lang).tokens;
      else return plain(source);
      if(!Array.isArray(result)||result.length>TOKENS||result.some(t=>!t||!types.has(t.type)||typeof t.value!=='string')||result.map(t=>t.value).join('')!==source)return plain(source);
      return result;
    }catch{return plain(source);}
  }
  function register(name,lexer){const lang=normalize(name);if(!/^[a-z][a-z0-9-]*$/.test(lang)||['html','css','scss','javascript','php','json'].includes(lang)||typeof lexer!=='function'||custom.has(lang))return false;custom.set(lang,lexer);return true;}
  function highlight(element,language){
    if(!(element instanceof Element)||!['CODE','PRE'].includes(element.tagName))return false;
    const source=element.textContent??'',tokens=tokenize(source,language??element.getAttribute('data-es-language')),doc=element.ownerDocument,frag=doc.createDocumentFragment();
    for(const t of tokens){if(t.type==='plain')frag.append(doc.createTextNode(t.value));else{const span=doc.createElement('span');span.className='es-syntax-'+t.type;span.textContent=t.value;frag.append(span);}}
    element.replaceChildren(frag);element.classList.add('es-code');return true;
  }
  ns.syntax=Object.freeze({tokenize,highlight,register});
  const boot=()=>document.querySelectorAll('code[data-es-language]').forEach(e=>highlight(e));
  if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();}
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.table)return;
  const initialized=new WeakMap(), types=new Set(['text','number','date']);
  function value(cell,type){
    const raw=(cell.getAttribute('data-es-sort-value')??cell.textContent).trim();
    if(!raw)return null;
    if(type==='text')return raw;
    if(type==='number')return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)&&Number.isFinite(Number(raw))?Number(raw):null;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return null;
    const date=Date.parse(raw+'T00:00:00Z');
    return Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===raw?date:null;
  }
  function init(table){
    if(!(table instanceof HTMLTableElement))throw new TypeError('Expected table element.');
    if(initialized.has(table))return initialized.get(table);
    if(table.tHead?.rows.length!==1||!table.tBodies.length)return ()=>{};
    const headers=[...table.tHead.rows[0].cells];
    const simpleRow=row=>row.cells.length===headers.length&&[...row.cells].every(c=>c.colSpan===1&&c.rowSpan===1);
    const eligible=()=>[...table.tBodies].every(body=>[...body.rows].every(simpleRow));
    if(!simpleRow(table.tHead.rows[0])||!eligible())return ()=>{};
    let collator;try{collator=new Intl.Collator(document.documentElement.lang||undefined,{sensitivity:'base',numeric:true});}catch{collator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});}
    let active=null,direction=1;const controls=[];
    function sort(control){
      // Do not reorder complex body rows that may have been added since initialization.
      if(!eligible())return;
      direction=active===control?-direction:1;active=control;
      for(const body of table.tBodies){
        const entries=[...body.rows].map((row,index)=>({row,index,key:value(row.cells[control.index],control.type)}));
        entries.sort((a,b)=>{
          if(a.key===null||b.key===null)return a.key===b.key?a.index-b.index:a.key===null?1:-1;
          const cmp=control.type==='text'?collator.compare(a.key,b.key):(a.key>b.key?1:a.key<b.key?-1:0);
          return cmp?cmp*direction:a.index-b.index;
        });
        // Move nodes, do not recreate cells or destroy their handlers/form state.
        for(const entry of entries)body.append(entry.row);
      }
      for(const c of controls){c.header.removeAttribute('aria-sort');c.button.removeAttribute('data-es-sort-direction');}
      control.header.setAttribute('aria-sort',direction===1?'ascending':'descending');
      control.button.dataset.esSortDirection=direction===1?'ascending':'descending';
    }
    headers.forEach((header,index)=>{
      const type=header.dataset.esSortType;
      if(header.tagName!=='TH'||!types.has(type)||!header.textContent.trim()||header.querySelector('a,button,input,select,textarea,[tabindex],[contenteditable]'))return;
      const original=[...header.childNodes],prior=header.getAttribute('aria-sort');
      const button=document.createElement('button');button.type='button';button.className='es-table__sort';
      const indicator=document.createElement('span');indicator.className='es-table__sort-indicator';indicator.setAttribute('aria-hidden','true');
      button.append(...original,indicator);header.replaceChildren(button);header.removeAttribute('aria-sort');
      const control={header,index,type,button,original,prior};const handler=()=>sort(control);control.handler=handler;
      button.addEventListener('click',handler);controls.push(control);
    });
    if(!controls.length)return ()=>{};
    table.setAttribute('data-es-table-ready','');
    const dispose=()=>{
      for(const c of controls){c.button.removeEventListener('click',c.handler);c.header.replaceChildren(...c.original);if(c.prior===null)c.header.removeAttribute('aria-sort');else c.header.setAttribute('aria-sort',c.prior);}
      table.removeAttribute('data-es-table-ready');initialized.delete(table);
    };
    initialized.set(table,dispose);return dispose;
  }
  ns.table=Object.freeze({init});
  const boot=()=>document.querySelectorAll('table[data-es-table-sort]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.spoiler)return;const initialized=new WeakMap();
function init(details){if(!(details instanceof HTMLDetailsElement))return ()=>{};if(initialized.has(details))return initialized.get(details);const content=details.querySelector(':scope > [data-es-spoiler-content]');if(!content||!('inert' in content))return ()=>{};
 const oldInert=content.inert,oldAria=content.getAttribute('aria-hidden');const sync=()=>{content.inert=!details.open;if(details.open)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden','true');};sync();details.dataset.esSpoilerReady='';details.addEventListener('toggle',sync);
 const dispose=()=>{details.removeEventListener('toggle',sync);delete details.dataset.esSpoilerReady;content.inert=oldInert;if(oldAria===null)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden',oldAria);initialized.delete(details);};initialized.set(details,dispose);return dispose;
}
 ns.spoiler=Object.freeze({init});const boot=()=>document.querySelectorAll('details[data-es-spoiler]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.overlay)return;
 const tips=new WeakMap(),pops=new WeakMap(),opposite={above:'below',below:'above',left:'right',right:'left'};
 function position(anchor,panel,preferred='above'){
  const a=anchor.getBoundingClientRect(),p=panel.getBoundingClientRect(),margin=8,w=p.width,h=p.height;
  const side=Object.hasOwn(opposite,preferred)?preferred:'above';const space={above:a.top-margin,below:innerHeight-a.bottom-margin,left:a.left-margin,right:innerWidth-a.right-margin};
  const order=[side,opposite[side],...Object.keys(opposite).filter(x=>x!==side&&x!==opposite[side])];
  const vertical=x=>x==='above'||x==='below';const chosen=order.find(x=>space[x]>=(vertical(x)?h:w))??order.reduce((x,y)=>space[x]>space[y]?x:y);
  let x=vertical(chosen)?a.left+(a.width-w)/2:chosen==='left'?a.left-w:a.right;
  let y=vertical(chosen)?(chosen==='above'?a.top-h:a.bottom):a.top+(a.height-h)/2;
  x=Math.max(margin,Math.min(x,innerWidth-w-margin));y=Math.max(margin,Math.min(y,innerHeight-h-margin));
  panel.style.setProperty('--es-overlay-x',x+'px');panel.style.setProperty('--es-overlay-y',y+'px');panel.dataset.esOverlayPlacement=chosen;panel.setAttribute('data-es-overlay-positioned','');
 }
 function clean(panel){panel.style.removeProperty('--es-overlay-x');panel.style.removeProperty('--es-overlay-y');panel.removeAttribute('data-es-overlay-positioned');panel.removeAttribute('data-es-overlay-placement');}
 function initTooltip(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected tooltip element.');if(tips.has(root))return tips.get(root);
  const target=root.querySelector(':scope > [data-es-tooltip-target]'),tip=root.querySelector(':scope > [role="tooltip"]');if(!target||!tip||!tip.id)return()=>{};
  const original=target.getAttribute('aria-describedby');const ids=(original??'').split(/\s+/).filter(Boolean);if(!ids.includes(tip.id))target.setAttribute('aria-describedby',[...ids,tip.id].join(' '));
  let hovered=false,focused=false,suppressed=false,manual=typeof tip.showPopover==='function';if(manual)tip.setAttribute('popover','manual');
  const place=()=>{if(root.hasAttribute('data-es-tooltip-open'))position(target,tip,root.dataset.esTooltipDirection||'above');};
  const hide=()=>{if(manual&&tip.matches(':popover-open'))tip.hidePopover();root.removeAttribute('data-es-tooltip-open');clean(tip);};
  const sync=()=>{if(!hovered&&!focused){suppressed=false;hide();return;}if(suppressed){hide();return;}root.setAttribute('data-es-tooltip-open','');if(manual&&!tip.matches(':popover-open')){try{tip.showPopover();}catch{manual=false;tip.removeAttribute('popover');}}place();};
  const enter=e=>{if(e.pointerType==='touch')return;hovered=true;sync();},leave=()=>{hovered=false;sync();},focus=()=>{focused=true;sync();},blur=e=>{if(!root.contains(e.relatedTarget)){focused=false;sync();}},escape=e=>{if(e.key==='Escape'&&root.hasAttribute('data-es-tooltip-open')){suppressed=true;hide();}};
  root.setAttribute('data-es-tooltip-ready','');root.addEventListener('pointerenter',enter);root.addEventListener('pointerleave',leave);root.addEventListener('focusin',focus);root.addEventListener('focusout',blur);document.addEventListener('keydown',escape);window.addEventListener('resize',place);window.addEventListener('scroll',place,{capture:true,passive:true});
  const dispose=()=>{hide();root.removeAttribute('data-es-tooltip-ready');tip.removeAttribute('popover');if(original===null)target.removeAttribute('aria-describedby');else target.setAttribute('aria-describedby',original);root.removeEventListener('pointerenter',enter);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',focus);root.removeEventListener('focusout',blur);document.removeEventListener('keydown',escape);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);tips.delete(root);};tips.set(root,dispose);return dispose;
 }
 function initPopover(trigger){
  if(!(trigger instanceof HTMLButtonElement))throw new TypeError('Expected popover button.');if(pops.has(trigger))return pops.get(trigger);
  const panel=trigger.popoverTargetElement;if(!panel||typeof panel.showPopover!=='function')return()=>{};
  const place=()=>{if(panel.matches(':popover-open'))position(trigger,panel,trigger.dataset.esPopoverDirection||'below');};
  const sync=()=>{if(panel.matches(':popover-open'))place();else clean(panel);};panel.addEventListener('toggle',sync);window.addEventListener('resize',place);window.addEventListener('scroll',place,{capture:true,passive:true});
  const dispose=()=>{panel.removeEventListener('toggle',sync);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);clean(panel);pops.delete(trigger);};pops.set(trigger,dispose);sync();return dispose;
 }
 ns.overlay=Object.freeze({initTooltip,initPopover});const boot=()=>{document.querySelectorAll('[data-es-tooltip]').forEach(initTooltip);document.querySelectorAll('button[data-es-popover]').forEach(initPopover);};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.carousel)return;
 const initialized=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected carousel element.');if(initialized.has(root))return initialized.get(root);
  const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-carousel]')===root);
  const slides=own('[data-es-carousel-slide]'),controls=own('[data-es-carousel-controls]')[0],status=own('[data-es-carousel-status]')[0];if(slides.length<2||!controls)return()=>{};
  const prev=own('button[data-es-carousel-prev]')[0],next=own('button[data-es-carousel-next]')[0],indicators=own('button[data-es-carousel-go]'),toggle=own('button[data-es-carousel-toggle]')[0];if(!prev||!next)return()=>{};
  const valid=indicators.every(e=>/^\d+$/.test(e.dataset.esCarouselGo)&&Number(e.dataset.esCarouselGo)<slides.length);if(!valid)return()=>{};
  const original=new Map();const remember=(el,attrs)=>{if(el)original.set(el,attrs.map(a=>[a,el.getAttribute(a)]));};
  remember(root,['data-es-carousel-ready','data-es-carousel-playing','data-es-carousel-rotating']);remember(controls,['hidden']);remember(status,['hidden','aria-live']);remember(toggle,['hidden']);slides.forEach(s=>remember(s,['hidden']));[prev,next].forEach(b=>remember(b,['aria-disabled']));indicators.forEach(b=>remember(b,['aria-current']));const originalText=status?.textContent??'',toggleText=toggle?.textContent??'';
  const loop=root.dataset.esCarouselLoop==='true';let index=Number(root.dataset.esCarouselStart??0);if(!Number.isInteger(index)||index<0||index>=slides.length)index=0;
  const playLabel=toggle?.dataset.esCarouselPlayLabel,pauseLabel=toggle?.dataset.esCarouselPauseLabel;
  // Autoplay requires an explicitly enabled, labeled control; otherwise manual mode remains unchanged.
  const auto=root.dataset.esCarouselAutoplay==='true'&&!!toggle&&!!playLabel&&!!pauseLabel;
  const raw=Number(root.dataset.esCarouselInterval??5000),interval=Number.isFinite(raw)&&raw>=1000?Math.min(raw,3600000):5000;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let playing=auto&&!motion.matches,hovered=false,focusBlocked=false,inView=!('IntersectionObserver' in window),timer=null,disposed=false,observer=null;
  function select(requested){if(!Number.isInteger(requested))return false;const i=loop?(requested+slides.length)%slides.length:Math.max(0,Math.min(slides.length-1,requested));if(i<0||i>=slides.length)return false;index=i;slides.forEach((s,j)=>{s.hidden=j!==index;});prev.setAttribute('aria-disabled',String(!loop&&index===0));next.setAttribute('aria-disabled',String(!loop&&index===slides.length-1));indicators.forEach(b=>{if(Number(b.dataset.esCarouselGo)===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});if(status)status.textContent=slides[index].getAttribute('aria-label')??slides[index].dataset.esCarouselLabel??'';return true;}
  function sync(){if(!auto||disposed)return;if(timer!==null){clearTimeout(timer);timer=null;}if(!loop&&index===slides.length-1)playing=false;
   root.setAttribute('data-es-carousel-playing',String(playing));const label=playing?pauseLabel:playLabel;if(toggle.textContent!==label)toggle.textContent=label;
   const rotate=playing&&!hovered&&!focusBlocked&&inView&&!document.hidden;
   root.setAttribute('data-es-carousel-rotating',String(rotate));if(status)status.setAttribute('aria-live',rotate?'off':'polite');
   if(rotate)timer=setTimeout(()=>{timer=null;if(!disposed){select(index+1);sync();}},interval);
  }
  function setPlaying(value){if(!auto)return;playing=value;if(value&&!loop&&index===slides.length-1)select(0);sync();}
  function manual(index){if(auto)setPlaying(false);select(index);sync();}
  const click=e=>{if(!(e.target instanceof Element))return;const b=e.target.closest('button');if(!b||b.getAttribute('aria-disabled')==='true')return;if(auto&&b===toggle){focusBlocked=false;setPlaying(!playing);}else if(b===prev)manual(index-1);else if(b===next)manual(index+1);else if(indicators.includes(b))manual(Number(b.dataset.esCarouselGo));};
  const key=e=>{if(![prev,next,...indicators].includes(e.target))return;let update;const rtl=getComputedStyle(root).direction==='rtl';switch(e.key){case 'ArrowRight':update=index+(rtl?-1:1);break;case 'ArrowLeft':update=index+(rtl?1:-1);break;case 'Home':update=0;break;case 'End':update=slides.length-1;break;default:return;}e.preventDefault();manual(update);};
  const enter=e=>{if(e.pointerType!=='touch'){hovered=true;sync();}},leave=()=>{hovered=false;sync();};
  const focusIn=e=>{focusBlocked=true;if(e.target!==toggle)playing=false;sync();},focusOut=e=>{if(!root.contains(e.relatedTarget)){focusBlocked=false;sync();}},visibility=()=>sync(),motionChange=e=>{if(e.matches)setPlaying(false);};
  root.setAttribute('data-es-carousel-ready','');controls.hidden=false;if(status)status.hidden=false;controls.addEventListener('click',click);controls.addEventListener('keydown',key);select(index);
  if(auto){toggle.hidden=false;root.addEventListener('pointerenter',enter);root.addEventListener('pointerleave',leave);root.addEventListener('focusin',focusIn);root.addEventListener('focusout',focusOut);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',motionChange);if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??false;sync();});observer.observe(root);}sync();}
  const dispose=()=>{disposed=true;if(timer!==null)clearTimeout(timer);observer?.disconnect();controls.removeEventListener('click',click);controls.removeEventListener('keydown',key);if(auto){root.removeEventListener('pointerenter',enter);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',focusIn);root.removeEventListener('focusout',focusOut);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',motionChange);}for(const [el,attrs]of original)for(const [name,value]of attrs){if(value===null)el.removeAttribute(name);else el.setAttribute(name,value);}if(status)status.textContent=originalText;if(toggle)toggle.textContent=toggleText;initialized.delete(root);};initialized.set(root,dispose);return dispose;
 }
 ns.carousel=Object.freeze({init});const boot=()=>document.querySelectorAll('[data-es-carousel]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

