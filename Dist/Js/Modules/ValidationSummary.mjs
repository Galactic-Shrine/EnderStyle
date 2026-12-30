/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.validationsummary)return;
  const roots=new WeakMap();
  function init(form){
    if(!(form instanceof HTMLFormElement))throw new TypeError('Expected validation form.');
    if(roots.has(form))return roots.get(form);
    const box=form.querySelector('[data-es-validation-summary]');
    const list=box?.querySelector('[data-es-validation-list]');
    if(!box||!list)return()=>{};
    const originalHidden=box.hidden,originalTab=box.getAttribute('tabindex'),originalNodes=[...list.childNodes];
    const originalInvalid=new Map();
    const doc=form.ownerDocument;
    let attempted=false,timer=null,active=true;
    const restore=(e,n,v)=>v===null?e.removeAttribute(n):e.setAttribute(n,v);
    const fields=()=>[...form.elements].filter(e=>(e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement)&&e.willValidate);
    const canFocus=e=>e.isConnected&&!e.matches(':disabled')&&!e.closest('[hidden],[inert]')&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible';
    function label(e){
      const explicit=e.getAttribute('data-es-validation-label');
      if(explicit)return explicit;
      const clean=node=>{
        const copy=node.cloneNode(true);
        copy.querySelectorAll('input,select,textarea,button,[aria-hidden="true"]').forEach(child=>child.remove());
        return copy.textContent.replace(/\s+/g,' ').trim();
      };
      const references=(e.getAttribute('aria-labelledby')??'').trim().split(/\s+/).filter(Boolean).map(id=>doc.getElementById(id)).filter(Boolean);
      return references.map(clean).filter(Boolean).join(' ')||e.getAttribute('aria-label')||[...e.labels??[]].map(clean).filter(Boolean).join(' / ')||e.name||e.id||'';
    }
    const invalidFields=()=>fields().filter(e=>!e.validity.valid);
    function clear(){
      for(const [e,v] of originalInvalid)restore(e,'aria-invalid',v);
      originalInvalid.clear();list.replaceChildren();box.hidden=true;
    }
    function render(focus=false){
      if(!active||!attempted)return;
      const invalid=invalidFields(),set=new Set(invalid);
      for(const [e,v] of originalInvalid)if(!set.has(e)){restore(e,'aria-invalid',v);originalInvalid.delete(e);}
      if(!invalid.length){box.hidden=true;list.replaceChildren();return;}
      const groups=new Map(),nodes=[];
      for(const e of invalid){
        if(!originalInvalid.has(e))originalInvalid.set(e,e.getAttribute('aria-invalid'));
        e.setAttribute('aria-invalid','true');
        const key=e instanceof HTMLInputElement&&e.type==='radio'&&e.name?'radio:'+e.name:e;
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(e);
      }
      for(const members of groups.values()){
        // An invalid radio group can start with a visually hidden native input.
        // Retain one error, but target an actual visible control in that group.
        const first=members[0],target=members.find(canFocus);
        const named=members.find(e=>e.hasAttribute('data-es-validation-label'))??target??first;
        const item=doc.createElement('li'),text=[label(named),first.validationMessage].filter(Boolean).join(' : ');
        if(target){
          const button=doc.createElement('button');button.type='button';button.className='es-validation-summary__link';
          button.textContent=text;button.addEventListener('click',()=>members.find(canFocus)?.focus());item.append(button);
        }else item.textContent=text;
        nodes.push(item);
      }
      list.replaceChildren(...nodes);box.hidden=false;
      if(focus)box.focus();
    }
    const invalid=event=>{
      const e=event.target;
      if(e.form!==form||!fields().includes(e))return;
      // The browser still blocks invalid submission; only the popup is replaced.
      event.preventDefault();attempted=true;
      if(timer!==null)clearTimeout(timer);
      timer=setTimeout(()=>{timer=null;render(true);},0);
    };
    const change=event=>{if(event.target.form===form&&attempted)render();};
    const reset=event=>{if(event.target!==form)return;if(timer!==null){clearTimeout(timer);timer=null;}attempted=false;clear();};
    const submit=event=>{if(event.target===form){attempted=false;clear();}};
    if(originalTab===null)box.tabIndex=-1;
    doc.addEventListener('invalid',invalid,true);doc.addEventListener('input',change);doc.addEventListener('change',change);
    form.addEventListener('reset',reset);form.addEventListener('submit',submit);
    const dispose=()=>{
      if(!active)return;active=false;
      if(timer!==null)clearTimeout(timer);
      doc.removeEventListener('invalid',invalid,true);doc.removeEventListener('input',change);doc.removeEventListener('change',change);
      form.removeEventListener('reset',reset);form.removeEventListener('submit',submit);
      clear();box.hidden=originalHidden;restore(box,'tabindex',originalTab);list.replaceChildren(...originalNodes);roots.delete(form);
    };
    dispose.refresh=()=>render();roots.set(form,dispose);return dispose;
  }
  ns.validationsummary=Object.freeze({init});
  const boot=()=>document.querySelectorAll('form[data-es-validation]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.validationsummary;
export default api;
export const init = api.init;
