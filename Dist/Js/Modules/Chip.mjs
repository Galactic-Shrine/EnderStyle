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
const api = globalThis.EnderStyle.chip;
export default api;
export const init = api.init;
