/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.theme) return;
  const themes = new Set(['light', 'dark', 'auto', 'ender']);
  const initialized = new WeakMap(), pressedStates = new WeakMap();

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
    const original = new Set(), owner = {};
    let active = true;
    const belongs = button => {
      const nearest = button.closest('[data-es-theme-switcher]');
      return container.contains(button) && (nearest === container || !nearest || !container.contains(nearest));
    };
    const release = button => {
      const record = pressedStates.get(button);
      if (record?.owner === owner) {
        record.value === null ? button.removeAttribute('aria-pressed') : button.setAttribute('aria-pressed', record.value);
        pressedStates.delete(button);
      }
      original.delete(button);
    };
    const sync = () => {
      if (!active) return;
      const current = root.getAttribute('data-es-theme');
      const buttons = new Set([...container.querySelectorAll('button[data-es-theme-control]')].filter(belongs));
      for (const button of original) if (!buttons.has(button)) release(button);
      for (const button of buttons) {
        let record = pressedStates.get(button);
        if (record?.owner !== owner) {
          record = { owner, value: record ? record.value : button.getAttribute('aria-pressed') };
          pressedStates.set(button, record);
        }
        original.add(button);
        button.setAttribute('aria-pressed', String(button.dataset.esThemeControl === current));
      }
    };
    const handler = event => {
      if (!active || !(event.target instanceof Element)) return;
      const button = event.target.closest('button[data-es-theme-control]');
      if (!button || !belongs(button) || button.matches(':disabled,[aria-disabled=true]')) return;
      if (setTheme(root, button.dataset.esThemeControl)) sync();
    };
    container.addEventListener('click', handler);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-es-theme'] });
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-es-theme-control','data-es-theme-switcher'] });
    const dispose = () => {
      if (!active) return;
      active = false;
      container.removeEventListener('click', handler);
      observer.disconnect();
      for (const button of original) release(button);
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
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.dialog) return;
  const initialized = new WeakMap(), pending = new WeakMap();
  function init(button) {
    if (!(button instanceof HTMLButtonElement)) throw new TypeError('Expected dialog opener button.');
    if (initialized.has(button)) return initialized.get(button);
    const dialog = document.getElementById(button.dataset.esDialogOpen ?? '');
    if (typeof HTMLDialogElement === 'undefined' || !(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== 'function') return () => {};
    const original = ['hidden','aria-controls','aria-haspopup','aria-keyshortcuts'].map(name=>[name,button.getAttribute(name)]);
    const owner = {};
    let active = true;
    const available = () => active && button.isConnected && !button.closest('[hidden],[inert]') && !button.matches(':disabled,[aria-disabled=true]');
    const open = () => {
      if (dialog.open || !available() || !dialog.isConnected) return;
      // A native close event is queued; a previous generation may still be pending.
      pending.get(dialog)?.cancel();
      const cancel = () => {dialog.removeEventListener('close',restore);if(pending.get(dialog)?.restore===restore)pending.delete(dialog);};
      const restore = () => {
        if(dialog.open)return;
        cancel();
        const focused=document.activeElement;
        if(available()&&(!focused||focused===document.body||focused===document.documentElement||dialog.contains(focused)))button.focus({preventScroll:true});
      };
      // showModal synchronously focuses a control; teardown from that callback
      // must be able to cancel the close listener of this generation.
      pending.set(dialog,{owner,restore,cancel});
      dialog.addEventListener('close',restore);
      try{dialog.showModal();}catch(error){cancel();throw error;}
    };
    const shortcut=button.dataset.esDialogShortcut === 'Alt+S';
    const scope=button.closest('nav') ?? button;
    const onShortcut=event=>{
      if(event.defaultPrevented||event.repeat||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||(event.code!=='KeyS'&&event.key.toLowerCase()!=='s'))return;
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])'))return;
      if(!available()||!button.getClientRects().length||document.querySelector('dialog[open]'))return;
      event.preventDefault();open();
    };
    if(shortcut){button.setAttribute('aria-keyshortcuts','Alt+S');scope.addEventListener('keydown',onShortcut);}
    button.addEventListener('click',open); button.hidden = false;
    button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
    const dispose = () => {
      if(!active)return;
      active=false;
      if(pending.get(dialog)?.owner===owner)pending.get(dialog).cancel();
      button.removeEventListener('click',open);
      if(shortcut)scope.removeEventListener('keydown',onShortcut);
      for(const [name,value] of original)value===null?button.removeAttribute(name):button.setAttribute(name,value);
      initialized.delete(button);
    };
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
    const enabled=tab=>!tab.closest('[aria-disabled="true"]');
    const firstEnabled=tabs.findIndex(enabled);
    if(firstEnabled<0)return()=>{};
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
    const vertical = list.dataset.esOrientation === 'vertical' || root.classList.contains('es-tabs--vertical');
    list.setAttribute('role','tablist');
    list.setAttribute('aria-orientation',vertical?'vertical':'horizontal');
    root.setAttribute('data-es-tabs-ready','');
    tabs.forEach((tab,i)=>{
      remember(tab,['id','role','aria-controls','aria-selected','tabindex']);
      remember(panels[i],['role','aria-labelledby','tabindex','hidden']);
      tab.id=ids[i];tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panels[i].id);
      panels[i].setAttribute('role','tabpanel');panels[i].setAttribute('aria-labelledby',tab.id);panels[i].tabIndex=0;
    });
    function hashIndex(){
      let fragment;
      try{fragment=decodeURIComponent(globalThis.location.hash.slice(1));}catch{return -1;}
      return panels.findIndex((p,i)=>p.id===fragment&&enabled(tabs[i]));
    }
    let selected=hashIndex(),active=true;
    if(selected<0)selected=firstEnabled;
    function select(index,focus=false){
      if(!active||!Number.isInteger(index)||index<0||index>=tabs.length||!enabled(tabs[index]))return false;
      selected=index;
      tabs.forEach((tab,i)=>{
        const current=i===selected;tab.setAttribute('aria-selected',String(current));tab.tabIndex=current?0:-1;panels[i].hidden=!current;
      });
      if(focus)tabs[selected].focus();
      return true;
    }
    function guard(event){
      if(!active||!(event.target instanceof Element))return;
      const tab=event.target.closest('a[data-es-tab]');
      if(tabs.includes(tab)&&!enabled(tab)){event.preventDefault();event.stopImmediatePropagation();}
    }
    function clicked(event){
      if(!active||event.defaultPrevented||!(event.target instanceof Element))return;
      const i=tabs.indexOf(event.target.closest('a[data-es-tab]'));
      if(i<0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
      event.preventDefault();select(i,true);
    }
    function seek(index,delta){
      for(let n=1;n<=tabs.length;n++){const i=(index+delta*n+tabs.length)%tabs.length;if(enabled(tabs[i]))return i;}
      return -1;
    }
    function keydown(event){
      if(!active||event.defaultPrevented)return;
      const i=tabs.indexOf(event.target);if(i<0)return;
      const rtl=getComputedStyle(list).direction==='rtl';let next;
      switch(event.key){
        case 'Home':next=tabs.findIndex(enabled);break;
        case 'End':next=seek(0,-1);break;
        case 'ArrowRight':if(vertical)return;next=seek(i,rtl?-1:1);break;
        case 'ArrowLeft':if(vertical)return;next=seek(i,rtl?1:-1);break;
        case 'ArrowDown':if(!vertical)return;next=seek(i,1);break;
        case 'ArrowUp':if(!vertical)return;next=seek(i,-1);break;
        case ' ':case 'Enter':next=i;break;
        default:return;
      }
      event.preventDefault();select(next,true);
    }
    const hashChanged=()=>{
      if(!active)return;
      const index=hashIndex();
      if(index>=0&&index!==selected&&select(index))panels[index].scrollIntoView({block:'nearest'});
    };
    list.addEventListener('click',guard,true);list.addEventListener('auxclick',guard,true);
    list.addEventListener('click',clicked);list.addEventListener('keydown',keydown);
    globalThis.addEventListener('hashchange',hashChanged);select(selected);
    const dispose=()=>{
      if(!active)return;active=false;
      list.removeEventListener('click',guard,true);list.removeEventListener('auxclick',guard,true);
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
    const isCurrent=()=>initialized.get(button)===dispose;
    const invoke=()=>{if(isCurrent())handler(isCurrent);};
    const dispose=()=>{
      if(!isCurrent())return;
      button.removeEventListener('click',invoke);
      button.hidden=previousHidden;
      priorControls===null?button.removeAttribute('aria-controls'):button.setAttribute('aria-controls',priorControls);
      initialized.delete(button);
    };
    initialized.set(button,dispose);button.addEventListener('click',invoke);return dispose;
  }
  function initDismiss(button){
    if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected dismiss button.');
    if(initialized.has(button))return initialized.get(button);
    const target=document.getElementById(button.dataset.esDismiss??'');
    const destination=document.getElementById(button.dataset.esFocusReturn??'');
    // Keep an alert available if a reliable focus destination was not supplied.
    if(!target||!target.hasAttribute('data-es-dismissible')||!target.contains(button)||!destination||target.contains(destination))return ()=>{};
    return connect(button,isCurrent=>{
      if(!focusable(destination))return;
      destination.focus({preventScroll:true});
      // Focus handlers may dispose or replace this enhancement synchronously.
      if(!isCurrent()||document.activeElement!==destination)return;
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
    const doc=nav.ownerDocument;
    const original=[[toggle,'hidden',toggle.getAttribute('hidden')],[toggle,'aria-expanded',toggle.getAttribute('aria-expanded')],[panel,'hidden',panel.getAttribute('hidden')],[nav,'data-es-navbar-ready',nav.getAttribute('data-es-navbar-ready')],[nav,'data-es-navbar-fixed',nav.getAttribute('data-es-navbar-fixed')]];
    const firstFocusable=()=>[...panel.querySelectorAll('a[href],summary,button,input:not([type=hidden]),select,textarea,[tabindex]')].find(e=>e.tabIndex>=0&&!e.matches(':disabled')&&!e.closest('[hidden],[inert],[aria-disabled="true"]')&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible');
    let open=false,active=true;
    const spacerId=nav.getAttribute('data-es-navbar-spacer');
    const spacer=spacerId?document.getElementById(spacerId):null;
    const fixed=nav.classList.contains('es-navbar--fixed')&&spacer?.classList.contains('es-navbar__spacer')&&!nav.contains(spacer);
    const oldOffset=fixed?spacer.style.getPropertyValue('--es-navbar-offset'):'',oldPriority=fixed?spacer.style.getPropertyPriority('--es-navbar-offset'):'';
    function size(){if(active&&fixed){const style=getComputedStyle(nav);const edge=nav.classList.contains('es-navbar--bottom')?style.insetBlockEnd:style.insetBlockStart;const gap=Number.parseFloat(edge)||0;spacer.style.setProperty('--es-navbar-offset',(nav.getBoundingClientRect().height+Math.max(0,gap))+'px');}}
    function apply(){
      if(!active)return;
      const inside=panel.contains(doc.activeElement), onToggle=doc.activeElement===toggle;
      toggle.hidden=!mobile.matches;panel.hidden=mobile.matches&&!open;toggle.setAttribute('aria-expanded',String(!panel.hidden));
      if(panel.hidden){
        panel.querySelectorAll('details[data-es-dropdown][open]').forEach(x=>x.open=false);
        if(inside&&!toggle.matches(':disabled'))toggle.focus();
      }
      if(active&&toggle.hidden&&onToggle)firstFocusable()?.focus();
      size();
    }
    function click(){if(active&&mobile.matches&&!toggle.matches(':disabled')){open=!open;apply();}}
    function key(e){if(active&&!e.defaultPrevented&&e.key==='Escape'&&mobile.matches&&open){const before=doc.activeElement;e.preventDefault();open=false;apply();if(active&&(doc.activeElement===before||doc.activeElement===doc.body||doc.activeElement===doc.documentElement)&&!toggle.matches(':disabled'))toggle.focus();}}
    function outside(e){if(active&&mobile.matches&&open&&!nav.contains(e.target)){open=false;apply();}}
    function resize(){if(active){open=false;apply();}}
    nav.setAttribute('data-es-navbar-ready','');
    if(fixed)nav.setAttribute('data-es-navbar-fixed','');
    const observer=fixed&&typeof ResizeObserver==='function'?new ResizeObserver(size):null;
    observer?.observe(nav);toggle.addEventListener('click',click);nav.addEventListener('keydown',key);document.addEventListener('click',outside);mobile.addEventListener('change',resize);window.addEventListener('resize',size);
    const dispose=()=>{
      if(!active)return;active=false;
      observer?.disconnect();toggle.removeEventListener('click',click);nav.removeEventListener('keydown',key);document.removeEventListener('click',outside);mobile.removeEventListener('change',resize);window.removeEventListener('resize',size);
      original.forEach(([e,n,v])=>v===null?e.removeAttribute(n):e.setAttribute(n,v));
      if(fixed){if(oldOffset)spacer.style.setProperty('--es-navbar-offset',oldOffset,oldPriority);else spacer.style.removeProperty('--es-navbar-offset');}
      initialized.delete(nav);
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
  let removalObserver=null;
  function unlock(dialog){
    active.delete(dialog);
    if(!active.size){document.documentElement.removeAttribute('data-es-drawer-lock');removalObserver?.disconnect();removalObserver=null;}
  }
  function lock(dialog){
    active.add(dialog);document.documentElement.setAttribute('data-es-drawer-lock','');
    // A framework host may unmount a dialog without invoking close().
    if(!removalObserver){
      removalObserver=new MutationObserver(()=>{
        for(const panel of [...active])if(!panel.isConnected){
          if(panel.open)panel.close();
          states.get(panel)?.closed();
        }
      });
      removalObserver.observe(document.documentElement,{childList:true,subtree:true});
    }
  }
  function state(dialog){
    if(states.has(dialog))return states.get(dialog);
    let opener=null,startedOutside=false;
    const controls=new Set();
    function outside(e){const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);}
    function pointer(e){startedOutside=outside(e);}
    function click(e){if(dialog.dataset.esDrawerDismiss==='outside'&&startedOutside&&outside(e))dialog.close();startedOutside=false;}
    function closed(){
      // Ignore a queued close event if this dialog was already reopened.
      if(dialog.open&&dialog.isConnected)return;
      unlock(dialog);controls.forEach(b=>b.setAttribute('aria-expanded','false'));
      const focused=document.activeElement;
      if(opener?.isConnected&&!opener.hidden&&!opener.disabled&&(!focused||focused===document.body||focused===document.documentElement||dialog.contains(focused)))opener.focus({preventScroll:true});
      opener=null;startedOutside=false;
    }
    dialog.addEventListener('pointerdown',pointer);dialog.addEventListener('click',click);dialog.addEventListener('close',closed);
    const value={controls,closed,open(button){
      if(dialog.open||button.disabled||!dialog.isConnected)return;
      opener=button;startedOutside=false;dialog.showModal();lock(dialog);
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
    let active=true;
    const sync=()=>{if(active)output.value=input.value+(input.getAttribute('data-es-range-suffix')??'');};
    const reset=()=>queueMicrotask(sync);const form=input.form;
    input.addEventListener('input',sync);input.addEventListener('change',sync);form?.addEventListener('reset',reset);sync();
    const dispose=()=>{if(!active)return;active=false;input.removeEventListener('input',sync);input.removeEventListener('change',sync);form?.removeEventListener('reset',reset);initialized.delete(input);};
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
      const doc=table.ownerDocument,focused=table.contains(doc.activeElement)?doc.activeElement:null;
      const selection=focused&&typeof focused.selectionStart==='number'?[focused.selectionStart,focused.selectionEnd,focused.selectionDirection]:null;
      for(const body of table.tBodies){
        const entries=[...body.rows].map((row,index)=>({row,index,key:value(row.cells[control.index],control.type)}));
        entries.sort((a,b)=>{
          if(a.key===null||b.key===null)return a.key===b.key?a.index-b.index:a.key===null?1:-1;
          const cmp=control.type==='text'?collator.compare(a.key,b.key):(a.key>b.key?1:a.key<b.key?-1:0);
          return cmp?cmp*direction:a.index-b.index;
        });
        // Move only rows that actually change position. Native moveBefore preserves
        // focus and element state; older engines keep the original nodes as well.
        for(let i=0;i<entries.length;i++){
          const row=entries[i].row,current=body.rows[i]??null;
          if(row===current)continue;
          if(body.isConnected&&typeof body.moveBefore==='function')body.moveBefore(row,current);
          else body.insertBefore(row,current);
        }
      }
      // On older engines, moving a focused row can reset focus to the document.
      // Never override a different control selected intentionally by application code.
      if(focused?.isConnected&&table.contains(focused)&&(doc.activeElement===doc.body||doc.activeElement===doc.documentElement)&&!focused.matches(':disabled')&&!focused.closest('[hidden],[inert]')){
        focused.focus({preventScroll:true});
        if(selection&&doc.activeElement===focused)focused.setSelectionRange(...selection);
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
      if(initialized.get(table)!==dispose)return;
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
 const oldInert=content.inert,oldAria=content.getAttribute('aria-hidden'),oldReady=details.getAttribute('data-es-spoiler-ready');let active=true;const sync=()=>{if(!active)return;content.inert=!details.open;if(details.open)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden','true');};sync();details.dataset.esSpoilerReady='';details.addEventListener('toggle',sync);
 const dispose=()=>{if(!active)return;active=false;details.removeEventListener('toggle',sync);if(oldReady===null)details.removeAttribute('data-es-spoiler-ready');else details.setAttribute('data-es-spoiler-ready',oldReady);content.inert=oldInert;if(oldAria===null)content.removeAttribute('aria-hidden');else content.setAttribute('aria-hidden',oldAria);initialized.delete(details);};initialized.set(details,dispose);return dispose;
}
 ns.spoiler=Object.freeze({init});const boot=()=>document.querySelectorAll('details[data-es-spoiler]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.overlay)return;
 const tips=new WeakMap(),pops=new WeakMap(),panels=new WeakMap(),opposite={above:'below',below:'above',left:'right',right:'left'};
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
  const original=target.getAttribute('aria-describedby'),originalPopover=tip.getAttribute('popover');const ids=(original??'').split(/\s+/).filter(Boolean);if(!ids.includes(tip.id))target.setAttribute('aria-describedby',[...ids,tip.id].join(' '));
  let hovered=false,focused=false,suppressed=false,manual=typeof tip.showPopover==='function';if(manual)tip.setAttribute('popover','manual');
  const place=()=>{if(root.hasAttribute('data-es-tooltip-open'))position(target,tip,root.dataset.esTooltipDirection||'above');};
  const hide=()=>{if(manual&&tip.matches(':popover-open'))tip.hidePopover();root.removeAttribute('data-es-tooltip-open');clean(tip);};
  const sync=()=>{if(!hovered&&!focused){suppressed=false;hide();return;}if(suppressed){hide();return;}root.setAttribute('data-es-tooltip-open','');if(manual&&!tip.matches(':popover-open')){try{tip.showPopover();}catch{manual=false;tip.removeAttribute('popover');}}place();};
  const enter=e=>{if(e.pointerType==='touch')return;hovered=true;sync();},leave=()=>{hovered=false;sync();},focus=()=>{focused=true;sync();},blur=e=>{if(!root.contains(e.relatedTarget)){focused=false;sync();}},escape=e=>{if(e.key==='Escape'&&root.hasAttribute('data-es-tooltip-open')){suppressed=true;hide();}};
  root.setAttribute('data-es-tooltip-ready','');root.addEventListener('pointerenter',enter);root.addEventListener('pointerleave',leave);root.addEventListener('focusin',focus);root.addEventListener('focusout',blur);document.addEventListener('keydown',escape);window.addEventListener('resize',place);window.addEventListener('scroll',place,{capture:true,passive:true});
  const dispose=()=>{if(tips.get(root)!==dispose)return;root.removeEventListener('pointerenter',enter);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',focus);root.removeEventListener('focusout',blur);document.removeEventListener('keydown',escape);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);hide();root.removeAttribute('data-es-tooltip-ready');if(originalPopover===null)tip.removeAttribute('popover');else tip.setAttribute('popover',originalPopover);if(original===null)target.removeAttribute('aria-describedby');else target.setAttribute('aria-describedby',original);tips.delete(root);};tips.set(root,dispose);return dispose;
 }
 // One native popover may have several invokers. Position it once, using
 // the actual opening source (with a click fallback for older native engines).
 function initPopover(trigger){
  if(!(trigger instanceof HTMLButtonElement))throw new TypeError('Expected popover button.');if(pops.has(trigger))return pops.get(trigger);
  const panel=trigger.popoverTargetElement;if(!panel||typeof panel.showPopover!=='function')return()=>{};
  let state=panels.get(panel);
  if(!state){
   const invokers=new Set();let anchor=null,pending=null,sequence=0;
   const valid=el=>invokers.has(el)&&el.isConnected&&el.popoverTargetElement===panel;
   const first=()=>[...invokers].find(valid)??null;
   const resolve=source=>valid(source)?source:valid(pending)?pending:valid(document.activeElement)?document.activeElement:first();
   const place=()=>{if(panel.matches(':popover-open')&&valid(anchor))position(anchor,panel,anchor.dataset.esPopoverDirection||'below');};
   const before=e=>{if(e.newState==='open')anchor=resolve(e.source);pending=null;};
   const sync=e=>{
    if(panel.matches(':popover-open')){
     if(valid(e?.source))anchor=e.source;else if(!valid(anchor))anchor=resolve(null);
     place();
    }else{clean(panel);anchor=null;pending=null;}
   };
   const note=invoker=>{pending=invoker;const current=++sequence;setTimeout(()=>{if(current===sequence)pending=null;},0);};
   panel.addEventListener('beforetoggle',before);panel.addEventListener('toggle',sync);
   window.addEventListener('resize',place);window.addEventListener('scroll',place,{capture:true,passive:true});
   state={add(invoker){invokers.add(invoker);if(panel.matches(':popover-open')&&!valid(anchor)){anchor=resolve(null);place();}},
    note,remove(invoker){invokers.delete(invoker);if(pending===invoker)pending=null;
     if(!invokers.size){panel.removeEventListener('beforetoggle',before);panel.removeEventListener('toggle',sync);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);clean(panel);panels.delete(panel);anchor=null;}
     else if(anchor===invoker){anchor=first();if(anchor)place();else clean(panel);}
    }};
   panels.set(panel,state);
  }
  const click=()=>state.note(trigger);trigger.addEventListener('click',click);state.add(trigger);
  const dispose=()=>{if(pops.get(trigger)!==dispose)return;trigger.removeEventListener('click',click);state.remove(trigger);pops.delete(trigger);};pops.set(trigger,dispose);return dispose;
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
  const indicatorGroup=own('.es-carousel__indicators')[0];
  const settings=own('[data-es-carousel-settings]')[0],placementSelect=own('select[data-es-carousel-placement-select]')[0],opacityInput=own('input[data-es-carousel-opacity-input]')[0],typeSelect=own('select[data-es-carousel-indicator-select]')[0];
  const placements=new Set(['inside-top','inside-bottom','inside-start','inside-end','outside-top','outside-bottom','outside-start','outside-end']);
  const changePlacement=()=>{if(!disposed&&placementSelect&&placements.has(placementSelect.value)){root.dataset.esCarouselPlacement=placementSelect.value;configure();}};
  const changeType=()=>{if(!disposed&&typeSelect&&['number','thumbnail','dot'].includes(typeSelect.value))root.dataset.esCarouselIndicatorType=typeSelect.value;};
  const arrowPlacements=['group','top','bottom','sides','top-center','bottom-center','start-center','end-center'];
  const settingsAttrs={ 'arrow-placement':arrowPlacements,'arrows':['show','hide','hover'],'indicators':['show','hide'],'caption-style':['panel','plain','shadow','stroke'] };
  const settingsStyles={ 'arrow-opacity':'range','indicator-opacity':'range','caption-background':'color','caption-text':'color','caption-outline':'color','caption-border':'color' };
  const originalArrowHidden=[prev.hidden,next.hidden],originalIndicatorsHidden=indicatorGroup?.hidden??false,originalTabIndex=root.getAttribute('tabindex');
  let ownsTabIndex=false,configurationObserver=null,placementObserver=null,lastViewportWidth=-1;
  function configure(){
   if(disposed)return;
   const requested=root.dataset.esCarouselArrowPlacement??'group',position=root.dataset.esCarouselPlacement??'';
   // If both groups explicitly request the same image edge, combine them rather than overlap.
   const onSide=position==='inside-start'||position==='inside-end';
   const sameEdge=(position==='inside-top'&&['top','top-center'].includes(requested))||(position==='inside-bottom'&&['bottom','bottom-center'].includes(requested))||(onSide&&(requested==='sides'||(position==='inside-start'&&requested==='start-center')||(position==='inside-end'&&requested==='end-center')));
   const indicatorsVisible=root.dataset.esCarouselIndicators!=='hide'&&!originalIndicatorsHidden&&indicators.length>0;
   const effective=!arrowPlacements.includes(requested)||sameEdge&&indicatorsVisible?'group':requested;
   if(root.hasAttribute('data-es-carousel-placement'))root.dataset.esCarouselEffectiveArrows=effective;
   else root.removeAttribute('data-es-carousel-effective-arrows');
   const active=root.ownerDocument.activeElement,hideArrows=root.dataset.esCarouselArrows==='hide';
   prev.hidden=hideArrows||originalArrowHidden[0];next.hidden=hideArrows||originalArrowHidden[1];
   if(indicatorGroup)indicatorGroup.hidden=root.dataset.esCarouselIndicators==='hide'||originalIndicatorsHidden;
   if(effective!=='group'&&!hideArrows&&root.hasAttribute('data-es-carousel-placement')){
    const boxes=[status,indicatorsVisible?indicatorGroup:null].filter(el=>el&&!el.hidden).map(el=>el.getBoundingClientRect());
    const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    const collision=[prev,next].filter(el=>!el.hidden).some(el=>boxes.some(b=>overlaps(el.getBoundingClientRect(),b)));
    if(collision)root.dataset.esCarouselEffectiveArrows='group';
   }

   const none=prev.hidden&&next.hidden&&(!indicatorGroup||indicatorGroup.hidden||!indicators.length);
   if(none&&!ownsTabIndex&&originalTabIndex===null){root.tabIndex=0;ownsTabIndex=true;}
   else if(!none&&ownsTabIndex){root.removeAttribute('tabindex');ownsTabIndex=false;}
   const hiddenFocus=(active===prev&&prev.hidden)||(active===next&&next.hidden)||(indicatorGroup?.hidden&&indicatorGroup.contains(active));
   if(hiddenFocus){const target=(!indicatorGroup?.hidden?indicators.find(b=>Number(b.dataset.esCarouselGo)===index):null)||(!prev.hidden?prev:null)||(!next.hidden?next:null)||toggle||root;if(target===root&&!root.hasAttribute('tabindex')){root.tabIndex=-1;ownsTabIndex=true;}target.focus();}
  }
  const settingChange=e=>{if(disposed||!(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement))return;const el=e.target;if(el.closest('[data-es-carousel]')!==root)return;const attr=el.dataset.esCarouselConfig,style=el.dataset.esCarouselStyle;if(attr&&settingsAttrs[attr]?.includes(el.value)){root.setAttribute('data-es-carousel-'+attr,el.value);configure();}else if(style&&settingsStyles[style]){const value=settingsStyles[style]==='range'?Math.max(0,Math.min(100,Number(el.value)))+'%':(/^#[a-f0-9]{6}$/i.test(el.value)?el.value:null);if(value&&!value.startsWith('NaN'))root.style.setProperty('--es-carousel-'+style,value);}};

  const changeOpacity=()=>{if(disposed||!opacityInput)return;const value=Number(opacityInput.value);if(Number.isFinite(value))root.style.setProperty('--es-carousel-control-opacity',Math.max(0,Math.min(100,value))+'%');};
  const valid=indicators.every(e=>/^\d+$/.test(e.dataset.esCarouselGo)&&Number(e.dataset.esCarouselGo)<slides.length);if(!valid)return()=>{};
  const original=new Map();const remember=(el,attrs)=>{if(el)original.set(el,attrs.map(a=>[a,el.getAttribute(a)]));};
  remember(root,['data-es-carousel-ready','data-es-carousel-playing','data-es-carousel-rotating','data-es-carousel-effective-arrows','tabindex']);remember(controls,['hidden']);remember(settings,['hidden']);remember(indicatorGroup,['hidden']);remember(status,['hidden','aria-live']);remember(toggle,['hidden']);slides.forEach(s=>remember(s,['hidden']));[prev,next].forEach(b=>remember(b,['aria-disabled','hidden']));indicators.forEach(b=>remember(b,['aria-current']));const originalText=status?.textContent??'',toggleText=toggle?.textContent??'';const titleOut=status?.querySelector('[data-es-carousel-status-title]'),descriptionOut=status?.querySelector('[data-es-carousel-status-description]'),richStatus=!!titleOut&&!!descriptionOut,originalTitle=titleOut?.textContent??'',originalDescription=descriptionOut?.textContent??'';
  const loop=root.dataset.esCarouselLoop==='true';let index=Number(root.dataset.esCarouselStart??0);if(!Number.isInteger(index)||index<0||index>=slides.length)index=0;
  const initialFocus=root.ownerDocument.activeElement,focusInside=root.contains(initialFocus);
  const focusedSlide=slides.findIndex(slide=>slide.contains(initialFocus));
  // Dynamic initialization must not hide a slide that already owns keyboard focus.
  if(focusedSlide>=0)index=focusedSlide;
  const playLabel=toggle?.dataset.esCarouselPlayLabel,pauseLabel=toggle?.dataset.esCarouselPauseLabel;
  // Autoplay requires an explicitly enabled, labeled control; otherwise manual mode remains unchanged.
  const auto=root.dataset.esCarouselAutoplay==='true'&&!!toggle&&!!playLabel&&!!pauseLabel;
  const raw=Number(root.dataset.esCarouselInterval??5000),interval=Number.isFinite(raw)&&raw>=1000?Math.min(raw,3600000):5000;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');let playing=auto&&!motion.matches&&(!focusInside||initialFocus===toggle),hovered=false,focusBlocked=focusInside,inView=!('IntersectionObserver' in window),timer=null,disposed=false,observer=null;
  function select(requested){if(disposed||!Number.isInteger(requested))return false;const i=loop?(requested+slides.length)%slides.length:Math.max(0,Math.min(slides.length-1,requested));if(i<0||i>=slides.length)return false;index=i;slides.forEach((s,j)=>{s.hidden=j!==index;});prev.setAttribute('aria-disabled',String(!loop&&index===0));next.setAttribute('aria-disabled',String(!loop&&index===slides.length-1));indicators.forEach(b=>{if(Number(b.dataset.esCarouselGo)===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});if(status){const slide=slides[index],label=slide.getAttribute('aria-label')??slide.dataset.esCarouselLabel??'';if(richStatus){titleOut.textContent=slide.dataset.esCarouselTitle??label;descriptionOut.textContent=slide.dataset.esCarouselDescription??'';}else status.textContent=label;}if(configurationObserver)configure();return true;}
  function sync(){if(!auto||disposed)return;if(timer!==null){clearTimeout(timer);timer=null;}if(!loop&&index===slides.length-1)playing=false;
   root.setAttribute('data-es-carousel-playing',String(playing));const label=playing?pauseLabel:playLabel;if(toggle.textContent!==label)toggle.textContent=label;
   const rotate=playing&&!hovered&&!focusBlocked&&inView&&!document.hidden;
   root.setAttribute('data-es-carousel-rotating',String(rotate));if(status)status.setAttribute('aria-live',rotate?'off':'polite');
   if(rotate)timer=setTimeout(()=>{timer=null;if(!disposed){select(index+1);sync();}},interval);
  }
  function setPlaying(value){if(!auto||disposed)return;playing=value;if(value&&!loop&&index===slides.length-1)select(0);sync();}
  function manual(index){if(auto)setPlaying(false);select(index);sync();}
  const click=e=>{if(!(e.target instanceof Element))return;const b=e.target.closest('button');if(!b||b.getAttribute('aria-disabled')==='true')return;if(auto&&b===toggle){focusBlocked=false;setPlaying(!playing);}else if(b===prev)manual(index-1);else if(b===next)manual(index+1);else if(indicators.includes(b))manual(Number(b.dataset.esCarouselGo));};
  const key=e=>{if(e.target!==root&&![prev,next,...indicators].includes(e.target))return;let update;const rtl=getComputedStyle(root).direction==='rtl';switch(e.key){case 'ArrowRight':update=index+(rtl?-1:1);break;case 'ArrowLeft':update=index+(rtl?1:-1);break;case 'ArrowUp':if(!indicators.includes(e.target)||!/(?:-start|-end)$/.test(root.dataset.esCarouselPlacement??''))return;update=index-1;break;case 'ArrowDown':if(!indicators.includes(e.target)||!/(?:-start|-end)$/.test(root.dataset.esCarouselPlacement??''))return;update=index+1;break;case 'Home':update=0;break;case 'End':update=slides.length-1;break;default:return;}e.preventDefault();manual(update);};
  const enter=e=>{if(e.pointerType!=='touch'){hovered=true;sync();}},leave=()=>{hovered=false;sync();};
  const focusIn=e=>{focusBlocked=true;if(e.target!==toggle)playing=false;sync();},focusOut=e=>{if(!root.contains(e.relatedTarget)){focusBlocked=false;sync();}},visibility=()=>sync(),motionChange=e=>{if(e.matches)setPlaying(false);};
  root.setAttribute('data-es-carousel-ready','');controls.hidden=false;if(settings)settings.hidden=false;if(placementSelect)placementSelect.addEventListener('change',changePlacement);if(opacityInput)opacityInput.addEventListener('input',changeOpacity);if(typeSelect)typeSelect.addEventListener('change',changeType);if(status)status.hidden=false;controls.addEventListener('click',click);root.addEventListener('keydown',key);select(index);if(settings){settings.addEventListener('change',settingChange);settings.addEventListener('input',settingChange);}configure();configurationObserver=new MutationObserver(configure);configurationObserver.observe(root,{attributes:true,attributeFilter:['data-es-carousel-placement','data-es-carousel-arrow-placement','data-es-carousel-arrows','data-es-carousel-indicators','data-es-carousel-indicator-type','data-es-carousel-caption-style']});const viewport=own('.es-carousel__viewport')[0];if(viewport&&'ResizeObserver' in window){placementObserver=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width??0;if(width!==lastViewportWidth){lastViewportWidth=width;configure();}});placementObserver.observe(viewport);}
  if(auto){toggle.hidden=false;root.addEventListener('pointerenter',enter);root.addEventListener('pointerleave',leave);root.addEventListener('focusin',focusIn);root.addEventListener('focusout',focusOut);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',motionChange);if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting??false;sync();});observer.observe(root);}sync();}
  const dispose=()=>{if(disposed)return;disposed=true;if(timer!==null)clearTimeout(timer);observer?.disconnect();controls.removeEventListener('click',click);root.removeEventListener('keydown',key);configurationObserver?.disconnect();placementObserver?.disconnect();settings?.removeEventListener('change',settingChange);settings?.removeEventListener('input',settingChange);placementSelect?.removeEventListener('change',changePlacement);opacityInput?.removeEventListener('input',changeOpacity);typeSelect?.removeEventListener('change',changeType);if(auto){root.removeEventListener('pointerenter',enter);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',focusIn);root.removeEventListener('focusout',focusOut);document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',motionChange);}for(const [el,attrs]of original)for(const [name,value]of attrs){if(value===null)el.removeAttribute(name);else el.setAttribute(name,value);}if(status){if(richStatus){titleOut.textContent=originalTitle;descriptionOut.textContent=originalDescription;}else status.textContent=originalText;}if(toggle)toggle.textContent=toggleText;initialized.delete(root);};initialized.set(root,dispose);return dispose;
 }
 ns.carousel=Object.freeze({init});const boot=()=>document.querySelectorAll('[data-es-carousel]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.toast)return;
  const initialized=new WeakMap();
  function init(toast){
    if(!(toast instanceof HTMLElement))throw new TypeError('Expected toast element.');
    if(initialized.has(toast))return initialized.get(toast).dispose;
    const message=toast.querySelector('[data-es-toast-message]');
    const live=document.getElementById(toast.dataset.esToastLive??'');
    const duration=Math.max(5000,Number(toast.dataset.esToastDuration)||0);
    const auto=Number(toast.dataset.esToastDuration)>0;
    const buttons=Array.from(document.querySelectorAll('button[data-es-toast-show]')).filter(button=>toast.id&&button.dataset.esToastShow===toast.id);
    const buttonStates=buttons.map(button=>[button,button.hidden,button.getAttribute('aria-controls')]),initialHidden=toast.hidden;
    buttons.forEach(button=>{button.hidden=false;button.setAttribute('aria-controls',toast.id);});
    let timer,frame,remaining=duration,started=0,trigger=null,hover=false,focus=false,active=true;
    const cancelAnnouncement=()=>{if(frame!==undefined){cancelAnimationFrame(frame);frame=undefined;}};
    const stop=()=>{if(timer!==undefined){clearTimeout(timer);timer=undefined;remaining=Math.max(0,remaining-(Date.now()-started));}};
    const schedule=()=>{if(active&&auto&&!hover&&!focus&&!toast.hidden){stop();started=Date.now();timer=setTimeout(close,remaining);}};
    function close(){
      if(!active)return;
      stop();cancelAnnouncement();
      const destination=toast.contains(document.activeElement)&&trigger?.isConnected&&!trigger.closest('[hidden],[inert]')&&!trigger.matches(':disabled')?trigger:null;
      toast.hidden=true;hover=false;focus=false;trigger=null;
      destination?.focus({preventScroll:true});
    }
    function show(source){
      if(!active)return;
      stop();cancelAnnouncement();trigger=source instanceof HTMLElement?source:document.activeElement instanceof HTMLElement&&!toast.contains(document.activeElement)?document.activeElement:null;remaining=duration;
      toast.hidden=false;
      // Hiding a hovered toast need not dispatch a pointerleave event.
      hover=toast.matches(':hover');focus=toast.contains(document.activeElement);
      if(live&&message){live.textContent='';frame=requestAnimationFrame(()=>{frame=undefined;if(active&&!toast.hidden&&live.isConnected)live.textContent=message.textContent;});}
      schedule();
    }
    const click=e=>{
      const button=e.target instanceof Element?e.target.closest('button'):null;
      if(!button)return;
      if(toast.id&&button.dataset.esToastShow===toast.id){show(button);}
      else if(toast.contains(button)&&button.hasAttribute('data-es-toast-close'))close();
    };
    const enter=()=>{hover=true;stop();},leave=()=>{hover=false;schedule();};
    const focusIn=()=>{focus=true;stop();},focusOut=e=>{if(!toast.contains(e.relatedTarget)){focus=false;schedule();}};
    document.addEventListener('click',click);
    toast.addEventListener('pointerenter',enter);toast.addEventListener('pointerleave',leave);
    toast.addEventListener('focusin',focusIn);toast.addEventListener('focusout',focusOut);
    const dispose=()=>{if(!active)return;active=false;stop();cancelAnnouncement();toast.hidden=initialHidden;for(const [button,hidden,controls] of buttonStates){button.hidden=hidden;controls===null?button.removeAttribute("aria-controls"):button.setAttribute("aria-controls",controls);}document.removeEventListener('click',click);toast.removeEventListener('pointerenter',enter);toast.removeEventListener('pointerleave',leave);toast.removeEventListener('focusin',focusIn);toast.removeEventListener('focusout',focusOut);initialized.delete(toast);};
    initialized.set(toast,{dispose,show,close});return dispose;
  }
  function show(toast,source){init(toast);initialized.get(toast).show(source);}
  function close(toast){init(toast);initialized.get(toast).close();}
  ns.toast=Object.freeze({init,show,close});
  const boot=()=>document.querySelectorAll('[data-es-toast]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.accordion)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected accordion.');
    if(initialized.has(root))return initialized.get(root);
    const panels=()=>Array.from(root.children).filter(el=>el instanceof HTMLDetailsElement);
    const summaries=()=>panels().map(el=>el.querySelector(':scope > summary')).filter(e=>e&&e.tabIndex>=0&&!e.closest('[hidden],[inert],[aria-disabled="true"]')&&e.getClientRects().length&&getComputedStyle(e).visibility==='visible');
    const single=()=>root.dataset.esAccordion==='single';
    let active=true;
    // The native toggle event is deferred; the last open mutation in a batch
    // represents the latest selection, not the first toggle event delivered.
    const observer=new MutationObserver(records=>{
      if(!active||!single())return;
      let chosen=null;
      for(let i=records.length-1;i>=0&&!chosen;i--){
        const r=records[i];
        if(r.type==='attributes'&&r.oldValue===null&&r.target instanceof HTMLDetailsElement&&r.target.parentElement===root&&r.target.open)chosen=r.target;
        else if(r.type==='childList'&&r.target===root)chosen=[...r.addedNodes].reverse().find(e=>e instanceof HTMLDetailsElement&&e.parentElement===root&&e.open);
      }
      if(chosen)panels().filter(el=>el!==chosen&&el.open).forEach(el=>{el.open=false;});
    });
    const key=e=>{
      if(!active||e.defaultPrevented)return;
      const items=summaries(),index=items.indexOf(e.target);if(index<0)return;
      const next={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1}[e.key];
      if(next===undefined)return;e.preventDefault();items[next].focus();
    };
    if(single()){const open=panels().filter(el=>el.open);open.slice(1).forEach(el=>{el.open=false;});}
    observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['open'],attributeOldValue:true});root.addEventListener('keydown',key);
    const dispose=()=>{if(!active)return;active=false;observer.disconnect();root.removeEventListener('keydown',key);initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.accordion=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-accordion]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.stepper)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected stepper.');
    if(initialized.has(root))return initialized.get(root);
    const pages=Array.from(root.querySelectorAll(':scope > [data-es-step]'));
    const marks=Array.from(root.querySelectorAll(':scope > .es-stepper__steps > li'));
    if(!pages.length||marks.length!==pages.length)return()=>{};
    const next=root.querySelector(':scope > .es-stepper__actions [data-es-step-next]');
    const prev=root.querySelector(':scope > .es-stepper__actions [data-es-step-prev]');
    const complete=root.querySelector(':scope > .es-stepper__actions [data-es-step-complete]');
    if(!next||!prev)return()=>{};
    let current=0,active=true,invalidTimer=null;
    const resetTimers=new Set(),original=new Map();
    function remember(el,attrs){if(el&&!original.has(el))original.set(el,attrs.map(n=>[n,el.getAttribute(n)]));}
    remember(root,['data-es-stepper-ready']);
    pages.forEach(page=>remember(page,['hidden']));
    marks.forEach(mark=>remember(mark,['aria-current','data-es-step-completed']));
    [next,prev,complete].forEach(action=>remember(action,['hidden']));
    const generatedTabindex=new Set();
    const valid=()=>Array.from(pages[current].querySelectorAll('input,select,textarea')).every(el=>active&&(!el.willValidate||el.reportValidity()));
    function render(focus){
      if(!active)return;
      pages.forEach((page,i)=>{page.hidden=i!==current;});
      marks.forEach((mark,i)=>{
        if(i===current)mark.setAttribute('aria-current','step');else mark.removeAttribute('aria-current');
        mark.toggleAttribute('data-es-step-completed',i<current);
      });
      prev.hidden=current===0;next.hidden=current===pages.length-1;if(complete)complete.hidden=current!==pages.length-1;
      if(focus){
        const heading=pages[current].querySelector('h2,h3,h4,legend')??pages[current];
        if(!heading.hasAttribute('tabindex')){generatedTabindex.add(heading);heading.tabIndex=-1;}
        heading.focus();
      }
      // Focusing a heading can synchronously invoke application teardown.
      if(active)root.dispatchEvent(new CustomEvent('es:stepchange',{detail:{index:current},bubbles:true}));
    }
    function forward(){
      if(!active||next.matches(':disabled')||current>=pages.length-1)return;
      const from=current;
      if(valid()&&active&&current===from){current++;render(true);}
    }
    function backward(){if(active&&!prev.matches(':disabled')&&current>0){current--;render(true);}}
    const form=root.closest('form');
    function invalid(e){
      if(!active||invalidTimer!==null)return;
      const index=pages.findIndex(page=>page.contains(e.target));
      if(index<0)return;
      // Native validation dispatches one invalid event per failing field in a
      // single attempt. Keep the first erroneous step visible for native focus.
      invalidTimer=setTimeout(()=>{invalidTimer=null;},0);
      if(index!==current){current=index;render(false);}
    }
    function reset(event){
      // A later listener may cancel reset; wait until dispatch has finished.
      const id=setTimeout(()=>{resetTimers.delete(id);if(active&&!event.defaultPrevented){current=0;render(false);}},0);
      resetTimers.add(id);
    }
    const dispose=()=>{
      if(!active)return;active=false;
      if(invalidTimer!==null)clearTimeout(invalidTimer);
      resetTimers.forEach(id=>clearTimeout(id));resetTimers.clear();
      next.removeEventListener('click',forward);prev.removeEventListener('click',backward);
      form?.removeEventListener('invalid',invalid,true);form?.removeEventListener('reset',reset);
      original.forEach((attrs,el)=>attrs.forEach(([n,v])=>v===null?el.removeAttribute(n):el.setAttribute(n,v)));
      generatedTabindex.forEach(heading=>heading.removeAttribute('tabindex'));
      initialized.delete(root);
    };
    next.addEventListener('click',forward);prev.addEventListener('click',backward);
    form?.addEventListener('invalid',invalid,true);form?.addEventListener('reset',reset);
    // Register the instance before the initial stepchange can call init again.
    initialized.set(root,dispose);root.setAttribute('data-es-stepper-ready','');render(false);
    return dispose;
  }
  ns.stepper=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-stepper]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.selectsearch)return;
  const initialized=new WeakMap();
  const optionStates=new WeakMap();
  const normalize=text=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase().trim();
  function init(search){
    if(!(search instanceof HTMLInputElement)||search.type!=='search')throw new TypeError('Expected search input.');
    if(initialized.has(search))return initialized.get(search);
    const select=document.getElementById(search.dataset.esSelectSearch??'');
    if(!(select instanceof HTMLSelectElement)||(select.size<2&&!select.multiple))return()=>{};
    const original=new Set(),owner={};const previousHidden=search.hidden,previousControls=search.getAttribute('aria-controls'),forms=new Set([search.form,select.form].filter(Boolean));
    let active=true;
    const release=option=>{
      const record=optionStates.get(option);
      if(record?.owner===owner){option.hidden=record.hidden;optionStates.delete(option);}
      original.delete(option);
    };
    const update=()=>{
      if(!active)return;
      const query=normalize(search.value),current=new Set(select.options);
      for(const option of original)if(!current.has(option))release(option);
      for(const option of current){
        let record=optionStates.get(option);
        // When an option moves, the new owner inherits its authored visibility,
        // never the temporary visibility written by the previous filter.
        if(record?.owner!==owner){record={owner,hidden:record?.hidden??option.hidden};optionStates.set(option,record);}
        original.add(option);
        const hidden=record.hidden||(!option.selected&&query!==''&&!normalize(option.label).includes(query));
        if(option.hidden!==hidden)option.hidden=hidden;
      }
    };
    const reset=()=>queueMicrotask(update);
    search.hidden=false;search.setAttribute('aria-controls',select.id);
    search.addEventListener('input',update);select.addEventListener('change',update);forms.forEach(form=>form.addEventListener('reset',reset));
    const observer=new MutationObserver(update);
    // Ignore hidden, which is an output of the filter rather than an input.
    observer.observe(select,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['label','selected']});
    update();
    const dispose=()=>{if(!active)return;active=false;observer.disconnect();search.removeEventListener('input',update);select.removeEventListener('change',update);forms.forEach(form=>form.removeEventListener('reset',reset));for(const option of original)release(option);search.hidden=previousHidden;previousControls===null?search.removeAttribute('aria-controls'):search.setAttribute('aria-controls',previousControls);initialized.delete(search);};
    initialized.set(search,dispose);return dispose;
  }
  ns.selectsearch=Object.freeze({init});
  const boot=()=>document.querySelectorAll('input[type=search][data-es-select-search]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.dropzone)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected file drop zone.');
    if(initialized.has(root))return initialized.get(root);
    const owns=e=>e instanceof Element&&root.contains(e)&&(e.closest('[data-es-dropzone]')===root||!e.closest('[data-es-dropzone]'));
    const own=selector=>[...root.querySelectorAll(selector)].find(owns);
    const input=own('input[type=file]'),output=own('[data-es-dropzone-files]');
    if(!input)return()=>{};
    const error=own('[data-es-dropzone-error]'),form=input.form,oldOutput=output?.textContent,oldError=error?.hidden,oldDrag=root.getAttribute('data-es-dragover');
    let active=true;
    const disabled=()=>input.matches(':disabled');
    const reject=files=>{if(error)error.hidden=false;root.dispatchEvent(new CustomEvent('es:filerejected',{bubbles:true,detail:{files}}));};
    const files=e=>e.dataTransfer?.types?.includes('Files');
    const accepts=file=>{
      const rules=input.accept.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
      return !rules.length||rules.some(rule=>rule.startsWith('.')?file.name.toLowerCase().endsWith(rule):rule.endsWith('/*')?file.type.toLowerCase().startsWith(rule.slice(0,-1)):file.type.toLowerCase()===rule);
    };
    const update=()=>{if(!active)return;if(error)error.hidden=true;if(output)output.textContent=Array.from(input.files??[],file=>file.name).join(', ');};
    const over=e=>{if(!active||!files(e))return;if(!owns(e.target)){root.removeAttribute('data-es-dragover');return;}e.preventDefault();e.dataTransfer.dropEffect=disabled()?'none':'copy';root.toggleAttribute('data-es-dragover',!disabled());};
    const leave=e=>{if(!owns(e.relatedTarget))root.removeAttribute('data-es-dragover');};
    const drop=e=>{
      if(!active||!owns(e.target)||!files(e))return;e.preventDefault();root.removeAttribute('data-es-dragover');if(disabled())return;
      const dropped=Array.from(e.dataTransfer.files);
      if(!dropped.length||dropped.some(file=>!accepts(file))||(!input.multiple&&dropped.length>1)){reject(dropped);return;}
      try{const dt=new DataTransfer();dropped.forEach(file=>dt.items.add(file));input.files=dt.files;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}catch{reject(dropped);}
    };
    const reset=()=>queueMicrotask(update);
    root.addEventListener('dragover',over);root.addEventListener('dragleave',leave);root.addEventListener('drop',drop);
    input.addEventListener('change',update);form?.addEventListener('reset',reset);update();
    const dispose=()=>{if(!active)return;active=false;root.removeEventListener('dragover',over);root.removeEventListener('dragleave',leave);root.removeEventListener('drop',drop);input.removeEventListener('change',update);form?.removeEventListener('reset',reset);oldDrag===null?root.removeAttribute('data-es-dragover'):root.setAttribute('data-es-dragover',oldDrag);if(output)output.textContent=oldOutput;if(error)error.hidden=oldError;initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.dropzone=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-dropzone]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.daterange)return;
  const initialized=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected date range.');
    if(initialized.has(root))return initialized.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].find(e=>e.closest('[data-es-date-range]')===root||!e.closest('[data-es-date-range]'));
    const start=own('input[type=date][data-es-date-start]'),end=own('input[type=date][data-es-date-end]');
    if(!start||!end)return()=>{};
    const startMax=start.getAttribute('max'),endMin=end.getAttribute('min'),forms=new Set([start.form,end.form].filter(Boolean));
    let active=true;
    const restore=(input,attr,value)=>value===null?input.removeAttribute(attr):input.setAttribute(attr,value);
    const probe=root.ownerDocument.createElement('input');probe.type='date';
    const dateKey=value=>{
      // Let the browser reject invalid authored dates, then compare their
      // numeric calendar parts without assuming a four-digit year.
      probe.value=value??'';
      if(!probe.value)return null;
      const [year,month,day]=probe.value.split('-').map(part=>BigInt(part));
      return year*10000n+month*100n+day;
    };
    const bound=(authored,value,lower)=>{
      const actual=dateKey(value);
      if(actual===null)return authored;
      const baseline=dateKey(authored);
      if(baseline===null)return value;
      return (lower?actual>baseline:actual<baseline)?value:authored;
    };
    const update=()=>{
      if(!active)return;
      restore(end,'min',bound(endMin,start.value,true));
      restore(start,'max',bound(startMax,end.value,false));
    };
    const reset=()=>queueMicrotask(update);
    for(const input of [start,end]){input.addEventListener('input',update);input.addEventListener('change',update);}
    forms.forEach(form=>form.addEventListener('reset',reset));update();
    const dispose=()=>{if(!active)return;active=false;for(const input of [start,end]){input.removeEventListener('input',update);input.removeEventListener('change',update);}forms.forEach(form=>form.removeEventListener('reset',reset));restore(start,'max',startMax);restore(end,'min',endMin);initialized.delete(root);};
    initialized.set(root,dispose);return dispose;
  }
  ns.daterange=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-date-range]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.chip)return;
  const initialized=new WeakMap();
  const groupSelector='[data-es-chip-group]';
  const chipSelector='[data-es-chip]';
  const buttonSelector='button[data-es-chip-remove]';
  const belongs=(element,group)=>element.closest(groupSelector)===group;
  const focusable=element=>element instanceof HTMLElement&&element.isConnected&&!element.closest('[hidden],[inert]')&&!element.matches(':disabled')&&element.getClientRects().length>0;
  function init(group){
    if(!(group instanceof HTMLElement)||!group.matches(groupSelector))throw new TypeError('Expected chip group.');
    if(initialized.has(group))return initialized.get(group);
    const previousTabIndex=group.getAttribute('tabindex');
    if(previousTabIndex===null)group.setAttribute('tabindex','-1');
    const originalButtons=new Map();
    let active=true;
    const chipButtons=()=>Array.from(group.querySelectorAll(buttonSelector)).filter(button=>belongs(button,group)&&button.closest(chipSelector));
    // Hidden controls preserve a useful, static fallback without JavaScript.
    const reveal=()=>{
      if(!active)return;
      for(const [button] of originalButtons)if(!group.contains(button))originalButtons.delete(button);
      for(const button of chipButtons()){
        if(!originalButtons.has(button))originalButtons.set(button,button.hidden);
        button.hidden=false;
      }
    };
    const observer=new MutationObserver(reveal);
    observer.observe(group,{childList:true,subtree:true});
    reveal();
    const focusCandidates=chip=>{
      return Array.from(chip.querySelectorAll(buttonSelector+', input, button, a[href], [tabindex]')).filter(e=>e.closest(chipSelector)===chip&&focusable(e)&&e.tabIndex>=0);
    };
    function click(event){
      const button=event.target instanceof Element?event.target.closest(buttonSelector):null;
      if(!active||!button||!group.contains(button)||!belongs(button,group)||button.matches(':disabled'))return;
      const chip=button.closest(chipSelector);
      if(!chip||!group.contains(chip)||!belongs(chip,group))return;
      event.preventDefault();
      const detail={chip,group,value:chip.dataset.esChipValue??null};
      if(!chip.dispatchEvent(new CustomEvent('enderstyle:chip-before-remove',{bubbles:true,cancelable:true,detail})))return;
      if(!active||!chip.isConnected||!group.contains(chip)||!belongs(chip,group)||!chip.contains(button)||!belongs(button,group)||button.matches(':disabled'))return;
      const focused=chip.contains(document.activeElement);
      const chips=Array.from(group.querySelectorAll(chipSelector)).filter(item=>belongs(item,group));
      const index=chips.indexOf(chip);
      const following=chips.slice(index+1);
      const preceding=chips.slice(0,index).reverse();
      const candidates=[...following,...preceding].flatMap(focusCandidates);
      chip.remove();
      if(!active)return;
      // Do not steal focus deliberately transferred by a removal or focus callback.
      const lostFocus=()=>!document.activeElement||document.activeElement===document.body||document.activeElement===document.documentElement;
      if(focused&&lostFocus()){
        for(const candidate of candidates){
          if(!focusable(candidate)||!belongs(candidate,group))continue;
          candidate.focus({preventScroll:true});
          if(!active)return;
          if(!lostFocus())break;
        }
        if(lostFocus())group.focus({preventScroll:true});
      }
      if(!active)return;
      group.dispatchEvent(new CustomEvent('enderstyle:chip-removed',{bubbles:true,detail}));
    }
    group.addEventListener('click',click);
    const dispose=()=>{
      if(!active)return;
      active=false;observer.disconnect();
      group.removeEventListener('click',click);
      for(const [button,hidden] of originalButtons)if(button.isConnected&&belongs(button,group))button.hidden=hidden;
      previousTabIndex===null?group.removeAttribute('tabindex'):group.setAttribute('tabindex',previousTabIndex);
      initialized.delete(group);
    };
    initialized.set(group,dispose);
    return dispose;
  }
  ns.chip=Object.freeze({init});
  const boot=()=>document.querySelectorAll(groupSelector).forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.password)return;
  const initialized=new WeakMap();
  // Small, intentionally conservative local estimate. It is not a security
  // guarantee or a substitute for server-side password policy and breach checks.
  function score(value){
    const characters=Array.from(value);
    const length=characters.length;
    if(!length)return 0;
    const unique=new Set(characters).size;
    const variety=[/\p{Ll}/u,/\p{Lu}/u,/\p{N}/u,/[^\p{L}\p{N}\s]/u].filter(pattern=>pattern.test(value)).length;
    if(length<8||unique<4)return 1;
    if(length>=16&&unique>=8)return 4;
    if(length>=12&&unique>=6)return 3;
    if(length>=10&&unique>=5&&variety>=2)return 3;
    return 2;
  }
  const restore=(element,attribute,value)=>value===null?element.removeAttribute(attribute):element.setAttribute(attribute,value);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected password field.');
    if(initialized.has(root))return initialized.get(root);
    // A nested password widget owns its own native controls and feedback.
    const allOwn=(selector,container=root)=>Array.from(container.querySelectorAll(selector)).filter(element=>element.closest('[data-es-password]')===root);
    const own=(selector,container=root)=>allOwn(selector,container)[0];
    const input=own('input[type=password]');
    if(!(input instanceof HTMLInputElement))return()=>{};
    const toggle=own('button[data-es-password-toggle]');
    const canToggle=toggle instanceof HTMLButtonElement&&toggle.type==='button'&&
      !!toggle.dataset.esPasswordShowLabel?.trim()&&!!toggle.dataset.esPasswordHideLabel?.trim();
    const showNodes=canToggle?allOwn('[data-es-password-show]',toggle):[];
    const hideNodes=canToggle?allOwn('[data-es-password-hide]',toggle):[];
    const strength=own('[data-es-password-strength]'),meter=strength?own('meter',strength):undefined,
      status=strength?own('[data-es-password-status]',strength):undefined;
    const canEstimate=strength instanceof HTMLElement&&meter instanceof HTMLMeterElement;
    const labels=status?['empty','weak','fair','good','strong'].map(key=>status.getAttribute('data-es-password-'+key)):null;
    const hasLabels=labels?.every(label=>label!==null);
    const previousToggle=canToggle?{hidden:toggle.hidden,disabled:toggle.disabled,label:toggle.getAttribute('aria-label'),controls:toggle.getAttribute('aria-controls'),nodes:[...showNodes,...hideNodes].map(e=>[e,e.hidden])}:null;
    const previousStrength=canEstimate?{hidden:strength.hidden,level:strength.getAttribute('data-es-password-level'),attributes:['min','max','value','low','high','optimum'].map(name=>[name,meter.getAttribute(name)]),status:status?.textContent}:null;
    let active=true;
    function setVisible(visible){
      const selection=[input.selectionStart,input.selectionEnd,input.selectionDirection];
      const focused=document.activeElement===input;
      input.type=visible?'text':'password';
      if(focused&&document.activeElement!==input)input.focus({preventScroll:true});
      if(selection[0]!==null&&selection[1]!==null)input.setSelectionRange(selection[0],selection[1],selection[2]??'none');
      if(canToggle){
        toggle.setAttribute('aria-label',visible?toggle.dataset.esPasswordHideLabel:toggle.dataset.esPasswordShowLabel);
        showNodes.forEach(node=>{node.hidden=visible;});hideNodes.forEach(node=>{node.hidden=!visible;});
      }
    }
    function update(){
      if(!active)return;
      if(canToggle){
        toggle.disabled=previousToggle.disabled||input.matches(':disabled');
        if(toggle.disabled&&input.type==='text')setVisible(false);
      }
      if(canEstimate){
        const level=score(input.value);
        meter.value=level;
        strength.dataset.esPasswordLevel=String(level);
        if(status&&hasLabels&&status.textContent!==labels[level])status.textContent=labels[level];
      }
    }
    const click=()=>{if(!input.matches(':disabled'))setVisible(input.type==='password');};
    // The form's default reset action follows the reset event. The mask is
    // restored immediately, then the meter is refreshed after the native reset.
    const reset=()=>{setVisible(false);setTimeout(update,0);};
    const form=input.form;
    if(canToggle){
      if(input.id)toggle.setAttribute('aria-controls',input.id);
      setVisible(false);toggle.hidden=false;toggle.addEventListener('click',click);
    }
    if(canEstimate){
      meter.min=0;meter.max=4;meter.low=2;meter.high=3;meter.optimum=4;strength.hidden=false;
    }
    input.addEventListener('input',update);input.addEventListener('change',update);
    form?.addEventListener('reset',reset);
    const observer=new MutationObserver(update);
    observer.observe(input,{attributes:true,attributeFilter:['disabled']});
    // A disabled fieldset can disable the password input without changing it.
    for(let ancestor=input.parentElement;ancestor;ancestor=ancestor.parentElement){
      if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    }
    update();
    const dispose=()=>{
      if(!active)return;
      active=false;observer.disconnect();
      setVisible(false);
      input.removeEventListener('input',update);input.removeEventListener('change',update);form?.removeEventListener('reset',reset);
      if(canToggle){
        toggle.removeEventListener('click',click);toggle.hidden=previousToggle.hidden;toggle.disabled=previousToggle.disabled;
        restore(toggle,'aria-label',previousToggle.label);restore(toggle,'aria-controls',previousToggle.controls);
        previousToggle.nodes.forEach(([node,hidden])=>{node.hidden=hidden;});
      }
      if(canEstimate){
        strength.hidden=previousStrength.hidden;restore(strength,'data-es-password-level',previousStrength.level);
        for(const [attribute,value] of previousStrength.attributes)restore(meter,attribute,value);
        if(status)status.textContent=previousStrength.status??'';
      }
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.password=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-password]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();


