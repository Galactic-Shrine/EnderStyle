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
const api = globalThis.EnderStyle.tabs;
export default api;
export const init = api.init;
