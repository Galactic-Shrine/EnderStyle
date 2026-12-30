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
const api = globalThis.EnderStyle.lightbox;
export default api;
export const init = api.init;
