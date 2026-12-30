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
const api = globalThis.EnderStyle.overlay;
export default api;
export const initTooltip = api.initTooltip;
export const initPopover = api.initPopover;
