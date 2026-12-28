/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.theme) return;
  const themes = new Set(['light', 'dark', 'auto']);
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
    document.querySelectorAll('[data-es-theme-switcher]').forEach(container => initThemeControls(container));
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
