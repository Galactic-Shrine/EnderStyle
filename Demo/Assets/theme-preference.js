/* Demo-only preference. It does not impose storage on applications using EnderStyle. */
(() => {
  'use strict';
  const key = 'enderstyle.demo.theme.v1';
  const valid = new Set(['light','dark','ender','auto']);
  function read() {try {return localStorage.getItem(key);} catch {return null;}}
  function apply(value) {if (valid.has(value)) document.documentElement.setAttribute('data-es-theme',value);}
  // Runs in the head, before the CSS is painted. The library then syncs the buttons.
  apply(read());
  document.addEventListener('click', event => {
    const button = event.target instanceof Element && event.target.closest('#doc-theme-menu button[data-es-theme-control]');
    if (!button || button.disabled) return;
    const value = button.dataset.esThemeControl;
    if (!valid.has(value)) return;
    try {localStorage.setItem(key,value);} catch { /* Storage restrictions must not break the theme switcher. */ }
  });
  window.addEventListener('storage', event => {if(event.key===key)apply(event.newValue);});
})();