;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.scrollspy) return;
  const initialized = new WeakMap();
  function init(nav) {
    if (!(nav instanceof Element)) throw new TypeError('Expected scrollspy navigation Element.');
    if (initialized.has(nav)) return initialized.get(nav);
    const rootId = nav.getAttribute('data-es-scrollspy-root');
    const root = rootId ? document.getElementById(rootId) : null;
    if (rootId && !root) return () => {};
    const previous = new Map(), entries = [];
    for (const link of nav.querySelectorAll('a[href^="#"]')) {
      const owner = link.closest('[data-es-scrollspy]');
      if (owner && owner !== nav && nav.contains(owner)) continue;
      let id;
      try { id = decodeURIComponent(link.getAttribute('href').slice(1)); } catch { continue; }
      if (!id) continue;
      const target = document.getElementById(id);
      if (!target || (root && !root.contains(target)) || entries.some(e => e.target === target)) continue;
      entries.push({link, target}); previous.set(link, link.getAttribute('aria-current'));
    }
    if (!entries.length) return () => {};
    const scrollTarget = root ?? window;
    let frame = 0, selected, disposed = false;
    const raw = Number(nav.getAttribute('data-es-scrollspy-offset') ?? 12);
    const offset = Number.isFinite(raw) ? Math.max(0, raw) : 12;
    function select(link) {
      if(selected===link)return;
      selected=link;
      for(const entry of entries){
        if(entry.link===selected)entry.link.setAttribute('aria-current','location');
        else entry.link.removeAttribute('aria-current');
      }
    }
    function update() {
      frame = 0;
      if (disposed) return;
      const y = root ? root.getBoundingClientRect().top + root.clientTop : 0;
      const height = root ? root.clientHeight : window.innerHeight;
      const line = y + Math.min(offset, Math.max(0, height - 1));
      const visible = entries.filter(e => e.target.isConnected && e.target.getClientRects().length)
        .map(e => ({...e, top: e.target.getBoundingClientRect().top})).sort((a,b) => a.top-b.top);
      if (!visible.length) {select(null);return;}
      let next = visible[0];
      for (const e of visible) if (e.top <= line + 1) next = e; else break;
      const scrolling = root ?? document.scrollingElement;
      if (scrolling && scrolling.scrollHeight > scrolling.clientHeight + 2 &&
          scrolling.scrollTop + scrolling.clientHeight >= scrolling.scrollHeight - 2) next = visible.at(-1);
      select(next.link);
    }
    function schedule() { if (!frame && !disposed) frame = requestAnimationFrame(update); }
    scrollTarget.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    if (observer) { observer.observe(root ?? document.documentElement); entries.forEach(e=>observer.observe(e.target)); }
    function dispose() {
      if(disposed)return;disposed = true; if(frame) cancelAnimationFrame(frame);
      scrollTarget.removeEventListener('scroll',schedule); window.removeEventListener('resize',schedule); window.removeEventListener('hashchange',schedule);
      observer?.disconnect();
      for(const [link,value] of previous) { if(value===null) link.removeAttribute('aria-current'); else link.setAttribute('aria-current',value); }
      nav.removeAttribute('data-es-scrollspy-ready'); initialized.delete(nav);
    }
    initialized.set(nav,dispose); nav.setAttribute('data-es-scrollspy-ready',''); update(); return dispose;
  }
  ns.scrollspy = Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-scrollspy]').forEach(nav=>init(nav));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.quantity)return;
  const initialized=new WeakMap();
  const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected quantity field.');
    if(initialized.has(root))return initialized.get(root);
    const input=root.querySelector(':scope > input[type="number"]');
    const buttons=[...root.querySelectorAll(':scope > button[data-es-quantity-step]')].filter(b=>b.type==='button'&&['up','down'].includes(b.dataset.esQuantityStep));
    if(!(input instanceof HTMLInputElement)||!buttons.length)return()=>{};
    const previous=buttons.map(b=>({button:b,hidden:b.hidden,disabled:b.disabled,aria:b.getAttribute('aria-disabled'),controls:b.getAttribute('aria-controls')}));
    const originalReady=root.getAttribute('data-es-quantity-ready');
    const form=input.form;let active=true;
    const available=()=>input.type==='number'&&input.step.toLowerCase()!=='any';
    function next(direction){
      // A detached native input uses exactly the same constraints and step base.
      // No custom floating-point rounding or duplicate form validation.
      if(input.readOnly||input.matches(':disabled')||!available())return null;
      const probe=input.cloneNode(false);probe.value=input.value;
      try{direction==='up'?probe.stepUp():probe.stepDown();}catch{return null;}
      return probe.value!==input.value?probe.value:null;
    }
    function update(){
      if(!active)return;
      const enhanced=available();root.toggleAttribute('data-es-quantity-ready',enhanced);
      for(const state of previous){
        const b=state.button;b.hidden=enhanced?false:state.hidden;
        b.disabled=state.disabled||input.matches(':disabled');
        const blocked=b.disabled||next(b.dataset.esQuantityStep)===null;
        if(enhanced)b.setAttribute('aria-disabled',String(blocked));else restore(b,'aria-disabled',state.aria);
        if(enhanced&&input.id)b.setAttribute('aria-controls',input.id);else restore(b,'aria-controls',state.controls);
      }
    }
    function click(event){
      const b=event.currentTarget;if(!active||b.parentElement!==root||input.parentElement!==root||b.matches(':disabled'))return;
      const value=next(b.dataset.esQuantityStep);if(value===null){update();return;}
      input.value=value;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      if(!active||input.parentElement!==root)return;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      update();
    }
    const reset=()=>setTimeout(update,0);
    buttons.forEach(b=>b.addEventListener('click',click));
    input.addEventListener('input',update);input.addEventListener('change',update);
    form?.addEventListener('reset',reset);
    const observer=new MutationObserver(update);
    observer.observe(input,{attributes:true,attributeFilter:['min','max','step','disabled','readonly','value','type']});
    for(let ancestor=input.parentElement;ancestor;ancestor=ancestor.parentElement){
      if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    }
    update();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();
      input.removeEventListener('input',update);input.removeEventListener('change',update);
      form?.removeEventListener('reset',reset);
      for(const state of previous){
        const b=state.button;b.removeEventListener('click',click);b.hidden=state.hidden;b.disabled=state.disabled;
        restore(b,'aria-disabled',state.aria);restore(b,'aria-controls',state.controls);
      }
      restore(root,'data-es-quantity-ready',originalReady);initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.quantity=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-quantity]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.duration)return;
  const initialized=new WeakMap();
  const units=Object.freeze({seconds:1,minutes:60,hours:3600,days:86400});
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected duration field.');
    if(initialized.has(root))return initialized.get(root);
    const fields=[...root.querySelectorAll('input[type="number"][data-es-duration-unit]')].filter(e=>e.closest('[data-es-duration]')===root);
    const result=[...root.querySelectorAll('[data-es-duration-result]')].find(e=>e.closest('[data-es-duration]')===root);
    const output=result&&[...result.querySelectorAll('output')].find(e=>e.closest('[data-es-duration]')===root&&e.closest('[data-es-duration-result]')===result);
    const unit=root.getAttribute('data-es-duration-output-unit')??'seconds';
    if(!fields.length||!(result instanceof HTMLElement)||!(output instanceof HTMLOutputElement)||
      !Object.hasOwn(units,unit)||fields.some(e=>!Object.hasOwn(units,e.dataset.esDurationUnit))||
      new Set(fields.map(e=>e.dataset.esDurationUnit)).size!==fields.length)return()=>{};
    const previous={hidden:result.hidden,text:output.value,ready:root.getAttribute('data-es-duration-ready')};
    const fallback=output.getAttribute('data-es-duration-empty')??output.value;
    const language=root.closest('[lang]')?.lang||document.documentElement.lang||undefined;
    let format;try{format=new Intl.NumberFormat(language,{maximumFractionDigits:6,useGrouping:false});}
    catch{format=new Intl.NumberFormat(undefined,{maximumFractionDigits:6,useGrouping:false});}
    let active=true;
    function update(){
      if(!active)return;
      let total=0,hasValue=false,valid=true;
      for(const field of fields){
        if(field.matches(':disabled'))continue;
        if(!field.validity.valid){valid=false;break;}
        if(field.value==='')continue;
        const value=field.valueAsNumber;
        if(!Number.isFinite(value)||value<0){valid=false;break;}
        hasValue=true;total+=value*units[field.dataset.esDurationUnit];
        if(!Number.isFinite(total)||total>Number.MAX_SAFE_INTEGER){valid=false;break;}
      }
      const text=valid&&hasValue?format.format(total/units[unit]):fallback;
      if(output.value!==text)output.value=text;
    }
    const forms=new Set(fields.map(e=>e.form).filter(Boolean));
    const reset=()=>setTimeout(update,0);
    for(const field of fields){field.addEventListener('input',update);field.addEventListener('change',update);}
    forms.forEach(form=>form.addEventListener('reset',reset));
    const observer=new MutationObserver(update);
    const fieldsets=new Set();
    for(const field of fields){
      observer.observe(field,{attributes:true,attributeFilter:['min','max','step','required','disabled','value','type']});
      for(let node=field.parentElement;node;node=node.parentElement){if(node instanceof HTMLFieldSetElement)fieldsets.add(node);}
    }
    fieldsets.forEach(e=>observer.observe(e,{attributes:true,attributeFilter:['disabled']}));
    result.hidden=false;root.setAttribute('data-es-duration-ready','');update();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();
      for(const field of fields){field.removeEventListener('input',update);field.removeEventListener('change',update);}
      forms.forEach(form=>form.removeEventListener('reset',reset));
      result.hidden=previous.hidden;output.value=previous.text;
      if(previous.ready===null)root.removeAttribute('data-es-duration-ready');else root.setAttribute('data-es-duration-ready',previous.ready);
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.duration=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-duration]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.splitpane)return;
  const initialized=new WeakMap();
  const number=(root,name,fallback)=>{const raw=root.getAttribute(name);if(raw===null||raw.trim()==='')return fallback;const value=Number(raw);return Number.isFinite(value)?value:fallback;};
  const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected split pane.');
    if(initialized.has(root))return initialized.get(root);
    const panes=[...root.querySelectorAll(':scope > [data-es-split-pane]')],handle=root.querySelector(':scope > [data-es-split-handle]');
    const axis=root.getAttribute('data-es-split-axis')??'horizontal';
    if(panes.length!==2||!(handle instanceof HTMLElement)||!['horizontal','vertical'].includes(axis)||
      !(handle.getAttribute('aria-label')?.trim()||handle.getAttribute('aria-labelledby')?.trim()))return()=>{};
    const vertical=axis==='vertical';
    let min=Math.max(0,Math.min(100,number(root,'data-es-split-min',20)));
    let max=Math.max(0,Math.min(100,number(root,'data-es-split-max',80)));
    if(min>=max){min=20;max=80;}
    const step=Math.max(.1,Math.min(100,number(root,'data-es-split-step',5)));
    const attributes=['role','tabindex','aria-orientation','aria-valuemin','aria-valuemax','aria-valuenow','aria-controls','hidden'];
    const previous=attributes.map(n=>[n,handle.getAttribute(n)]);
    const oldReady=root.getAttribute('data-es-split-ready'),oldRatio=root.style.getPropertyValue('--es-split-ratio'),oldPriority=root.style.getPropertyPriority('--es-split-ratio');
    const oldDragging=root.getAttribute('data-es-split-dragging');
    let value,pointer=null,offset=0,active=true;
    const clamp=v=>Math.min(max,Math.max(min,v));
    function set(next,notify=true){
      if(!active||!Number.isFinite(next))return;
      const updated=clamp(Math.round(clamp(next)*100)/100);
      if(updated===value)return;
      value=updated;root.style.setProperty('--es-split-ratio',String(value/100));
      handle.setAttribute('aria-valuenow',String(value));
      if(notify)root.dispatchEvent(new CustomEvent('enderstyle:split',{bubbles:true,detail:{value,axis}}));
    }
    const rtl=()=>!vertical&&getComputedStyle(root).direction==='rtl';
    function key(event){
      let next=value;
      if(event.key==='Home')next=min;else if(event.key==='End')next=max;
      else {
        const increment=event.shiftKey?step*2:step;
        if(vertical&&event.key==='ArrowDown')next+=increment;
        else if(vertical&&event.key==='ArrowUp')next-=increment;
        else if(!vertical&&event.key==='ArrowRight')next+=rtl()?-increment:increment;
        else if(!vertical&&event.key==='ArrowLeft')next+=rtl()?increment:-increment;
        else return;
      }
      event.preventDefault();set(next);
    }
    const coordinate=event=>vertical?event.clientY:event.clientX;
    function down(event){
      if(!active||pointer!==null||event.button!==0||event.isPrimary===false)return;
      event.preventDefault();handle.focus({preventScroll:true});
      // A focus listener may have disposed/replaced this instance synchronously.
      if(!active||handle.parentElement!==root||!handle.isConnected)return;
      const rect=handle.getBoundingClientRect();offset=coordinate(event)-(vertical?rect.top+rect.height/2:rect.left+rect.width/2);
      pointer=event.pointerId;root.setAttribute('data-es-split-dragging','');
      try{handle.setPointerCapture(pointer);}catch{pointer=null;restore(root,'data-es-split-dragging',oldDragging);}
    }
    function move(event){
      if(event.pointerId!==pointer)return;
      const rect=root.getBoundingClientRect(),hr=handle.getBoundingClientRect();
      const available=vertical?root.clientHeight-hr.height:root.clientWidth-hr.width;
      if(available<=0)return;
      let distance=coordinate(event)-offset-(vertical?rect.top+root.clientTop:rect.left+root.clientLeft);
      if(rtl())distance=root.clientWidth-distance;
      set((distance-(vertical?hr.height:hr.width)/2)/available*100);
    }
    function stop(event){
      if(pointer===null||(event&&event.pointerId!==pointer))return;
      const id=pointer;pointer=null;restore(root,'data-es-split-dragging',oldDragging);
      try{if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);}catch{}
    }
    handle.hidden=false;handle.setAttribute('role','separator');handle.tabIndex=0;
    handle.setAttribute('aria-orientation',vertical?'horizontal':'vertical');
    handle.setAttribute('aria-valuemin',String(min));handle.setAttribute('aria-valuemax',String(max));
    if(panes[0].id)handle.setAttribute('aria-controls',panes[0].id);
    root.setAttribute('data-es-split-ready','');set(number(root,'data-es-split-initial',50),false);
    handle.addEventListener('keydown',key);handle.addEventListener('pointerdown',down);handle.addEventListener('pointermove',move);
    for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(name,stop);
    const dispose=()=>{
      if(!active)return;stop();active=false;
      handle.removeEventListener('keydown',key);handle.removeEventListener('pointerdown',down);handle.removeEventListener('pointermove',move);
      for(const name of ['pointerup','pointercancel','lostpointercapture'])handle.removeEventListener(name,stop);
      previous.forEach(([n,v])=>restore(handle,n,v));restore(root,'data-es-split-ready',oldReady);restore(root,'data-es-split-dragging',oldDragging);
      if(oldRatio)root.style.setProperty('--es-split-ratio',oldRatio,oldPriority);else root.style.removeProperty('--es-split-ratio');
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.splitpane=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-split]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.filter)return;
  const roots=new WeakMap();
  const fold=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected filter root.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-filter]')===root);
    const input=own('input[data-es-filter-query]')[0];
    if(!input)return()=>{};
    const controls=own('[data-es-filter-controls]'),empty=own('[data-es-filter-empty]'),counts=own('[data-es-filter-count]'),resets=own('button[type=button][data-es-filter-reset]');
    const states=new Map([...controls,...empty,...resets].map(e=>[e,e.hidden]));
    const countText=counts.map(e=>e.textContent),form=input.form;
    const items=new Map();
    let active=true;
    const belongs=element=>root.contains(element)&&element.closest('[data-es-filter]')===root;
    const unavailable=()=>input.matches(':disabled')||input.readOnly||!belongs(input);
    function refresh(){
      if(!active)return;
      const current=own('[data-es-filter-item]');
      for(const [item,old] of items)if(!current.includes(item)){
        item.toggleAttribute('data-es-filter-excluded',old);items.delete(item);
      }
      const tokens=fold(input.value).split(/\s+/).filter(Boolean);
      let count=0;
      for(const item of current){
        if(!items.has(item))items.set(item,item.hasAttribute('data-es-filter-excluded'));
        const value=fold(item.dataset.esFilterText??item.textContent);
        const match=!item.hidden&&!items.get(item)&&tokens.every(token=>value.includes(token));
        item.toggleAttribute('data-es-filter-excluded',!match);
        if(match)count++;
      }
      counts.forEach(e=>{if(e.textContent!==String(count))e.textContent=String(count);});
      empty.forEach(e=>e.hidden=count!==0);
      resets.forEach(e=>{if(belongs(e))e.hidden=!input.value||unavailable()||e.matches(':disabled');});
    }
    function clear(event){
      const button=event.currentTarget;
      if(!active||!belongs(button)||button.matches(':disabled')||unavailable()||!input.value)return;
      const previousFocus=document.activeElement;
      input.value='';
      input.dispatchEvent(new Event('input',{bubbles:true}));
      if(!active||unavailable())return;
      // Preserve focus explicitly transferred by application callbacks.
      const current=document.activeElement;
      if(current===previousFocus||!current||current===document.body||current===document.documentElement)input.focus();
    }
    const reset=()=>setTimeout(refresh,0);
    controls.forEach(e=>e.hidden=false);
    input.addEventListener('input',refresh);
    form?.addEventListener('reset',reset);
    resets.forEach(e=>e.addEventListener('click',clear));
    const observer=new MutationObserver(refresh);
    observer.observe(input,{attributes:true,attributeFilter:['disabled','readonly','value']});
    const fieldsets=new Set();
    for(const control of [input,...resets]){
      if(control!==input)observer.observe(control,{attributes:true,attributeFilter:['disabled']});
      for(let ancestor=control.parentElement;ancestor;ancestor=ancestor.parentElement){
        if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
      }
    }
    for(const fieldset of fieldsets)observer.observe(fieldset,{attributes:true,attributeFilter:['disabled']});
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();
      input.removeEventListener('input',refresh);
      form?.removeEventListener('reset',reset);
      resets.forEach(e=>e.removeEventListener('click',clear));
      for(const [e,old] of items)e.toggleAttribute('data-es-filter-excluded',old);
      for(const [e,hidden] of states)e.hidden=hidden;
      counts.forEach((e,i)=>e.textContent=countText[i]);roots.delete(root);
    };
    dispose.refresh=refresh;
    roots.set(root,dispose);return dispose;
  }
  ns.filter=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-filter]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.bulkselect)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected selection root.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-bulk]')===root);
    const masters=own('input[type=checkbox][data-es-bulk-all]');
    const controls=own('[data-es-bulk-controls]');
    const counts=own('[data-es-bulk-count]'),visibleCounts=own('[data-es-bulk-visible-count]');
    const actions=own('button[data-es-bulk-action],button[type=button][data-es-bulk-clear]');
    const clearButtons=actions.filter(e=>e.hasAttribute('data-es-bulk-clear')&&e.type==='button');
    const masterState=masters.map(e=>({e,checked:e.checked,indeterminate:e.indeterminate,disabled:e.disabled}));
    const hiddenState=controls.map(e=>[e,e.hidden]);
    const actionState=actions.map(e=>[e,e.disabled]);
    const countState=[...counts,...visibleCounts].map(e=>[e,e.textContent]);
    let active=true,changing=false;
    const items=()=>own('input[type=checkbox][data-es-bulk-item]').filter(e=>!e.matches(':disabled'));
    const visible=e=>!e.closest('[hidden],[data-es-filter-excluded]');
    const candidates=()=>items().filter(e=>root.dataset.esBulkScope==='all'||visible(e));
    const eligible=e=>active&&e.closest('[data-es-bulk]')===root&&e.matches('input[type=checkbox][data-es-bulk-item]:not(:disabled)');
    const inScope=(e,scoped)=>eligible(e)&&(!scoped||root.dataset.esBulkScope==='all'||visible(e));
    const setDisabled=(e,v)=>{if(e.disabled!==v)e.disabled=v;};
    function refresh(){
      if(!active)return;
      const all=items(),scope=candidates(),total=all.filter(e=>e.checked).length,chosen=scope.filter(e=>e.checked).length;
      for(const saved of masterState){
        saved.e.checked=scope.length>0&&chosen===scope.length;
        saved.e.indeterminate=chosen>0&&chosen<scope.length;
        setDisabled(saved.e,saved.disabled||scope.length===0);
      }
      counts.forEach(e=>{if(e.textContent!==String(total))e.textContent=String(total);});
      const visibleTotal=all.filter(e=>visible(e)&&e.checked).length;
      visibleCounts.forEach(e=>{if(e.textContent!==String(visibleTotal))e.textContent=String(visibleTotal);});
      for(const [e,disabled] of actionState)setDisabled(e,disabled||total===0);
    }
    function apply(targets,checked,scoped=false){
      if(!active||changing)return;
      changing=true;
      try{
        for(const e of targets){
          // An earlier app handler can move, hide or disable a later checkbox,
          // or dispose the entire instance. Recheck ownership before each mutation.
          if(!active)break;
          if(e.checked===checked||!inScope(e,scoped))continue;
          e.checked=checked;
          e.dispatchEvent(new Event('input',{bubbles:true}));
          if(eligible(e))e.dispatchEvent(new Event('change',{bubbles:true}));
        }
      }finally{changing=false;refresh();}
    }
    function change(event){
      const e=event.target;
      if(changing||!(e instanceof HTMLInputElement)||e.closest('[data-es-bulk]')!==root)return;
      if(masters.includes(e)&&!e.matches(':disabled'))apply(candidates(),e.checked,true);
      else if(e.matches('input[type=checkbox][data-es-bulk-item]'))refresh();
    }
    const clear=event=>{
      if(!active||changing||event.currentTarget.closest('[data-es-bulk]')!==root||event.currentTarget.matches(':disabled'))return;
      const doc=root.ownerDocument,hadFocus=event.currentTarget===doc.activeElement;
      apply(items(),false);
      if(active&&hadFocus&&(doc.activeElement===event.currentTarget||doc.activeElement===doc.body)){
        const target=masters.find(e=>!e.matches(':disabled'))??items().find(visible)??own('input[data-es-filter-query]').find(e=>!e.matches(':disabled')&&visible(e));
        target?.focus();
      }
    };
    const reset=event=>{if(items().some(e=>e.form===event.target)||masters.some(e=>e.form===event.target))setTimeout(refresh,0);};
    controls.forEach(e=>e.hidden=false);
    root.addEventListener('change',change);
    root.ownerDocument.addEventListener('reset',reset,true);
    clearButtons.forEach(e=>e.addEventListener('click',clear));
    // Watch only structural or eligibility changes, not our own counters.
    const observer=new MutationObserver(records=>{
      if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))refresh();
    });
    observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden','checked','data-es-filter-excluded','data-es-bulk-scope','data-es-bulk-item','type']});
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;
      observer.disconnect();
      root.removeEventListener('change',change);
      root.ownerDocument.removeEventListener('reset',reset,true);
      clearButtons.forEach(e=>e.removeEventListener('click',clear));
      for(const s of masterState){s.e.checked=s.checked;s.e.indeterminate=s.indeterminate;s.e.disabled=s.disabled;}
      hiddenState.forEach(([e,v])=>e.hidden=v);actionState.forEach(([e,v])=>e.disabled=v);
      countState.forEach(([e,v])=>e.textContent=v);roots.delete(root);
    };
    dispose.refresh=refresh;
    roots.set(root,dispose);return dispose;
  }
  ns.bulkselect=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-bulk]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.clipboard)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected clipboard root.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].find(e=>e.closest('[data-es-copy]')===root);
    const source=own('[data-es-copy-source]'),button=own('button[type=button][data-es-copy-button]'),status=own('[data-es-copy-status]');
    if(!source||!button||!status)return()=>{};
    const textInput=e=>e instanceof HTMLTextAreaElement||e instanceof HTMLInputElement&&['text','search','url','email','tel'].includes(e.type);
    const belongs=element=>root.contains(element)&&element.closest('[data-es-copy]')===root;
    const allowed=()=>belongs(source)&&!(source instanceof HTMLInputElement&&!textInput(source))&&!source.matches(':disabled')&&!source.closest('[hidden],[inert]');
    if(!allowed())return()=>{};
    const oldHidden=button.hidden,oldBusy=button.getAttribute('aria-busy'),oldState=root.getAttribute('data-es-copy-state'),oldStatus=status.textContent;
    let active=true,busy=false;
    const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
    function announce(state){
      if(!active)return;
      root.dataset.esCopyState=state;
      status.textContent=root.getAttribute('data-es-copy-'+state)??'';
    }
    function select(previousFocus){
      if(!active||!allowed()||document.activeElement!==previousFocus)return false;
      if(textInput(source)){
        try{
          source.focus();
          // Focus handlers may destroy the enhancement or deliberately choose
          // another control. Never select through that old callback.
          if(!active||!allowed()||document.activeElement!==source)return false;
          source.select();return true;
        }catch{return false;}
      }
      const selection=source.ownerDocument.getSelection();
      if(!selection)return false;
      try{
        const range=source.ownerDocument.createRange();range.selectNodeContents(source);
        selection.removeAllRanges();selection.addRange(range);
        return true;
      }catch{return false;}
    }
    async function copy(){
      if(!active||busy||!belongs(button)||button.matches(':disabled,[aria-disabled=true]')||button.closest('[hidden],[inert]'))return;
      if(!allowed()){announce('error');return;}
      const text=textInput(source)?source.value:source.textContent,previousFocus=document.activeElement;
      busy=true;button.setAttribute('aria-busy','true');
      try{
        if(globalThis.isSecureContext&&navigator.clipboard?.writeText){
          try{await navigator.clipboard.writeText(text);if(active)announce('success');return;}catch{}
        }
        // Never execute deprecated clipboard commands; offer manual copying instead.
        if(active)announce(select(previousFocus)?'fallback':'error');
      }finally{
        busy=false;if(active)restore(button,'aria-busy',oldBusy);
      }
    }
    button.hidden=false;button.addEventListener('click',copy);
    const dispose=()=>{
      if(!active)return;active=false;
      button.removeEventListener('click',copy);button.hidden=oldHidden;
      restore(button,'aria-busy',oldBusy);restore(root,'data-es-copy-state',oldState);
      status.textContent=oldStatus;roots.delete(root);
    };
    roots.set(root,dispose);return dispose;
  }
  ns.clipboard=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-copy]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.validationsummary)return;
  const roots=new WeakMap();
  function init(form){
    if(!(form instanceof HTMLFormElement))throw new TypeError('Expected validation form.');
    if(roots.has(form))return roots.get(form);
    const box=form.querySelector('[data-es-validation-summary]');
    const list=box?.querySelector('[data-es-validation-list]');
    if(!box||!list)return()=>{};
    const originalHidden=box.hidden,originalTab=box.getAttribute('tabindex'),originalNodes=[...list.childNodes];
    const originalInvalid=new Map();
    const doc=form.ownerDocument;
    let attempted=false,timer=null,active=true;
    const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
    const fields=()=>[...form.elements].filter(e=>(e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement)&&e.willValidate);
    const canFocus=e=>e.isConnected&&!e.matches(':disabled')&&!e.closest('[hidden],[inert]')&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
    function label(e){
      const explicit=e.getAttribute('data-es-validation-label');
      if(explicit)return explicit;
      const clean=node=>{
        const copy=node.cloneNode(true);
        copy.querySelectorAll('input,select,textarea,button,[aria-hidden="true"]').forEach(child=>child.remove());
        return copy.textContent.replace(/\s+/g,' ').trim();
      };
      const references=(e.getAttribute('aria-labelledby')??'').trim().split(/\s+/).filter(Boolean).map(id=>doc.getElementById(id)).filter(Boolean);
      return references.map(clean).filter(Boolean).join(' ')||e.getAttribute('aria-label')||[...e.labels??[]].map(clean).filter(Boolean).join(' / ')||e.name||e.id||'';
    }
    const invalidFields=()=>fields().filter(e=>!e.validity.valid);
    function clear(){
      for(const [e,v] of originalInvalid)restore(e,'aria-invalid',v);
      originalInvalid.clear();list.replaceChildren();box.hidden=true;
    }
    function render(focus=false){
      if(!active||!attempted)return;
      const invalid=invalidFields(),set=new Set(invalid);
      for(const [e,v] of originalInvalid)if(!set.has(e)){restore(e,'aria-invalid',v);originalInvalid.delete(e);}
      if(!invalid.length){box.hidden=true;list.replaceChildren();return;}
      const groups=new Map(),nodes=[];
      for(const e of invalid){
        if(!originalInvalid.has(e))originalInvalid.set(e,e.getAttribute('aria-invalid'));
        e.setAttribute('aria-invalid','true');
        const key=e instanceof HTMLInputElement&&e.type==='radio'&&e.name?'radio:'+e.name:e;
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(e);
      }
      for(const members of groups.values()){
        // An invalid radio group can start with a visually hidden native input.
        // Retain one error, but target an actual visible control in that group.
        const first=members[0],target=members.find(canFocus);
        const named=members.find(e=>e.hasAttribute('data-es-validation-label'))??target??first;
        const item=doc.createElement('li'),text=[label(named),first.validationMessage].filter(Boolean).join(' : ');
        if(target){
          const button=doc.createElement('button');button.type='button';button.className='es-validation-summary__link';
          button.textContent=text;button.addEventListener('click',()=>members.find(canFocus)?.focus());item.append(button);
        }else item.textContent=text;
        nodes.push(item);
      }
      list.replaceChildren(...nodes);box.hidden=false;
      if(focus)box.focus();
    }
    const invalid=event=>{
      const e=event.target;
      if(e.form!==form||!fields().includes(e))return;
      // The browser still blocks invalid submission; only the popup is replaced.
      event.preventDefault();attempted=true;
      if(timer!==null)clearTimeout(timer);
      timer=setTimeout(()=>{timer=null;render(true);},0);
    };
    const change=event=>{if(event.target.form===form&&attempted)render();};
    const reset=event=>{if(event.target!==form)return;if(timer!==null){clearTimeout(timer);timer=null;}attempted=false;clear();};
    const submit=event=>{if(event.target===form){attempted=false;clear();}};
    if(originalTab===null)box.tabIndex=-1;
    doc.addEventListener('invalid',invalid,true);doc.addEventListener('input',change);doc.addEventListener('change',change);
    form.addEventListener('reset',reset);form.addEventListener('submit',submit);
    const dispose=()=>{
      if(!active)return;active=false;
      if(timer!==null)clearTimeout(timer);
      doc.removeEventListener('invalid',invalid,true);doc.removeEventListener('input',change);doc.removeEventListener('change',change);
      form.removeEventListener('reset',reset);form.removeEventListener('submit',submit);
      clear();box.hidden=originalHidden;restore(box,'tabindex',originalTab);list.replaceChildren(...originalNodes);roots.delete(form);
    };
    dispose.refresh=()=>render();roots.set(form,dispose);return dispose;
  }
  ns.validationsummary=Object.freeze({init});
  const boot=()=>document.querySelectorAll('form[data-es-validation]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.inlineedit)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected inline editor.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].find(e=>e.closest('[data-es-inline-edit]')===root);
    const view=own('[data-es-edit-view]'),display=own('[data-es-edit-value]'),panel=own('[data-es-edit-panel]'),field=own('[data-es-edit-field]');
    const start=own('button[type=button][data-es-edit-start]'),save=own('button[type=button][data-es-edit-save]'),cancel=own('button[type=button][data-es-edit-cancel]');
    const supported=field instanceof HTMLTextAreaElement||field instanceof HTMLSelectElement&&!field.multiple||
        field instanceof HTMLInputElement&&['text','number','email','url','tel','search','date','time'].includes(field.type);
    if(!view||!display||!panel||!supported||!start||!save||!cancel||!panel.contains(field)||field.matches(':disabled')||field.readOnly)return()=>{};
    const original=[view,panel,start,save,cancel].map(e=>[e,e.hidden]);
    const oldDisplay=display.textContent,oldEditing=root.getAttribute('data-es-editing'),form=field.form;
    let committed=field.value,editing=false,active=true;
    function text(){
      const value=field instanceof HTMLSelectElement?field.selectedOptions[0]?.textContent??'':field.value;
      display.textContent=value||root.getAttribute('data-es-edit-empty-label')||'';
    }
    function show(open,focus=false){
      if(!active)return;
      editing=open;view.hidden=open;panel.hidden=!open;root.toggleAttribute('data-es-editing',open);
      if(focus)(open?field:start).focus();
    }
    function open(){if(!active||editing||field.matches(':disabled')||field.readOnly)return;committed=field.value;show(true,true);}
    function accept(){
      if(!active||!editing||field.matches(':disabled')||field.readOnly||!field.reportValidity()||!active)return;
      const value=field.value,changed=value!==committed;committed=value;text();show(false,true);
      if(active&&changed)root.dispatchEvent(new CustomEvent('es:inlineedit-change',{detail:{value},bubbles:true}));
    }
    function rollback(){
      if(!active||!editing)return;
      const changed=field.value!==committed;field.value=committed;text();
      if(changed){
        field.dispatchEvent(new Event('input',{bubbles:true}));
        if(!active)return;
        field.dispatchEvent(new Event('change',{bubbles:true}));
        if(!active)return;
      }
      // Do not conceal a required field whose original value was invalid.
      show(!field.validity.valid,true);
    }
    const keys=event=>{
      if(!active||!editing||event.defaultPrevented||!(event.target instanceof Element)||event.target.closest('[data-es-inline-edit]')!==root)return;
      if(event.key==='Escape'){event.preventDefault();rollback();}
      else if(event.key==='Enter'&&event.target===field&&field instanceof HTMLInputElement){event.preventDefault();accept();}
    };
    const invalid=()=>{if(!editing)show(true,false);};
    const reset=()=>setTimeout(()=>{if(active){committed=field.value;text();show(!field.validity.valid);}},0);
    start.hidden=false;save.hidden=false;cancel.hidden=false;text();show(!field.validity.valid);
    start.addEventListener('click',open);save.addEventListener('click',accept);cancel.addEventListener('click',rollback);
    root.addEventListener('keydown',keys);field.addEventListener('invalid',invalid);form?.addEventListener('reset',reset);
    const dispose=()=>{
      if(!active)return;active=false;
      start.removeEventListener('click',open);save.removeEventListener('click',accept);cancel.removeEventListener('click',rollback);
      root.removeEventListener('keydown',keys);field.removeEventListener('invalid',invalid);form?.removeEventListener('reset',reset);
      original.forEach(([e,v])=>e.hidden=v);display.textContent=oldDisplay;
      oldEditing===null?root.removeAttribute('data-es-editing'):root.setAttribute('data-es-editing',oldEditing);
      roots.delete(root);
    };
    dispose.refresh=()=>{if(active&&!editing){committed=field.value;text();show(!field.validity.valid);}};
    roots.set(root,dispose);return dispose;
  }
  ns.inlineedit=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-inline-edit]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.contextmenu)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected context region.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-context]')===root);
    const area=own('[data-es-context-area]'),details=own('details[data-es-context-details]');
    const summary=details?.querySelector(':scope > summary'),panel=details?.querySelector(':scope > [data-es-context-panel]');
    if(!area||!summary||!panel)return()=>{};
    const originalOpen=details.open,originalPosition=panel.getAttribute('style');
    let opener=summary,x=0,y=0,active=true,anchorRect=null;
    const items=()=>[...panel.querySelectorAll('a[href],button:not(:disabled)')].filter(e=>e.getClientRects().length&&!e.closest('[hidden],[inert]')&&e.getAttribute('aria-disabled')!=='true');
    function place(){
      if(!details.open)return;
      const gap=8,bounds=panel.getBoundingClientRect();
      panel.style.setProperty('--es-context-x',Math.max(gap,Math.min(x,document.documentElement.clientWidth-bounds.width-gap))+'px');
      panel.style.setProperty('--es-context-y',Math.max(gap,Math.min(y,window.innerHeight-bounds.height-gap))+'px');
    }
    function open(from,left,top){
      opener=from; x=left;y=top;details.open=true;place();(items()[0]||summary).focus({preventScroll:true});anchorRect=opener.getBoundingClientRect();
    }
    function close(restore=false){
      if(!details.open)return;
      details.open=false;
      if(restore&&opener.isConnected)opener.focus({preventScroll:true});
    }
    function fromElement(from){const r=from.getBoundingClientRect();open(from,r.left,r.bottom+4);}
    function context(event){
      if(event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),a,button')||event.defaultPrevented)return;
      event.preventDefault();open(area,event.clientX,event.clientY);
    }
    function trigger(event){event.preventDefault();details.open?close(true):fromElement(summary);}
    function keys(event){
      if(event.defaultPrevented)return;
      if(event.target===area&&(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')){
        event.preventDefault();fromElement(area);return;
      }
      if(!details.open)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
      if(!panel.contains(event.target))return;
      const list=items(),i=list.indexOf(event.target);
      if(!list.length||i<0)return;
      let next;
      if(event.key==='ArrowDown')next=(i+1)%list.length;
      else if(event.key==='ArrowUp')next=(i+list.length-1)%list.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=list.length-1;
      else return;
      event.preventDefault();list[next].focus();
    }
    function outside(event){if(!panel.contains(event.target)&&!summary.contains(event.target))close();}
    function guardAction(event){
      const item=event.target instanceof Element?event.target.closest('a[href],button'):null;
      if(item&&panel.contains(item)&&(item.matches(':disabled')||item.getAttribute('aria-disabled')==='true')){event.preventDefault();event.stopImmediatePropagation();}
    }
    function action(event){
      const item=event.target instanceof Element?event.target.closest('a[href],button:not(:disabled)'):null;
      if(item&&panel.contains(item)&&item.getAttribute('aria-disabled')!=='true'){
        // A command may deliberately transfer focus to a field or another control.
        const current=document.activeElement;
        close(item.tagName==='BUTTON'&&(panel.contains(current)||current===document.body));
      }
    }
    function focusout(event){if(event.relatedTarget&&!root.contains(event.relatedTarget))close();}
    function scroll(event){
      if(!details.open||panel.contains(event.target)||!anchorRect)return;
      // A delayed scroll event from bringing the trigger into view must not close a newly opened menu.
      const current=opener.getBoundingClientRect();
      if(Math.abs(current.left-anchorRect.left)>1||Math.abs(current.top-anchorRect.top)>1)close();
    }
    root.setAttribute('data-es-context-ready','');details.open=false;
    area.addEventListener('contextmenu',context);summary.addEventListener('click',trigger);
    root.addEventListener('keydown',keys);root.addEventListener('focusout',focusout);panel.addEventListener('click',action);panel.addEventListener('click',guardAction,true);panel.addEventListener('auxclick',guardAction,true);
    document.addEventListener('pointerdown',outside);window.addEventListener('resize',place);document.addEventListener('scroll',scroll,true);
    const dispose=()=>{
      if(!active)return;active=false;
      area.removeEventListener('contextmenu',context);summary.removeEventListener('click',trigger);
      root.removeEventListener('keydown',keys);root.removeEventListener('focusout',focusout);panel.removeEventListener('click',action);panel.removeEventListener('click',guardAction,true);panel.removeEventListener('auxclick',guardAction,true);
      document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',place);document.removeEventListener('scroll',scroll,true);
      root.removeAttribute('data-es-context-ready');details.open=originalOpen;
      originalPosition===null?panel.removeAttribute('style'):panel.setAttribute('style',originalPosition);
      roots.delete(root);
    };
    roots.set(root,dispose);return dispose;
  }
  ns.contextmenu=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-context]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.commandpalette)return;
  const roots=new WeakMap(),fold=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected command palette.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-command]')===root);
    const fallback=own('[data-es-command-fallback]'),body=own('[data-es-command-body]'),query=own('input[data-es-command-query]'),search=own('[data-es-command-search]');
    const dialog=own('dialog[data-es-command-dialog]'),open=own('button[type=button][data-es-command-open]'),close=own('button[type=button][data-es-command-close]'),empty=own('[data-es-command-empty]'),count=own('[data-es-command-count]');
    if(!fallback||!body||!fallback.contains(body)||!query||!search||!body.contains(query)||!dialog||!open||!close||typeof dialog.showModal!=='function')return()=>{};
    const holder=body.parentNode,after=body.nextSibling;
    const original=[fallback,search,open,empty].filter(Boolean).map(e=>[e,e.hidden]);
    const oldCount=count?.textContent;
    const oldKeys=open.getAttribute('aria-keyshortcuts');
    const originalQuery=query.value;
    const changed=new Map();
    const shortcut=root.hasAttribute('data-es-command-shortcut');
    let active=true;
    const entries=()=>[...body.querySelectorAll('[data-es-command-item]')].filter(e=>e.closest('[data-es-command]')===root);
    const control=e=>e.matches('a[href],button[type=button]')?e:e.querySelector('a[href],button[type=button]');
    const available=()=>entries().filter(e=>!e.closest('[hidden],[inert]')).map(control).filter(e=>e&&!e.matches(':disabled,[aria-disabled=true]')&&e.getClientRects().length);
    function remember(e){if(!changed.has(e))changed.set(e,e.hidden);}
    function refresh(){
      if(!active)return;
      const words=fold(query.value).split(/\s+/).filter(Boolean);
      let visible=0;
      for(const row of entries()){
        remember(row);
        const value=fold((row.textContent??'')+' '+(row.dataset.esCommandKeywords??''));
        row.hidden=changed.get(row)||!words.every(term=>value.includes(term));
        if(!row.hidden)visible++;
      }
      for(const group of body.querySelectorAll('[data-es-command-group]')){
        if(group.closest('[data-es-command]')!==root)continue;
        remember(group);group.hidden=changed.get(group)||![...group.querySelectorAll('[data-es-command-item]')].some(e=>e.closest('[data-es-command]')===root&&!e.hidden);
      }
      if(empty)empty.hidden=visible!==0;if(count)count.textContent=String(visible);
    }
    const openerAvailable=()=>active&&open.isConnected&&!open.closest('[hidden],[inert]')&&!open.matches(':disabled,[aria-disabled=true]');
    const canOpen=()=>openerAvailable()&&dialog.isConnected&&!dialog.open&&!document.querySelector('dialog[open]');
    function show(){
      if(!canOpen())return;
      query.value='';refresh();dialog.showModal();
      // Native autofocus can close or dispose the palette before showModal returns.
      if(active&&dialog.open&&dialog.contains(query))query.focus({preventScroll:true});
    }
    function restore(){
      if(!openerAvailable()||dialog.open)return;
      const focused=document.activeElement;
      if(focused===open||focused===document.body||focused===document.documentElement||dialog.contains(focused))open.focus({preventScroll:true});
    }
    function hide(){if(dialog.open){dialog.close();restore();}}
    function keys(event){
      if(!active||event.defaultPrevented||event.isComposing||!(event.target instanceof Element)||event.target.closest('[data-es-command]')!==root)return;
      if(shortcut&&canOpen()&&!event.repeat&&event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.key.toLowerCase()==='k'&&!event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])')){
        event.preventDefault();show();return;
      }
      if(dialog.open&&dialog.contains(event.target)&&event.key==='Escape'){event.preventDefault();event.stopPropagation();hide();return;}
      if(!dialog.open||!body.contains(event.target))return;
      const list=available(),index=list.indexOf(event.target);
      if(event.target===query){
        if(event.key==='ArrowDown'&&list.length){event.preventDefault();list[0].focus();}
        else if(event.key==='ArrowUp'&&list.length){event.preventDefault();list.at(-1).focus();}
        else if(event.key==='Enter'){event.preventDefault();list[0]?.click();}
      }else if(index!==-1){
        let next;
        if(event.key==='ArrowDown')next=(index+1)%list.length;
        else if(event.key==='ArrowUp')next=(index+list.length-1)%list.length;
        else if(event.key==='Home')next=0;
        else if(event.key==='End')next=list.length-1;
        else return;
        event.preventDefault();list[next].focus();
      }
    }
    function action(event){
      if(!active||!(event.target instanceof Element)||event.target.closest('[data-es-command]')!==root)return;
      const item=event.target.closest('a[href],button[type=button]');
      if(item&&available().includes(item))hide();
    }
    dialog.append(body);fallback.hidden=true;open.hidden=false;search.hidden=false;
    if(shortcut)open.setAttribute('aria-keyshortcuts','Alt+K');
    query.addEventListener('input',refresh);open.addEventListener('click',show);close.addEventListener('click',hide);
    dialog.addEventListener('close',restore);body.addEventListener('click',action);root.addEventListener('keydown',keys);
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;hide();
      query.removeEventListener('input',refresh);open.removeEventListener('click',show);close.removeEventListener('click',hide);
      dialog.removeEventListener('close',restore);body.removeEventListener('click',action);root.removeEventListener('keydown',keys);
      holder.insertBefore(body,after);original.forEach(([e,v])=>e.hidden=v);changed.forEach((v,e)=>e.hidden=v);
      if(count)count.textContent=oldCount;query.value=originalQuery;
      oldKeys===null?open.removeAttribute('aria-keyshortcuts'):open.setAttribute('aria-keyshortcuts',oldKeys);
      roots.delete(root);
    };
    dispose.refresh=refresh;
    roots.set(root,dispose);return dispose;
  }
  ns.commandpalette=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-command]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.reorder)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected reorder root.');
    if(roots.has(root))return roots.get(root);
    const owned=e=>e.closest('[data-es-reorder]')===root;
    const list=[...root.querySelectorAll('[data-es-reorder-list]')].find(owned),status=[...root.querySelectorAll('[data-es-reorder-status]')].find(owned);
    if(!list)return()=>{};
    const previous=new Map(),initialStatus=status?.textContent;
    let active=true;
    const rows=()=>[...list.children].filter(e=>e.matches('[data-es-reorder-item]')&&owned(e));
    const ownRow=(row,selector)=>[...row.querySelectorAll(selector)].find(e=>owned(e)&&e.closest('[data-es-reorder-item]')===row);
    const label=row=>ownRow(row,'[data-es-reorder-label]')?.textContent?.trim()||row.dataset.esReorderItem||row.id;
    function button(row,dir){return ownRow(row,'button[type=button][data-es-reorder-'+dir+']');}
    function remember(e){if(e&&!previous.has(e))previous.set(e,{hidden:e.hidden,disabled:e.disabled,text:e.textContent});}
    function canMove(row,dir){
      const all=rows(),i=all.indexOf(row),other=all[i+dir];
      return i>=0&&!!other&&!row.hidden&&!other.hidden&&!row.hasAttribute('data-es-reorder-fixed')&&!other.hasAttribute('data-es-reorder-fixed')&&
        (dir<0?row.previousElementSibling:row.nextElementSibling)===other;
    }
    function refresh(){
      if(!active)return;
      const all=rows();
      all.forEach((row,i)=>{
        const pos=ownRow(row,'[data-es-reorder-position]');
        if(pos){remember(pos);pos.textContent=String(i+1);pos.hidden=false;}
        for(const [name,dir] of [['up',-1],['down',1]]){
          const b=button(row,name);
          if(b){remember(b);b.hidden=false;b.disabled=previous.get(b).disabled||!canMove(row,dir);}
        }
      });
    }
    function move(row,dir,from){
      if(!canMove(row,dir))return false;
      const other=dir<0?row.previousElementSibling:row.nextElementSibling;
      const doc=root.ownerDocument,focus=doc.activeElement;
      const moving=dir<0?row:other,before=dir<0?other:row;
      if(list.isConnected&&typeof list.moveBefore==='function')list.moveBefore(moving,before);
      else list.insertBefore(moving,before);
      if(!active)return true;
      refresh();
      const all=rows(),index=all.indexOf(row),current=doc.activeElement;
      if(from&&row.contains(focus)&&(current===focus||current===doc.body||current===doc.documentElement)){
        if(focus.matches(':disabled')){const alternative=button(row,dir<0?'down':'up');(alternative&&!alternative.matches(':disabled')?alternative:row).focus({preventScroll:true});}
        else focus.focus({preventScroll:true});
      }
      if(status)status.textContent=(status.dataset.esReorderMessage??'{label} — {position} / {total}').replace(/\{(label|position|total)\}/g,(_,k)=>({label:label(row),position:index+1,total:all.length})[k]);
      root.dispatchEvent(new CustomEvent('es:reorder-change',{bubbles:true,detail:{order:all.map(e=>e.dataset.esReorderItem||e.id),index,item:row}}));
      return true;
    }
    function click(event){
      const b=event.target.closest('button[type=button][data-es-reorder-up],button[type=button][data-es-reorder-down]');
      if(!b||!owned(b)||b.matches(':disabled'))return;
      const row=b.closest('[data-es-reorder-item]');if(!row||row.parentElement!==list)return;
      move(row,b.hasAttribute('data-es-reorder-up')?-1:1,b);
    }
    function key(event){
      if(event.defaultPrevented||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!['ArrowUp','ArrowDown'].includes(event.key))return;
      if(event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])'))return;
      const row=event.target.closest('[data-es-reorder-item]');
      if(row&&row.parentElement===list&&owned(row)){const dir=event.key==='ArrowUp'?-1:1,control=button(row,dir<0?'up':'down');if(!control?.matches(':disabled')&&move(row,dir,event.target))event.preventDefault();}
    }
    root.addEventListener('click',click);root.addEventListener('keydown',key);refresh();
    const dispose=()=>{
      if(!active)return;active=false;root.removeEventListener('click',click);root.removeEventListener('keydown',key);
      previous.forEach((v,e)=>{e.hidden=v.hidden;if(e instanceof HTMLButtonElement)e.disabled=v.disabled;else e.textContent=v.text;});
      if(status)status.textContent=initialStatus;roots.delete(root);
    };
    dispose.refresh=refresh;roots.set(root,dispose);return dispose;
  }
  ns.reorder=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-reorder]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.colorpicker)return;
  const roots=new WeakMap(),valid=v=>/^#[0-9a-f]{6}$/i.test(v);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected color picker.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-color]')===root);
    const picker=own('input[type=color][data-es-color-input]')[0],hex=own('input[type=text][data-es-color-hex]')[0],preview=own('[data-es-color-preview]'),output=own('[data-es-color-output]'),controls=own('[data-es-color-controls]');
    if(!picker||picker.type!=='color'||hex?.name)return()=>{};
    const swatches=own('button[type=button][data-es-color-value]').filter(e=>valid(e.dataset.esColorValue));
    const hidden=[...controls,...swatches,...(hex?[hex]:[])].map(e=>[e,e.hidden]);
    const oldHex=hex?.value,oldInvalid=hex?.getAttribute('aria-invalid'),oldHexDisabled=hex?.disabled;
    const oldSwatches=swatches.map(e=>[e,e.getAttribute('aria-pressed'),e.disabled]);
    const oldPreview=preview.map(e=>[e,e.style.getPropertyValue('--es-color-preview')]),oldOutput=output.map(e=>e.textContent);
    const form=picker.form;
    let active=true,internal=false;
    const belongs=()=>active&&picker.closest('[data-es-color]')===root;
    function paint(){
      if(!belongs())return null;
      const value=picker.value.toLowerCase();
      preview.forEach(e=>e.style.setProperty('--es-color-preview',value));output.forEach(e=>e.textContent=value.toUpperCase());
      swatches.forEach(e=>{e.setAttribute('aria-pressed',String(e.dataset.esColorValue.toLowerCase()===value));e.disabled=picker.matches(':disabled')||oldSwatches.find(row=>row[0]===e)[2];});
      if(hex)hex.disabled=picker.matches(':disabled')||oldHexDisabled;
      return value;
    }
    function sync(){
      const value=paint();
      if(value!==null&&hex&&!internal){hex.value=value.toUpperCase();hex.removeAttribute('aria-invalid');}
    }
    function dispatch(type){if(!belongs())return false;internal=true;try{picker.dispatchEvent(new Event(type,{bubbles:true}));}finally{internal=false;}return belongs();}
    function fromHex(event){
      if(!belongs()||!hex||hex.closest('[data-es-color]')!==root||picker.matches(':disabled')||hex.matches(':disabled'))return;
      const value=hex.value,ok=valid(value);hex.toggleAttribute('aria-invalid',!ok);
      if(!ok){hex.setAttribute('aria-invalid','true');return;}
      if(picker.value!==value.toLowerCase()){picker.value=value;if(!dispatch('input'))return;}
      if(paint()===null)return;
      if(event.type==='change'){hex.value=picker.value.toUpperCase();dispatch('change');}
    }
    function choose(event){
      const b=event.currentTarget;if(!belongs()||b.closest('[data-es-color]')!==root||picker.matches(':disabled')||b.matches(':disabled'))return;
      if(picker.value!==b.dataset.esColorValue.toLowerCase()){picker.value=b.dataset.esColorValue;sync();if(dispatch('input'))dispatch('change');}
      else sync();
    }
    const reset=()=>setTimeout(()=>{if(active)sync();},0);
    controls.forEach(e=>e.hidden=false);swatches.forEach(e=>e.hidden=false);if(hex)hex.hidden=false;
    picker.addEventListener('input',sync);picker.addEventListener('change',sync);hex?.addEventListener('input',fromHex);hex?.addEventListener('change',fromHex);
    swatches.forEach(e=>e.addEventListener('click',choose));form?.addEventListener('reset',reset);
    // Disabled state is native and can change on an ancestor fieldset. Paint only:
    // an invalid draft in the auxiliary hex field must not be overwritten.
    const observer=new MutationObserver(paint);
    observer.observe(picker,{attributes:true,attributeFilter:['disabled']});
    for(let ancestor=picker.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    sync();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();picker.removeEventListener('input',sync);picker.removeEventListener('change',sync);
      hex?.removeEventListener('input',fromHex);hex?.removeEventListener('change',fromHex);form?.removeEventListener('reset',reset);
      swatches.forEach(e=>e.removeEventListener('click',choose));hidden.forEach(([e,v])=>e.hidden=v);
      if(hex){hex.value=oldHex;hex.disabled=oldHexDisabled;oldInvalid===null?hex.removeAttribute('aria-invalid'):hex.setAttribute('aria-invalid',oldInvalid);}
      oldSwatches.forEach(([e,v,d])=>{v===null?e.removeAttribute('aria-pressed'):e.setAttribute('aria-pressed',v);e.disabled=d;});
      oldPreview.forEach(([e,v])=>v?e.style.setProperty('--es-color-preview',v):e.style.removeProperty('--es-color-preview'));
      output.forEach((e,i)=>e.textContent=oldOutput[i]);roots.delete(root);
    };
    dispose.refresh=sync;roots.set(root,dispose);return dispose;
  }
  ns.colorpicker=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-color]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.transferlist)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected transfer list.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-transfer]')===root);
    const source=own('select[multiple][data-es-transfer-source]'),fallback=own('[data-es-transfer-fallback]'),panel=own('[data-es-transfer-panel]'),left=own('select[multiple][data-es-transfer-available]'),right=own('select[multiple][data-es-transfer-selected]');
    const add=own('button[type=button][data-es-transfer-add]'),remove=own('button[type=button][data-es-transfer-remove]'),all=own('button[type=button][data-es-transfer-add-all]'),none=own('button[type=button][data-es-transfer-remove-all]');
    const count=own('[data-es-transfer-count]'),error=own('[data-es-transfer-error]'),status=own('[data-es-transfer-status]');
    if(!source||!fallback||!fallback.contains(source)||!panel||!left||!right||!add||!remove||left.name||right.name||source.required&&!error)return()=>{};
    const saved=[fallback,panel,error,status].filter(Boolean).map(e=>[e,e.hidden]);
    const buttons=[add,remove,all,none].filter(Boolean),originalDisabled=new Map([left,right,...buttons].map(e=>[e,e.disabled]));
    const countText=count?.textContent,errorText=error?.textContent,originalLeft=[...left.childNodes],originalRight=[...right.childNodes];
    const form=source.form,doc=root.ownerDocument;
    let active=true,options=[];
    const belongs=()=>active&&source.closest('[data-es-transfer]')===root;
    const unusable=o=>o.disabled||o.hidden||o.parentElement?.matches('optgroup[disabled],optgroup[hidden]');
    function available(select,onlySelected){return [...select.options].filter(o=>!o.disabled&&!o.hidden&&(!onlySelected||o.selected));}
    function controls(){
      const disabled=source.matches(':disabled');
      left.disabled=disabled||originalDisabled.get(left);right.disabled=disabled||originalDisabled.get(right);
      for(const [b,select,selected] of [[add,left,true],[remove,right,true],[all,left,false],[none,right,false]])if(b)b.disabled=disabled||originalDisabled.get(b)||select.matches(':disabled')||!available(select,selected).length;
    }
    function refresh(){
      if(!belongs())return;
      // Preserve the temporary highlights by the source option identity, not its
      // index, which may change when application code inserts or renames options.
      const highlighted=new Map([left,right].map(select=>[select,new Set([...select.selectedOptions].map(o=>options[Number(o.value)]))]));
      options=[...source.options];
      // The named native select remains the only submitted field.
      for(const [select,selected] of [[left,false],[right,true]]){
        const nodes=options.flatMap((o,i)=>{
          if(o.selected!==selected||o.hidden||o.parentElement?.matches('optgroup[hidden]'))return [];
          const n=document.createElement('option');n.value=String(i);n.textContent=o.label;n.disabled=unusable(o);n.selected=!n.disabled&&highlighted.get(select).has(o);return[n];
        });
        select.replaceChildren(...nodes);
      }
      if(count)count.textContent=String(options.filter(o=>o.selected&&!unusable(o)).length);
      if(error&&source.validity.valid){error.hidden=true;error.textContent='';}
      controls();
    }
    function move(from,to,onlySelected){
      if(!belongs()||source.matches(':disabled')||from.matches(':disabled'))return;
      const before=doc.activeElement;
      const chosen=available(from,onlySelected).map(o=>options[Number(o.value)]).filter(o=>o&&o.closest('select')===source&&!unusable(o));
      if(!chosen.length)return;
      chosen.forEach(o=>o.selected=to);
      source.dispatchEvent(new Event('input',{bubbles:true}));
      if(!belongs())return;
      source.dispatchEvent(new Event('change',{bubbles:true}));
      if(!belongs())return;
      const current=doc.activeElement,destination=to?right:left;
      if((current===before||current===doc.body||current===doc.documentElement)&&!destination.matches(':disabled'))destination.focus({preventScroll:true});
    }
    const bind=(from,to,selected)=>event=>{
      const b=event.currentTarget;if(b.closest('[data-es-transfer]')===root&&!b.matches(':disabled'))move(from,to,selected);
    };
    const listeners=[[add,bind(left,true,true)],[remove,bind(right,false,true)],[all,bind(left,true,false)],[none,bind(right,false,false)]].filter(([e])=>e);
    const invalid=event=>{if(!error)return;event.preventDefault();error.textContent=source.validationMessage;error.hidden=false;
      if(![left,right].includes(document.activeElement))left.focus({preventScroll:false});};
    const reset=()=>setTimeout(()=>{if(active){if(error){error.hidden=true;error.textContent='';}refresh();}},0);
    fallback.hidden=true;panel.hidden=false;if(status)status.hidden=false;
    listeners.forEach(([e,fn])=>e.addEventListener('click',fn));left.addEventListener('change',controls);right.addEventListener('change',controls);
    source.addEventListener('input',refresh);source.addEventListener('change',refresh);source.addEventListener('invalid',invalid);form?.addEventListener('reset',reset);
    const observer=new MutationObserver(records=>{
      if(!belongs())return;
      // Source/fieldset disabled changes need only update controls; option changes
      // rebuild the mirrors while preserving selected identities.
      if(records.some(r=>r.target===source?r.type!=='attributes'||r.attributeName!=='disabled':source.contains(r.target)))refresh();
      else controls();
    });
    observer.observe(source,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden','label','selected','value']});
    const fieldsets=new Set();
    for(const element of [source,left,right,...buttons])for(let ancestor=element.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
    fieldsets.forEach(e=>observer.observe(e,{attributes:true,attributeFilter:['disabled']}));
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;observer.disconnect();listeners.forEach(([e,fn])=>e.removeEventListener('click',fn));left.removeEventListener('change',controls);right.removeEventListener('change',controls);
      source.removeEventListener('input',refresh);source.removeEventListener('change',refresh);source.removeEventListener('invalid',invalid);form?.removeEventListener('reset',reset);
      left.replaceChildren(...originalLeft);right.replaceChildren(...originalRight);
      saved.forEach(([e,v])=>e.hidden=v);originalDisabled.forEach((v,e)=>e.disabled=v);
      if(count)count.textContent=countText;if(error)error.textContent=errorText;roots.delete(root);
    };
    dispose.refresh=refresh;roots.set(root,dispose);return dispose;
  }
  ns.transferlist=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-transfer]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.textfield)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected text field.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-text-field]')===root);
    const field=own('[data-es-text-input]'),counter=own('[data-es-text-counter]'),number=own('[data-es-text-count]'),maximum=own('[data-es-text-maximum]'),status=own('[data-es-text-status]');
    const supported=field instanceof HTMLTextAreaElement||field instanceof HTMLInputElement&&['text','search','url','email','tel'].includes(field.type);
    if(!supported)return()=>{};
    const original=[counter,status].filter(Boolean).map(e=>[e,e.hidden,e.textContent]);
    const oldDescription=field.getAttribute('aria-describedby');
    const oldNumber=number?.textContent,oldMaximum=maximum?.textContent,oldState=root.getAttribute('data-es-text-limit'),oldReady=root.getAttribute('data-es-text-ready');
    // Match the native maxlength unit (UTF-16 code units), not user-perceived glyphs.
    const adaptive=field instanceof HTMLTextAreaElement&&root.hasAttribute('data-es-text-adaptive');
    const nativeSize=globalThis.CSS?.supports('field-sizing','content');
    const originalHeight=field.style.height,originalOverflow=field.style.overflowY;
    let active=true,observer=null,frame=0,lastWidth=-1;
    function resize(){
      if(!active||!adaptive||nativeSize||!field.getClientRects().length)return;
      const style=getComputedStyle(field),border=(parseFloat(style.borderTopWidth)||0)+(parseFloat(style.borderBottomWidth)||0);
      field.style.height='auto';
      const max=parseFloat(style.maxHeight),min=parseFloat(style.minHeight)||0;
      const needed=field.scrollHeight+border;
      field.style.height=Math.max(min,Number.isFinite(max)?Math.min(max,needed):needed)+'px';
      field.style.overflowY=Number.isFinite(max)&&needed>max?'auto':'hidden';
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;resize();});}
    function refresh(){
      if(!active)return;
      const length=field.value.length,max=field.maxLength;
      if(number)number.textContent=String(root.dataset.esTextMode==='remaining'&&max>=0?max-length:length);
      if(maximum)maximum.textContent=max>=0?String(max):'';
      const raw=root.dataset.esTextThreshold,threshold=raw&&Number.isFinite(Number(raw))?Math.max(0,Number(raw)):10;
      let state='';if(max>=0)state=length>max?'over':length===max?'full':max-length<=threshold?'near':'';
      if(state)root.dataset.esTextLimit=state;else root.removeAttribute('data-es-text-limit');
      if(status){
        const message=state?status.getAttribute('data-es-text-'+state)||'':'';
        if(status.textContent!==message)status.textContent=message;
        status.hidden=!message;
      }
      resize();
    }
    const reset=()=>setTimeout(refresh,0);
    if(counter){counter.hidden=false;if(counter.id)field.setAttribute('aria-describedby',[...new Set((oldDescription??'').split(/\s+/).filter(Boolean).concat(counter.id))].join(' '));}if(status){status.hidden=true;status.textContent='';}
    root.setAttribute('data-es-text-ready','');
    const form=field.form;
    field.addEventListener('input',refresh);field.addEventListener('change',refresh);form?.addEventListener('reset',reset);
    const constraints=new MutationObserver(refresh);
    constraints.observe(field,{attributes:true,attributeFilter:['maxlength','value']});
    constraints.observe(root,{attributes:true,attributeFilter:['data-es-text-mode','data-es-text-threshold']});
    if(status)constraints.observe(status,{attributes:true,attributeFilter:['data-es-text-near','data-es-text-full','data-es-text-over']});
    if(adaptive&&!nativeSize){
      if(globalThis.ResizeObserver){observer=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width!==lastWidth){lastWidth=width;schedule();}});observer.observe(root);}
      window.addEventListener('resize',schedule);document.fonts?.ready.then(()=>{if(active)schedule();});
    }
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;field.removeEventListener('input',refresh);field.removeEventListener('change',refresh);form?.removeEventListener('reset',reset);
      constraints.disconnect();observer?.disconnect();window.removeEventListener('resize',schedule);if(frame)cancelAnimationFrame(frame);
      if(adaptive&&!nativeSize){field.style.height=originalHeight;field.style.overflowY=originalOverflow;}
      original.forEach(([e,v,text])=>{e.hidden=v;if(e===status)e.textContent=text;});if(number)number.textContent=oldNumber;if(maximum)maximum.textContent=oldMaximum;
      oldDescription===null?field.removeAttribute('aria-describedby'):field.setAttribute('aria-describedby',oldDescription);
      oldState===null?root.removeAttribute('data-es-text-limit'):root.setAttribute('data-es-text-limit',oldState);
      oldReady===null?root.removeAttribute('data-es-text-ready'):root.setAttribute('data-es-text-ready',oldReady);
      roots.delete(root);
    };
    dispose.refresh=refresh;roots.set(root,dispose);return dispose;
  }
  ns.textfield=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-text-field]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.scrollregion)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected scroll region.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-scroll-region]')===root);
  const viewport=own('[data-es-scroll-viewport]'),track=own('[data-es-scroll-track]'),controls=own('[data-es-scroll-controls]'),prev=own('button[type=button][data-es-scroll-prev]'),next=own('button[type=button][data-es-scroll-next]'),progress=own('[data-es-scroll-progress]');
  if(!viewport||!track||!viewport.contains(track))return()=>{};
  const attrs=new Map([[root,['data-es-scroll-ready','data-es-scroll-start','data-es-scroll-end']],[controls,['hidden']],[prev,['aria-disabled','aria-controls']],[next,['aria-disabled','aria-controls']],[progress,['hidden']]].filter(([e])=>e).map(([e,keys])=>[e,keys.map(k=>[k,e.getAttribute(k)])]));
  const oldProgress=progress?.textContent;
  let active=true,frame=0;
  const vertical=root.dataset.esScrollAxis==='block',rtl=()=>!vertical&&getComputedStyle(viewport).direction==='rtl';
  const geometry=()=>{const max=Math.max(0,vertical?viewport.scrollHeight-viewport.clientHeight:viewport.scrollWidth-viewport.clientWidth);const raw=vertical?viewport.scrollTop:rtl()?-viewport.scrollLeft:viewport.scrollLeft;return {max,pos:Math.max(0,Math.min(max,raw))};};
  function update(){
   frame=0;if(!active)return;
   const {max,pos}=geometry(),start=pos<=1,end=max-pos<=1;
   root.toggleAttribute('data-es-scroll-start',start);root.toggleAttribute('data-es-scroll-end',end);
   for(const [button,disabled] of [[prev,start],[next,end]])if(button){button.setAttribute('aria-disabled',String(disabled||button.matches(':disabled')));}
   if(progress){progress.textContent=String(max?Math.round(pos/max*100):100);progress.hidden=false;}
  }
  function schedule(){if(!frame&&active)frame=requestAnimationFrame(update);}
  function move(dir,button){
   if(!active||!button||button.closest('[data-es-scroll-region]')!==root||button.matches(':disabled'))return;
   // The reflected ARIA state can lag a native disabled change by one frame.
   // Determine whether movement is possible from current native geometry.
   const {max,pos}=geometry();if(dir<0?pos<=1:max-pos<=1)return;
   const size=vertical?viewport.clientHeight:viewport.clientWidth;
   const amount=Math.max(1,size*.8)*dir;
   const smooth=root.hasAttribute('data-es-scroll-smooth')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
   viewport.scrollBy(vertical?{top:amount,behavior:smooth?'smooth':'instant'}:{left:rtl()?-amount:amount,behavior:smooth?'smooth':'instant'});schedule();
  }
  const goPrev=()=>move(-1,prev),goNext=()=>move(1,next);
  viewport.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);prev?.addEventListener('click',goPrev);next?.addEventListener('click',goNext);
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;observer?.observe(viewport);observer?.observe(track);
  const mutation=typeof MutationObserver==='function'?new MutationObserver(schedule):null;mutation?.observe(track,{childList:true,subtree:true,characterData:true});
  const stateObserver=typeof MutationObserver==='function'?new MutationObserver(schedule):null;
  const fieldsets=new Set();
  for(const button of [prev,next].filter(Boolean)){
   stateObserver?.observe(button,{attributes:true,attributeFilter:['disabled']});
   for(let ancestor=button.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
  }
  fieldsets.forEach(e=>stateObserver?.observe(e,{attributes:true,attributeFilter:['disabled']}));
  if(controls)controls.hidden=false;
  if(viewport.id){prev?.setAttribute('aria-controls',viewport.id);next?.setAttribute('aria-controls',viewport.id);}
  root.setAttribute('data-es-scroll-ready','');update();
  const dispose=()=>{
   if(!active)return;active=false;if(frame)cancelAnimationFrame(frame);observer?.disconnect();mutation?.disconnect();stateObserver?.disconnect();
   viewport.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);prev?.removeEventListener('click',goPrev);next?.removeEventListener('click',goNext);
   attrs.forEach((values,e)=>values.forEach(([k,v])=>v===null?e.removeAttribute(k):e.setAttribute(k,v)));
   if(progress)progress.textContent=oldProgress;roots.delete(root);
  };
  dispose.refresh=update;roots.set(root,dispose);return dispose;
 }
 ns.scrollregion=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-scroll-region]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.imagecompare)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected image comparison.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-compare]')===root);
  const stage=own('[data-es-compare-stage]')[0],layers=own('[data-es-compare-layer]'),range=own('input[type=range][data-es-compare-range]')[0],controls=own('[data-es-compare-controls]')[0],output=own('[data-es-compare-output]')[0];
  const reset=own('button[type=button][data-es-compare-reset]')[0];
  if(!stage||layers.length!==2||!layers.every(e=>stage.contains(e))||!range||!controls)return()=>{};
  const originalReady=root.getAttribute('data-es-compare-ready'),oldPosition=stage.style.getPropertyValue('--es-compare-position'),oldHidden=controls.hidden,oldOutput=output?.textContent;
  const start=range.valueAsNumber,form=range.form,oldResetDisabled=reset?.disabled;
  let active=true;
  const belongs=()=>active&&range.closest('[data-es-compare]')===root;
  function updateReset(){if(belongs()&&reset)reset.disabled=oldResetDisabled||range.matches(':disabled');}
  function refresh(){
   if(!belongs())return;updateReset();
   const min=range.min===''?0:Number(range.min),max=range.max===''?100:Number(range.max),value=range.valueAsNumber;
   if(!Number.isFinite(min)||!Number.isFinite(max)||!Number.isFinite(value)||max<=min)return;
   const percent=Math.max(0,Math.min(100,(value-min)/(max-min)*100));
   stage.style.setProperty('--es-compare-position',percent+'%');
   if(output)output.textContent=String(Math.round(percent));
  }
  function restore(){
   if(!belongs()||range.matches(':disabled')||reset?.matches(':disabled')||reset?.closest('[data-es-compare]')!==root)return;
   range.valueAsNumber=start;range.dispatchEvent(new Event('input',{bubbles:true}));
   if(belongs())range.dispatchEvent(new Event('change',{bubbles:true}));
  }
  const formReset=()=>setTimeout(refresh,0);
  root.setAttribute('data-es-compare-ready','');controls.hidden=false;
  range.addEventListener('input',refresh);range.addEventListener('change',refresh);reset?.addEventListener('click',restore);form?.addEventListener('reset',formReset);
  const observer=new MutationObserver(updateReset);
  if(reset){observer.observe(range,{attributes:true,attributeFilter:['disabled']});for(let ancestor=range.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});}
  refresh();
  const dispose=()=>{
   if(!active)return;active=false;observer.disconnect();range.removeEventListener('input',refresh);range.removeEventListener('change',refresh);reset?.removeEventListener('click',restore);form?.removeEventListener('reset',formReset);
   originalReady===null?root.removeAttribute('data-es-compare-ready'):root.setAttribute('data-es-compare-ready',originalReady);
   oldPosition?stage.style.setProperty('--es-compare-position',oldPosition):stage.style.removeProperty('--es-compare-position');
   controls.hidden=oldHidden;if(reset)reset.disabled=oldResetDisabled;if(output)output.textContent=oldOutput;roots.delete(root);
  };
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.imagecompare=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-compare]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.lightbox)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected image gallery.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-lightbox]')===root);
  const dialog=own('dialog[data-es-lightbox-dialog]')[0];
  if(!dialog||typeof dialog.showModal!=='function')return()=>{};
  // A thumbnail link may itself carry data-es-lightbox-caption. Only the
  // dialog's own contents can be the rendered image, legend or controls.
  const part=s=>own(s).find(e=>dialog.contains(e));
  const image=part('img[data-es-lightbox-image]'),caption=part('[data-es-lightbox-caption]'),status=part('[data-es-lightbox-status]'),prev=part('button[data-es-lightbox-prev]'),next=part('button[data-es-lightbox-next]'),original=part('a[data-es-lightbox-original]');
  if(!image||!caption)return()=>{};
  const allowed=a=>{try{return ['http:','https:','file:'].includes(new URL(a.href,document.baseURI).protocol);}catch{return false;}};
  const links=()=>own('a[href][data-es-lightbox-link]').filter(a=>!dialog.contains(a)&&!a.hasAttribute('download')&&['','_self'].includes(a.target)&&allowed(a));
  const saved=new Map(),initial=(el,keys)=>{if(el&&!saved.has(el))saved.set(el,keys.map(k=>[k,el.getAttribute(k)]));};
  initial(root,['data-es-lightbox-ready']);initial(image,['src','alt']);initial(original,['href']);initial(prev,['aria-disabled','hidden']);initial(next,['aria-disabled','hidden']);
  const oldCaption=caption.textContent,oldStatus=status?.textContent;
  let active=true,items=[],index=-1,opener=null,backdropPress=false;
  const labels=a=>({alt:a.querySelector('img')?.alt??'',title:a.dataset.esLightboxCaption??a.closest('figure')?.querySelector('figcaption')?.textContent??a.querySelector('img')?.alt??''});
  function render(){
   const a=items[index];if(!active||!a)return;
   const {alt,title}=labels(a);image.alt=alt;image.src=a.href;caption.textContent=title;
   if(status)status.textContent=(index+1)+' / '+items.length;
   if(original)original.href=a.href;
   for(const [b,edge] of [[prev,index===0],[next,index===items.length-1]])if(b){b.hidden=items.length<2;b.setAttribute('aria-disabled',String(items.length<2||(!root.hasAttribute('data-es-lightbox-loop')&&edge)||b.disabled));}
  }
  function move(delta){
   if(!active||!dialog.open||items.length<2)return;
   const n=index+delta;index=root.hasAttribute('data-es-lightbox-loop')?(n+items.length)%items.length:Math.max(0,Math.min(n,items.length-1));render();
  }
  function open(a){
   if(!active||dialog.open)return false;
   const candidates=links(),candidateIndex=candidates.indexOf(a);
   if(candidateIndex<0)return false;
   items=candidates;index=candidateIndex;opener=a;
   render();try{dialog.showModal();return true;}catch{opener=null;return false;}
  }
  function linkClick(e){
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!(e.target instanceof Element))return;
   const a=e.target.closest('a[data-es-lightbox-link]');if(!a||a.closest('[data-es-lightbox]')!==root)return;
   if(open(a))e.preventDefault();
  }
  const goPrev=()=>{if(prev?.getAttribute('aria-disabled')!=='true')move(-1);},goNext=()=>{if(next?.getAttribute('aria-disabled')!=='true')move(1);};
  function keyboard(e){
   if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;
   if(e.key==='Home'||e.key==='End'){e.preventDefault();index=e.key==='Home'?0:items.length-1;render();}
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const rtl=getComputedStyle(dialog).direction==='rtl';move((e.key==='ArrowRight'?1:-1)*(rtl?-1:1));}
  }
  function close(){
   // A previous close event can arrive during an immediate reopen.
   if(dialog.open)return;
   const focused=document.activeElement;
   if(opener?.isConnected&&(!focused||focused===document.body||focused===document.documentElement||dialog.contains(focused)))opener.focus({preventScroll:true});
   opener=null;backdropPress=false;items=[];index=-1;
  }
  function outside(e){const r=dialog.getBoundingClientRect();return e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);}
  const down=e=>{backdropPress=outside(e);},up=e=>{if(backdropPress&&outside(e)&&root.hasAttribute('data-es-lightbox-backdrop'))dialog.close();backdropPress=false;};
  root.addEventListener('click',linkClick);prev?.addEventListener('click',goPrev);next?.addEventListener('click',goNext);
  dialog.addEventListener('keydown',keyboard);dialog.addEventListener('close',close);dialog.addEventListener('pointerdown',down);dialog.addEventListener('pointerup',up);
  const refresh=()=>{if(!active)return;for(const a of links()){initial(a,['aria-haspopup','aria-controls']);a.setAttribute('aria-haspopup','dialog');if(dialog.id)a.setAttribute('aria-controls',dialog.id);}};
  refresh();root.setAttribute('data-es-lightbox-ready','');
  const dispose=()=>{if(!active)return;active=false;if(dialog.open){dialog.close();close();}
   root.removeEventListener('click',linkClick);prev?.removeEventListener('click',goPrev);next?.removeEventListener('click',goNext);dialog.removeEventListener('keydown',keyboard);dialog.removeEventListener('close',close);dialog.removeEventListener('pointerdown',down);dialog.removeEventListener('pointerup',up);
   for(const [el,attrs] of saved)for(const [k,v] of attrs)v===null?el.removeAttribute(k):el.setAttribute(k,v);
   caption.textContent=oldCaption;if(status)status.textContent=oldStatus;roots.delete(root);
  };
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.lightbox=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-lightbox]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.repeater)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected repeating fields.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-repeat]')===root);
  const list=own('[data-es-repeat-list]')[0],template=own('template[data-es-repeat-template]')[0],add=own('button[type=button][data-es-repeat-add]')[0],status=own('[data-es-repeat-status]')[0];
  if(!list||!template||!add||template.content.children.length!==1||!template.content.firstElementChild.matches('[data-es-repeat-row]'))return()=>{};
  const rows=()=>[...list.children].filter(e=>e.matches('[data-es-repeat-row]'));
  const bound=(v,f)=>v!==undefined&&/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))?Number(v):f;
  const min=bound(root.dataset.esRepeatMin,0),max=Math.max(min,bound(root.dataset.esRepeatMax,Infinity));
  const saved=new Map(),initial=(el,keys)=>{if(el&&!saved.has(el))saved.set(el,keys.map(k=>[k,el.getAttribute(k)]));};
  initial(root,['data-es-repeat-ready']);initial(add,['hidden','aria-disabled','aria-controls']);initial(status,['hidden']);
  const oldStatus=status?.textContent;
  const nextIndex=()=>rows().reduce((next,e)=>Math.max(next,bound(e.dataset.esRepeatRow,0)+1),1);
  let active=true,serial=nextIndex();
  const fields=e=>[...e.querySelectorAll('input:not([type=hidden]),select,textarea,button,[tabindex]')].filter(x=>!x.disabled&&!x.hidden&&x.tabIndex>=0&&x.getClientRects().length);
  const firstField=e=>fields(e).find(x=>x.matches('input,select,textarea'))??fields(e)[0];
  function announce(message){if(status&&message){status.textContent=message.replaceAll('{count}',String(rows().length));status.hidden=false;}}
  function refresh(){
   const count=rows().length;add.setAttribute('aria-disabled',String(add.disabled||count>=max));add.hidden=false;
   for(const row of rows()){
    for(const button of row.querySelectorAll('button[type=button][data-es-repeat-remove]')){
      if(button.closest('[data-es-repeat]')!==root||button.closest('[data-es-repeat-row]')!==row)continue;
      initial(button,['hidden','aria-disabled']);button.hidden=false;button.setAttribute('aria-disabled',String(button.disabled||count<=min));
    }
   }
  }
  function clone(){
   // Application code may have inserted rows since init, including fields without IDs.
   // Advance past those indices too while keeping our own sequence monotonic.
   serial=Math.max(serial,nextIndex());
   const row=template.content.firstElementChild.cloneNode(true),attrs=['id','name','for','aria-labelledby','aria-describedby','aria-controls','list'];
   for(let tries=0;tries<100;tries++){
    const index=serial++,nodes=[row,...row.querySelectorAll('*')];if(!Number.isSafeInteger(index))return null;
    const ids=nodes.filter(e=>e.id).map(e=>e.id.replaceAll('__INDEX__',String(index)));
    if(ids.length!==new Set(ids).size)return null;
    if(ids.some(id=>document.getElementById(id)))continue;
    for(const el of nodes)for(const attr of attrs)if(el.hasAttribute(attr))el.setAttribute(attr,el.getAttribute(attr).replaceAll('__INDEX__',String(index)));
    row.dataset.esRepeatRow=String(index);return row;
   }return null;
  }
  function addRow(){
    if(!active||add.disabled||rows().length>=max)return;
    const row=clone();if(!row)return;
    list.append(row);refresh();firstField(row)?.focus();announce(status?.dataset.esRepeatAdded);
    root.dispatchEvent(new CustomEvent('enderstyle:repeat-add',{bubbles:true,detail:{row,index:row.dataset.esRepeatRow}}));
  }
  function removeRow(button){
   const row=button.closest('[data-es-repeat-row]'),all=rows(),index=all.indexOf(row);
   if(index<0||button.disabled||all.length<=min)return;
   const next=all[index+1]??all[index-1],hadFocus=row.contains(document.activeElement);
   row.remove();for(const el of saved.keys())if(row.contains(el))saved.delete(el);refresh();if(hadFocus)(next&&firstField(next)||add).focus();announce(status?.dataset.esRepeatRemoved);
   root.dispatchEvent(new CustomEvent('enderstyle:repeat-remove',{bubbles:true,detail:{row,index:row.dataset.esRepeatRow}}));
  }
  function click(e){if(e.defaultPrevented||!(e.target instanceof Element))return;const b=e.target.closest('button[type=button][data-es-repeat-remove]');if(!b||b.closest('[data-es-repeat]')!==root)return;removeRow(b);}
  // Native form reset resets values of current rows; it deliberately does not destroy or recreate rows.
  add.addEventListener('click',addRow);list.addEventListener('click',click);root.setAttribute('data-es-repeat-ready','');if(status)status.hidden=false;if(list.id)add.setAttribute('aria-controls',list.id);refresh();
  const dispose=()=>{if(!active)return;active=false;add.removeEventListener('click',addRow);list.removeEventListener('click',click);for(const [el,attrs] of saved)for(const [k,v] of attrs)v===null?el.removeAttribute(k):el.setAttribute(k,v);if(status)status.textContent=oldStatus;roots.delete(root);};
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.repeater=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-repeat]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.searchfield)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected search field.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-search-field]')===root);
  const input=own('input[type=search][data-es-search-input]'),clear=own('button[type=button][data-es-search-clear]');
  if(!input||!clear)return()=>{};
  const oldReady=root.getAttribute('data-es-search-ready'),oldHidden=clear.hidden,oldDisabled=clear.getAttribute('aria-disabled'),oldControls=clear.getAttribute('aria-controls'),form=input.form;
  let active=true;
  function refresh(){
   if(!active)return;
   const unavailable=input.matches(':disabled')||input.readOnly||clear.matches(':disabled'),empty=input.value==='';
   clear.hidden=empty||unavailable;clear.setAttribute('aria-disabled',String(empty||unavailable));
  }
  function clearValue(){
   if(!active||clear.matches(':disabled')||input.matches(':disabled')||input.readOnly||input.value==='')return;
   input.value='';input.focus({preventScroll:true});
   if(!active)return;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   if(!active)return;
   input.dispatchEvent(new Event('change',{bubbles:true}));
   if(!active)return;
   refresh();
   root.dispatchEvent(new CustomEvent('enderstyle:search-clear',{bubbles:true,detail:{input}}));
  }
  const reset=()=>setTimeout(refresh,0);
  root.setAttribute('data-es-search-ready','');if(input.id)clear.setAttribute('aria-controls',input.id);
  input.addEventListener('input',refresh);input.addEventListener('change',refresh);input.addEventListener('search',refresh);clear.addEventListener('click',clearValue);form?.addEventListener('reset',reset);
  const observer=typeof MutationObserver==='function'?new MutationObserver(refresh):null;observer?.observe(input,{attributes:true,attributeFilter:['disabled','readonly','value']});observer?.observe(clear,{attributes:true,attributeFilter:['disabled']});
  // Native disabled state may come from any ancestor of either control.
  const fieldsets=new Set();
  for(const control of [input,clear]){
   for(let ancestor=control.parentElement;ancestor;ancestor=ancestor.parentElement){
    if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);
   }
  }
  for(const fieldset of fieldsets)observer?.observe(fieldset,{attributes:true,attributeFilter:['disabled']});
  refresh();
  const dispose=()=>{if(!active)return;active=false;observer?.disconnect();input.removeEventListener('input',refresh);input.removeEventListener('change',refresh);input.removeEventListener('search',refresh);clear.removeEventListener('click',clearValue);form?.removeEventListener('reset',reset);
   oldReady===null?root.removeAttribute('data-es-search-ready'):root.setAttribute('data-es-search-ready',oldReady);oldDisabled===null?clear.removeAttribute('aria-disabled'):clear.setAttribute('aria-disabled',oldDisabled);oldControls===null?clear.removeAttribute('aria-controls'):clear.setAttribute('aria-controls',oldControls);clear.hidden=oldHidden;roots.delete(root);
  };dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.searchfield=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-search-field]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.conditional)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected conditional field group.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].filter(e=>e.closest('[data-es-conditional]')===root);
  const controls=own('select[data-es-condition-control],input[type=radio][data-es-condition-control],input[type=checkbox][data-es-condition-control]');
  const targets=own('fieldset[data-es-condition-value],fieldset[data-es-condition-values],fieldset[data-es-condition-empty]');
  if(!controls.length||!targets.length)return()=>{};
  const ready=root.getAttribute('data-es-condition-ready'),saved=targets.map(e=>({e,hidden:e.hidden,disabled:e.disabled}));
  const required=own('[data-es-condition-required]').filter(e=>e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement).map(e=>({e,required:e.required}));
  const forms=new Set(controls.map(e=>e.form).filter(Boolean));
  let active=true;
  const values=()=>new Set(controls.flatMap(e=>e instanceof HTMLSelectElement?[...e.selectedOptions].map(x=>x.value):e.checked?[e.value]:[]).filter(v=>v!==''));
  function refresh(){
   if(!active)return;
   const chosen=values(),focused=document.activeElement;let restore=false;
   for(const {e,hidden,disabled} of saved){
    const rules=e.hasAttribute('data-es-condition-value')?[e.dataset.esConditionValue]:(e.dataset.esConditionValues??'').trim().split(/\s+/).filter(Boolean);
    const matches=e.hasAttribute('data-es-condition-empty')?chosen.size===0:rules.some(v=>chosen.has(v)),show=e.hasAttribute('data-es-condition-not')?!matches:matches;
    if((!show||hidden)&&e.contains(focused))restore=true;
    e.hidden=hidden||!show;e.disabled=disabled||Boolean(hidden)||!show;
   }
   for(const {e,required:original} of required){
    const owners=targets.filter(t=>t.contains(e));e.required=original||Boolean(owners.length&&owners.every(t=>!t.hidden&&!t.disabled)&&!e.matches(':disabled'));
   }
   if(restore){const focus=controls.find(e=>!e.matches(':disabled')&&e.getClientRects().length);focus?.focus({preventScroll:true});}
  }
  const reset=()=>setTimeout(refresh,0);
  for(const control of controls){control.addEventListener('change',refresh);control.addEventListener('input',refresh);}
  for(const form of forms)form.addEventListener('reset',reset);
  root.setAttribute('data-es-condition-ready','');refresh();
  const dispose=()=>{if(!active)return;active=false;for(const control of controls){control.removeEventListener('change',refresh);control.removeEventListener('input',refresh);}for(const form of forms)form.removeEventListener('reset',reset);for(const {e,hidden,disabled} of saved){e.hidden=hidden;e.disabled=disabled;}for(const {e,required:originalRequired} of required)e.required=originalRequired;ready===null?root.removeAttribute('data-es-condition-ready'):root.setAttribute('data-es-condition-ready',ready);roots.delete(root);};dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.conditional=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-conditional]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
 'use strict';
 const ns=globalThis.EnderStyle??={};if(ns.filefield)return;
 const roots=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected native file field.');
  if(roots.has(root))return roots.get(root);
  const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-file-field]')===root);
  const input=own('input[type=file][data-es-file-input]'),list=own('[data-es-file-list]'),clear=own('button[type=button][data-es-file-clear]'),status=own('[data-es-file-status]');
  if(!input||!list)return()=>{};
  const ready=root.getAttribute('data-es-file-ready'),oldList=[...list.childNodes],oldHidden=list.hidden,oldClear=clear?.hidden,oldStatus=status?.textContent,oldStatusHidden=status?.hidden,form=input.form;
  let active=true,canRemove=typeof DataTransfer==='function'&&root.hasAttribute('data-es-file-removable');
  const doc=root.ownerDocument,belongs=()=>active&&input.closest('[data-es-file-field]')===root;
  const current=()=>Array.from(input.files??[]),available=()=>belongs()&&!input.matches(':disabled');
  const locale=root.closest('[lang]')?.lang||document.documentElement.lang||undefined;
  const format=size=>{try{return new Intl.NumberFormat(locale,{style:'unit',unit:'byte',unitDisplay:'short',notation:'compact',maximumFractionDigits:1}).format(size);}catch{return String(size)+' B';}};
  function emit(){if(!belongs())return false;input.dispatchEvent(new Event('input',{bubbles:true}));if(!belongs())return false;input.dispatchEvent(new Event('change',{bubbles:true}));return belongs();}
  function refresh(){
   if(!belongs())return;
   const files=current();list.replaceChildren();list.hidden=!files.length;
   for(const [index,file] of files.entries()){
    const item=document.createElement('li');item.className='es-file-field__item';
    const name=document.createElement('span');name.className='es-file-field__name';name.textContent=file.name;
    const size=document.createElement('span');size.className='es-file-field__size';size.textContent=format(file.size);item.append(name,size);
    if(canRemove&&available()){
     const button=document.createElement('button');button.type='button';button.className='es-button es-button--secondary es-button--sm';button.dataset.esFileRemove=String(index);button.textContent=root.dataset.esFileRemoveLabel||'×';
     button.setAttribute('aria-label',(root.dataset.esFileRemoveName||'{name}').replaceAll('{name}',file.name));item.append(button);
    }list.append(item);
   }
   if(clear)clear.hidden=!files.length||!available()||clear.matches(':disabled');
   if(status){status.hidden=false;status.textContent=(files.length?status.dataset.esFileCount||'':status.dataset.esFileEmpty||'').replaceAll('{count}',String(files.length));}
  }
  function remove(index){
   const files=current();if(!active||!available()||!canRemove||!Number.isInteger(index)||index<0||index>=files.length)return;
   const before=doc.activeElement;
   try{const dt=new DataTransfer();files.forEach((f,i)=>{if(i!==index)dt.items.add(f);});input.files=dt.files;}catch{canRemove=false;refresh();input.focus();return;}
   if(!emit()||!available())return;
   const focused=doc.activeElement;
   if(focused===before||focused===doc.body||focused===doc.documentElement){
    const buttons=list.querySelectorAll('[data-es-file-remove]');
    (buttons[Math.min(index,buttons.length-1)]??input).focus({preventScroll:true});
   }
  }
  const click=e=>{if(e.defaultPrevented||!(e.target instanceof Element))return;const b=e.target.closest('button[data-es-file-remove]');if(!b||!list.contains(b)||b.closest('[data-es-file-field]')!==root||b.matches(':disabled'))return;remove(Number(b.dataset.esFileRemove));};
  function clearList(){if(!active||!available()||clear?.closest('[data-es-file-field]')!==root||clear?.matches(':disabled')||!current().length)return;input.value='';input.focus({preventScroll:true});emit();}
  const reset=()=>setTimeout(refresh,0);
  root.setAttribute('data-es-file-ready','');input.addEventListener('change',refresh);list.addEventListener('click',click);clear?.addEventListener('click',clearList);form?.addEventListener('reset',reset);
  const observer=typeof MutationObserver==='function'?new MutationObserver(refresh):null;observer?.observe(input,{attributes:true,attributeFilter:['disabled']});if(clear)observer?.observe(clear,{attributes:true,attributeFilter:['disabled']});const fieldsets=new Set();for(const element of [input,clear].filter(Boolean))for(let ancestor=element.parentElement;ancestor;ancestor=ancestor.parentElement)if(ancestor instanceof HTMLFieldSetElement)fieldsets.add(ancestor);fieldsets.forEach(e=>observer?.observe(e,{attributes:true,attributeFilter:['disabled']}));
  refresh();
  const dispose=()=>{if(!active)return;active=false;observer?.disconnect();input.removeEventListener('change',refresh);list.removeEventListener('click',click);clear?.removeEventListener('click',clearList);form?.removeEventListener('reset',reset);list.replaceChildren(...oldList);list.hidden=oldHidden;if(clear)clear.hidden=oldClear;if(status){status.hidden=oldStatusHidden;status.textContent=oldStatus;}ready===null?root.removeAttribute('data-es-file-ready'):root.setAttribute('data-es-file-ready',ready);roots.delete(root);};
  dispose.refresh=refresh;roots.set(root,dispose);return dispose;
 }
 ns.filefield=Object.freeze({init});
 const boot=()=>document.querySelectorAll('[data-es-file-field]').forEach(init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

