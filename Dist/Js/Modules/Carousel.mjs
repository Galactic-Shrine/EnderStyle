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

;
const api = globalThis.EnderStyle.carousel;
export default api;
export const init = api.init;
