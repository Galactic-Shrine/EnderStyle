/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.contextmenu)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected context region.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-context]')===root);
    const area=own('[data-es-context-area]'),details=own('details[data-es-context-details]');
    const summary=details?.querySelector(':scope > summary'),panel=details?.querySelector(':scope > [data-es-context-panel]');
    if(!area||!summary||!panel)return()=>{};
    const originalOpen=details.open,originalPosition=panel.getAttribute('style');
    let opener=summary,x=0,y=0,active=true,anchorRect=null;
    const items=()=>[...panel.querySelectorAll('a[href],button:not(:disabled)')].filter(e=>e.getClientRects().length&&!e.closest('[hidden],[inert]')&&e.getAttribute('aria-disabled')!=='true');
    function place(){
      if(!details.open)return;
      const gap=8,bounds=panel.getBoundingClientRect();
      panel.style.setProperty('--es-context-x',Math.max(gap,Math.min(x,document.documentElement.clientWidth-bounds.width-gap))+'px');
      panel.style.setProperty('--es-context-y',Math.max(gap,Math.min(y,window.innerHeight-bounds.height-gap))+'px');
    }
    function open(from,left,top){
      opener=from; x=left;y=top;details.open=true;place();(items()[0]||summary).focus({preventScroll:true});anchorRect=opener.getBoundingClientRect();
    }
    function close(restore=false){
      if(!details.open)return;
      details.open=false;
      if(restore&&opener.isConnected)opener.focus({preventScroll:true});
    }
    function fromElement(from){const r=from.getBoundingClientRect();open(from,r.left,r.bottom+4);}
    function context(event){
      if(event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),a,button')||event.defaultPrevented)return;
      event.preventDefault();open(area,event.clientX,event.clientY);
    }
    function trigger(event){event.preventDefault();details.open?close(true):fromElement(summary);}
    function keys(event){
      if(event.defaultPrevented)return;
      if(event.target===area&&(event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')){
        event.preventDefault();fromElement(area);return;
      }
      if(!details.open)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return;}
      if(!panel.contains(event.target))return;
      const list=items(),i=list.indexOf(event.target);
      if(!list.length||i<0)return;
      let next;
      if(event.key==='ArrowDown')next=(i+1)%list.length;
      else if(event.key==='ArrowUp')next=(i+list.length-1)%list.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=list.length-1;
      else return;
      event.preventDefault();list[next].focus();
    }
    function outside(event){if(!panel.contains(event.target)&&!summary.contains(event.target))close();}
    function guardAction(event){
      const item=event.target instanceof Element?event.target.closest('a[href],button'):null;
      if(item&&panel.contains(item)&&(item.matches(':disabled')||item.getAttribute('aria-disabled')==='true')){event.preventDefault();event.stopImmediatePropagation();}
    }
    function action(event){
      const item=event.target instanceof Element?event.target.closest('a[href],button:not(:disabled)'):null;
      if(item&&panel.contains(item)&&item.getAttribute('aria-disabled')!=='true'){
        // A command may deliberately transfer focus to a field or another control.
        const current=document.activeElement;
        close(item.tagName==='BUTTON'&&(panel.contains(current)||current===document.body));
      }
    }
    function focusout(event){if(event.relatedTarget&&!root.contains(event.relatedTarget))close();}
    function scroll(event){
      if(!details.open||panel.contains(event.target)||!anchorRect)return;
      // A delayed scroll event from bringing the trigger into view must not close a newly opened menu.
      const current=opener.getBoundingClientRect();
      if(Math.abs(current.left-anchorRect.left)>1||Math.abs(current.top-anchorRect.top)>1)close();
    }
    root.setAttribute('data-es-context-ready','');details.open=false;
    area.addEventListener('contextmenu',context);summary.addEventListener('click',trigger);
    root.addEventListener('keydown',keys);root.addEventListener('focusout',focusout);panel.addEventListener('click',action);panel.addEventListener('click',guardAction,true);panel.addEventListener('auxclick',guardAction,true);
    document.addEventListener('pointerdown',outside);window.addEventListener('resize',place);document.addEventListener('scroll',scroll,true);
    const dispose=()=>{
      if(!active)return;active=false;
      area.removeEventListener('contextmenu',context);summary.removeEventListener('click',trigger);
      root.removeEventListener('keydown',keys);root.removeEventListener('focusout',focusout);panel.removeEventListener('click',action);panel.removeEventListener('click',guardAction,true);panel.removeEventListener('auxclick',guardAction,true);
      document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',place);document.removeEventListener('scroll',scroll,true);
      root.removeAttribute('data-es-context-ready');details.open=originalOpen;
      originalPosition===null?panel.removeAttribute('style'):panel.setAttribute('style',originalPosition);
      roots.delete(root);
    };
    roots.set(root,dispose);return dispose;
  }
  ns.contextmenu=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-context]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.contextmenu;
export default api;
export const init = api.init;
