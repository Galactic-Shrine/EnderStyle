/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.textfield)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected text field.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-text-field]')===root);
    const field=own('[data-es-text-input]'),counter=own('[data-es-text-counter]'),number=own('[data-es-text-count]'),maximum=own('[data-es-text-maximum]'),status=own('[data-es-text-status]');
    const supported=field instanceof HTMLTextAreaElement||field instanceof HTMLInputElement&&['text','search','url','email','tel'].includes(field.type);
    if(!supported)return()=>{};
    const original=[counter,status].filter(Boolean).map(e=>[e,e.hidden,e.textContent]);
    const oldDescription=field.getAttribute('aria-describedby');
    const oldNumber=number?.textContent,oldMaximum=maximum?.textContent,oldState=root.getAttribute('data-es-text-limit'),oldReady=root.getAttribute('data-es-text-ready');
    // Match the native maxlength unit (UTF-16 code units), not user-perceived glyphs.
    const adaptive=field instanceof HTMLTextAreaElement&&root.hasAttribute('data-es-text-adaptive');
    const nativeSize=globalThis.CSS?.supports('field-sizing','content');
    const originalHeight=field.style.height,originalOverflow=field.style.overflowY;
    let active=true,observer=null,frame=0,lastWidth=-1;
    function resize(){
      if(!active||!adaptive||nativeSize||!field.getClientRects().length)return;
      const style=getComputedStyle(field),border=(parseFloat(style.borderTopWidth)||0)+(parseFloat(style.borderBottomWidth)||0);
      field.style.height='auto';
      const max=parseFloat(style.maxHeight),min=parseFloat(style.minHeight)||0;
      const needed=field.scrollHeight+border;
      field.style.height=Math.max(min,Number.isFinite(max)?Math.min(max,needed):needed)+'px';
      field.style.overflowY=Number.isFinite(max)&&needed>max?'auto':'hidden';
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;resize();});}
    function refresh(){
      if(!active)return;
      const length=field.value.length,max=field.maxLength;
      if(number)number.textContent=String(root.dataset.esTextMode==='remaining'&&max>=0?max-length:length);
      if(maximum)maximum.textContent=max>=0?String(max):'';
      const raw=root.dataset.esTextThreshold,threshold=raw&&Number.isFinite(Number(raw))?Math.max(0,Number(raw)):10;
      let state='';if(max>=0)state=length>max?'over':length===max?'full':max-length<=threshold?'near':'';
      if(state)root.dataset.esTextLimit=state;else root.removeAttribute('data-es-text-limit');
      if(status){
        const message=state?status.getAttribute('data-es-text-'+state)||'':'';
        if(status.textContent!==message)status.textContent=message;
        status.hidden=!message;
      }
      resize();
    }
    const reset=()=>setTimeout(refresh,0);
    if(counter){counter.hidden=false;if(counter.id)field.setAttribute('aria-describedby',[...new Set((oldDescription??'').split(/\s+/).filter(Boolean).concat(counter.id))].join(' '));}if(status){status.hidden=true;status.textContent='';}
    root.setAttribute('data-es-text-ready','');
    const form=field.form;
    field.addEventListener('input',refresh);field.addEventListener('change',refresh);form?.addEventListener('reset',reset);
    const constraints=new MutationObserver(refresh);
    constraints.observe(field,{attributes:true,attributeFilter:['maxlength','value']});
    constraints.observe(root,{attributes:true,attributeFilter:['data-es-text-mode','data-es-text-threshold']});
    if(status)constraints.observe(status,{attributes:true,attributeFilter:['data-es-text-near','data-es-text-full','data-es-text-over']});
    if(adaptive&&!nativeSize){
      if(globalThis.ResizeObserver){observer=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width!==lastWidth){lastWidth=width;schedule();}});observer.observe(root);}
      window.addEventListener('resize',schedule);document.fonts?.ready.then(()=>{if(active)schedule();});
    }
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;field.removeEventListener('input',refresh);field.removeEventListener('change',refresh);form?.removeEventListener('reset',reset);
      constraints.disconnect();observer?.disconnect();window.removeEventListener('resize',schedule);if(frame)cancelAnimationFrame(frame);
      if(adaptive&&!nativeSize){field.style.height=originalHeight;field.style.overflowY=originalOverflow;}
      original.forEach(([e,v,text])=>{e.hidden=v;if(e===status)e.textContent=text;});if(number)number.textContent=oldNumber;if(maximum)maximum.textContent=oldMaximum;
      oldDescription===null?field.removeAttribute('aria-describedby'):field.setAttribute('aria-describedby',oldDescription);
      oldState===null?root.removeAttribute('data-es-text-limit'):root.setAttribute('data-es-text-limit',oldState);
      oldReady===null?root.removeAttribute('data-es-text-ready'):root.setAttribute('data-es-text-ready',oldReady);
      roots.delete(root);
    };
    dispose.refresh=refresh;roots.set(root,dispose);return dispose;
  }
  ns.textfield=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-text-field]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.textfield;
export default api;
export const init = api.init;
