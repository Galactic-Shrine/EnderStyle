/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.bulkselect)return;
  const roots=new WeakMap();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected selection root.');
    if(roots.has(root))return roots.get(root);
    const own=selector=>[...root.querySelectorAll(selector)].filter(e=>e.closest('[data-es-bulk]')===root);
    const masters=own('input[type=checkbox][data-es-bulk-all]');
    const controls=own('[data-es-bulk-controls]');
    const counts=own('[data-es-bulk-count]'),visibleCounts=own('[data-es-bulk-visible-count]');
    const actions=own('button[data-es-bulk-action],button[type=button][data-es-bulk-clear]');
    const clearButtons=actions.filter(e=>e.hasAttribute('data-es-bulk-clear')&&e.type==='button');
    const masterState=masters.map(e=>({e,checked:e.checked,indeterminate:e.indeterminate,disabled:e.disabled}));
    const hiddenState=controls.map(e=>[e,e.hidden]);
    const actionState=actions.map(e=>[e,e.disabled]);
    const countState=[...counts,...visibleCounts].map(e=>[e,e.textContent]);
    let active=true,changing=false;
    const items=()=>own('input[type=checkbox][data-es-bulk-item]').filter(e=>!e.matches(':disabled'));
    const visible=e=>!e.closest('[hidden],[data-es-filter-excluded]');
    const candidates=()=>items().filter(e=>root.dataset.esBulkScope==='all'||visible(e));
    const eligible=e=>active&&e.closest('[data-es-bulk]')===root&&e.matches('input[type=checkbox][data-es-bulk-item]:not(:disabled)');
    const inScope=(e,scoped)=>eligible(e)&&(!scoped||root.dataset.esBulkScope==='all'||visible(e));
    const setDisabled=(e,v)=>{if(e.disabled!==v)e.disabled=v;};
    function refresh(){
      if(!active)return;
      const all=items(),scope=candidates(),total=all.filter(e=>e.checked).length,chosen=scope.filter(e=>e.checked).length;
      for(const saved of masterState){
        saved.e.checked=scope.length>0&&chosen===scope.length;
        saved.e.indeterminate=chosen>0&&chosen<scope.length;
        setDisabled(saved.e,saved.disabled||scope.length===0);
      }
      counts.forEach(e=>{if(e.textContent!==String(total))e.textContent=String(total);});
      const visibleTotal=all.filter(e=>visible(e)&&e.checked).length;
      visibleCounts.forEach(e=>{if(e.textContent!==String(visibleTotal))e.textContent=String(visibleTotal);});
      for(const [e,disabled] of actionState)setDisabled(e,disabled||total===0);
    }
    function apply(targets,checked,scoped=false){
      if(!active||changing)return;
      changing=true;
      try{
        for(const e of targets){
          // An earlier app handler can move, hide or disable a later checkbox,
          // or dispose the entire instance. Recheck ownership before each mutation.
          if(!active)break;
          if(e.checked===checked||!inScope(e,scoped))continue;
          e.checked=checked;
          e.dispatchEvent(new Event('input',{bubbles:true}));
          if(eligible(e))e.dispatchEvent(new Event('change',{bubbles:true}));
        }
      }finally{changing=false;refresh();}
    }
    function change(event){
      const e=event.target;
      if(changing||!(e instanceof HTMLInputElement)||e.closest('[data-es-bulk]')!==root)return;
      if(masters.includes(e)&&!e.matches(':disabled'))apply(candidates(),e.checked,true);
      else if(e.matches('input[type=checkbox][data-es-bulk-item]'))refresh();
    }
    const clear=event=>{
      if(!active||changing||event.currentTarget.closest('[data-es-bulk]')!==root||event.currentTarget.matches(':disabled'))return;
      const doc=root.ownerDocument,hadFocus=event.currentTarget===doc.activeElement;
      apply(items(),false);
      if(active&&hadFocus&&(doc.activeElement===event.currentTarget||doc.activeElement===doc.body)){
        const target=masters.find(e=>!e.matches(':disabled'))??items().find(visible)??own('input[data-es-filter-query]').find(e=>!e.matches(':disabled')&&visible(e));
        target?.focus();
      }
    };
    const reset=event=>{if(items().some(e=>e.form===event.target)||masters.some(e=>e.form===event.target))setTimeout(refresh,0);};
    controls.forEach(e=>e.hidden=false);
    root.addEventListener('change',change);
    root.ownerDocument.addEventListener('reset',reset,true);
    clearButtons.forEach(e=>e.addEventListener('click',clear));
    // Watch only structural or eligibility changes, not our own counters.
    const observer=new MutationObserver(records=>{
      if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)))refresh();
    });
    observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden','checked','data-es-filter-excluded','data-es-bulk-scope','data-es-bulk-item','type']});
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;
      observer.disconnect();
      root.removeEventListener('change',change);
      root.ownerDocument.removeEventListener('reset',reset,true);
      clearButtons.forEach(e=>e.removeEventListener('click',clear));
      for(const s of masterState){s.e.checked=s.checked;s.e.indeterminate=s.indeterminate;s.e.disabled=s.disabled;}
      hiddenState.forEach(([e,v])=>e.hidden=v);actionState.forEach(([e,v])=>e.disabled=v);
      countState.forEach(([e,v])=>e.textContent=v);roots.delete(root);
    };
    dispose.refresh=refresh;
    roots.set(root,dispose);return dispose;
  }
  ns.bulkselect=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-bulk]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.bulkselect;
export default api;
export const init = api.init;
