/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';const ns=globalThis.EnderStyle??={};if(ns.carousel)return;
 const initialized=new WeakMap();
 function init(root){
  if(!(root instanceof HTMLElement))throw new TypeError('Expected carousel element.');if(initialized.has(root))return initialized.get(root);
  const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-carousel]')===root);
  const slides=own('[data-es-carousel-slide]'),controls=own('[data-es-carousel-controls]')[0],status=own('[data-es-carousel-status]')[0];if(slides.length<2||!controls)return()=>{};
  const prev=own('button[data-es-carousel-prev]')[0],next=own('button[data-es-carousel-next]')[0],indicators=own('button[data-es-carousel-go]');if(!prev||!next)return()=>{};
  const valid=indicators.every(e=>/^\d+$/.test(e.dataset.esCarouselGo)&&Number(e.dataset.esCarouselGo)<slides.length);if(!valid)return()=>{};
  const original=new Map();const remember=(el,attrs)=>{if(el)original.set(el,attrs.map(a=>[a,el.getAttribute(a)]));};
  remember(root,['data-es-carousel-ready']);remember(controls,['hidden']);remember(status,['hidden']);slides.forEach(s=>remember(s,['hidden']));[prev,next].forEach(b=>remember(b,['aria-disabled']));indicators.forEach(b=>remember(b,['aria-current']));const originalText=status?.textContent??'';
  const loop=root.dataset.esCarouselLoop==='true';let index=Number(root.dataset.esCarouselStart??0);if(!Number.isInteger(index)||index<0||index>=slides.length)index=0;
  function select(requested){if(!Number.isInteger(requested))return false;const i=loop?(requested+slides.length)%slides.length:Math.max(0,Math.min(slides.length-1,requested));if(i<0||i>=slides.length)return false;index=i;slides.forEach((s,j)=>{s.hidden=j!==index;});prev.setAttribute('aria-disabled',String(!loop&&index===0));next.setAttribute('aria-disabled',String(!loop&&index===slides.length-1));indicators.forEach(b=>{if(Number(b.dataset.esCarouselGo)===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});if(status)status.textContent=slides[index].getAttribute('aria-label')??slides[index].dataset.esCarouselLabel??'';return true;}
  const click=e=>{if(!(e.target instanceof Element))return;const b=e.target.closest('button');if(!b||b.getAttribute('aria-disabled')==='true')return;if(b===prev)select(index-1);else if(b===next)select(index+1);else if(indicators.includes(b))select(Number(b.dataset.esCarouselGo));};
  const key=e=>{if(![prev,next,...indicators].includes(e.target))return;let update;const rtl=getComputedStyle(root).direction==='rtl';switch(e.key){case 'ArrowRight':update=index+(rtl?-1:1);break;case 'ArrowLeft':update=index+(rtl?1:-1);break;case 'Home':update=0;break;case 'End':update=slides.length-1;break;default:return;}e.preventDefault();select(update);};
  root.setAttribute('data-es-carousel-ready','');controls.hidden=false;if(status)status.hidden=false;controls.addEventListener('click',click);controls.addEventListener('keydown',key);select(index);
  const dispose=()=>{controls.removeEventListener('click',click);controls.removeEventListener('keydown',key);for(const [el,attrs]of original)for(const [name,value]of attrs){if(value===null)el.removeAttribute(name);else el.setAttribute(name,value);}if(status)status.textContent=originalText;initialized.delete(root);};initialized.set(root,dispose);return dispose;
 }
 ns.carousel=Object.freeze({init});const boot=()=>document.querySelectorAll('[data-es-carousel]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();})();

;
const api = globalThis.EnderStyle.carousel;
export default api;
export const init = api.init;
