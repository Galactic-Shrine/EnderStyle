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
const api = globalThis.EnderStyle.theme;
export default api;
export const set = api.set;
export const init = api.init;
