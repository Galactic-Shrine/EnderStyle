/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.password)return;
  const initialized=new WeakMap();
  // Small, intentionally conservative local estimate. It is not a security
  // guarantee or a substitute for server-side password policy and breach checks.
  function score(value){
    const characters=Array.from(value);
    const length=characters.length;
    if(!length)return 0;
    const unique=new Set(characters).size;
    const variety=[/\p{Ll}/u,/\p{Lu}/u,/\p{N}/u,/[^\p{L}\p{N}\s]/u].filter(pattern=>pattern.test(value)).length;
    if(length<8||unique<4)return 1;
    if(length>=16&&unique>=8)return 4;
    if(length>=12&&unique>=6)return 3;
    if(length>=10&&unique>=5&&variety>=2)return 3;
    return 2;
  }
  const restore=(element,attribute,value)=>value===null?element.removeAttribute(attribute):element.setAttribute(attribute,value);
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected password field.');
    if(initialized.has(root))return initialized.get(root);
    // A nested password widget owns its own native controls and feedback.
    const allOwn=(selector,container=root)=>Array.from(container.querySelectorAll(selector)).filter(element=>element.closest('[data-es-password]')===root);
    const own=(selector,container=root)=>allOwn(selector,container)[0];
    const input=own('input[type=password]');
    if(!(input instanceof HTMLInputElement))return()=>{};
    const toggle=own('button[data-es-password-toggle]');
    const canToggle=toggle instanceof HTMLButtonElement&&toggle.type==='button'&&
      !!toggle.dataset.esPasswordShowLabel?.trim()&&!!toggle.dataset.esPasswordHideLabel?.trim();
    const showNodes=canToggle?allOwn('[data-es-password-show]',toggle):[];
    const hideNodes=canToggle?allOwn('[data-es-password-hide]',toggle):[];
    const strength=own('[data-es-password-strength]'),meter=strength?own('meter',strength):undefined,
      status=strength?own('[data-es-password-status]',strength):undefined;
    const canEstimate=strength instanceof HTMLElement&&meter instanceof HTMLMeterElement;
    const labels=status?['empty','weak','fair','good','strong'].map(key=>status.getAttribute('data-es-password-'+key)):null;
    const hasLabels=labels?.every(label=>label!==null);
    const previousToggle=canToggle?{hidden:toggle.hidden,disabled:toggle.disabled,label:toggle.getAttribute('aria-label'),controls:toggle.getAttribute('aria-controls'),nodes:[...showNodes,...hideNodes].map(e=>[e,e.hidden])}:null;
    const previousStrength=canEstimate?{hidden:strength.hidden,level:strength.getAttribute('data-es-password-level'),attributes:['min','max','value','low','high','optimum'].map(name=>[name,meter.getAttribute(name)]),status:status?.textContent}:null;
    let active=true;
    function setVisible(visible){
      const selection=[input.selectionStart,input.selectionEnd,input.selectionDirection];
      const focused=document.activeElement===input;
      input.type=visible?'text':'password';
      if(focused&&document.activeElement!==input)input.focus({preventScroll:true});
      if(selection[0]!==null&&selection[1]!==null)input.setSelectionRange(selection[0],selection[1],selection[2]??'none');
      if(canToggle){
        toggle.setAttribute('aria-label',visible?toggle.dataset.esPasswordHideLabel:toggle.dataset.esPasswordShowLabel);
        showNodes.forEach(node=>{node.hidden=visible;});hideNodes.forEach(node=>{node.hidden=!visible;});
      }
    }
    function update(){
      if(!active)return;
      if(canToggle){
        toggle.disabled=previousToggle.disabled||input.matches(':disabled');
        if(toggle.disabled&&input.type==='text')setVisible(false);
      }
      if(canEstimate){
        const level=score(input.value);
        meter.value=level;
        strength.dataset.esPasswordLevel=String(level);
        if(status&&hasLabels&&status.textContent!==labels[level])status.textContent=labels[level];
      }
    }
    const click=()=>{if(!input.matches(':disabled'))setVisible(input.type==='password');};
    // The form's default reset action follows the reset event. The mask is
    // restored immediately, then the meter is refreshed after the native reset.
    const reset=()=>{setVisible(false);setTimeout(update,0);};
    const form=input.form;
    if(canToggle){
      if(input.id)toggle.setAttribute('aria-controls',input.id);
      setVisible(false);toggle.hidden=false;toggle.addEventListener('click',click);
    }
    if(canEstimate){
      meter.min=0;meter.max=4;meter.low=2;meter.high=3;meter.optimum=4;strength.hidden=false;
    }
    input.addEventListener('input',update);input.addEventListener('change',update);
    form?.addEventListener('reset',reset);
    const observer=new MutationObserver(update);
    observer.observe(input,{attributes:true,attributeFilter:['disabled']});
    // A disabled fieldset can disable the password input without changing it.
    for(let ancestor=input.parentElement;ancestor;ancestor=ancestor.parentElement){
      if(ancestor instanceof HTMLFieldSetElement)observer.observe(ancestor,{attributes:true,attributeFilter:['disabled']});
    }
    update();
    const dispose=()=>{
      if(!active)return;
      active=false;observer.disconnect();
      setVisible(false);
      input.removeEventListener('input',update);input.removeEventListener('change',update);form?.removeEventListener('reset',reset);
      if(canToggle){
        toggle.removeEventListener('click',click);toggle.hidden=previousToggle.hidden;toggle.disabled=previousToggle.disabled;
        restore(toggle,'aria-label',previousToggle.label);restore(toggle,'aria-controls',previousToggle.controls);
        previousToggle.nodes.forEach(([node,hidden])=>{node.hidden=hidden;});
      }
      if(canEstimate){
        strength.hidden=previousStrength.hidden;restore(strength,'data-es-password-level',previousStrength.level);
        for(const [attribute,value] of previousStrength.attributes)restore(meter,attribute,value);
        if(status)status.textContent=previousStrength.status??'';
      }
      initialized.delete(root);
    };
    initialized.set(root,dispose);return dispose;
  }
  ns.password=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-password]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();


;
const api = globalThis.EnderStyle.password;
export default api;
export const init = api.init;
