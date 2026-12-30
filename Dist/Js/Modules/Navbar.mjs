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
const api = globalThis.EnderStyle.navbar;
export default api;
export const init = api.init;
