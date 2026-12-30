/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};if(ns.commandpalette)return;
  const roots=new WeakMap(),fold=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  function init(root){
    if(!(root instanceof HTMLElement))throw new TypeError('Expected command palette.');
    if(roots.has(root))return roots.get(root);
    const own=s=>[...root.querySelectorAll(s)].find(e=>e.closest('[data-es-command]')===root);
    const fallback=own('[data-es-command-fallback]'),body=own('[data-es-command-body]'),query=own('input[data-es-command-query]'),search=own('[data-es-command-search]');
    const dialog=own('dialog[data-es-command-dialog]'),open=own('button[type=button][data-es-command-open]'),close=own('button[type=button][data-es-command-close]'),empty=own('[data-es-command-empty]'),count=own('[data-es-command-count]');
    if(!fallback||!body||!fallback.contains(body)||!query||!search||!body.contains(query)||!dialog||!open||!close||typeof dialog.showModal!=='function')return()=>{};
    const holder=body.parentNode,after=body.nextSibling;
    const original=[fallback,search,open,empty].filter(Boolean).map(e=>[e,e.hidden]);
    const oldCount=count?.textContent;
    const oldKeys=open.getAttribute('aria-keyshortcuts');
    const originalQuery=query.value;
    const changed=new Map();
    const shortcut=root.hasAttribute('data-es-command-shortcut');
    let active=true;
    const entries=()=>[...body.querySelectorAll('[data-es-command-item]')].filter(e=>e.closest('[data-es-command]')===root);
    const control=e=>e.matches('a[href],button[type=button]')?e:e.querySelector('a[href],button[type=button]');
    const available=()=>entries().filter(e=>!e.closest('[hidden],[inert]')).map(control).filter(e=>e&&!e.matches(':disabled,[aria-disabled=true]')&&e.getClientRects().length);
    function remember(e){if(!changed.has(e))changed.set(e,e.hidden);}
    function refresh(){
      if(!active)return;
      const words=fold(query.value).split(/\s+/).filter(Boolean);
      let visible=0;
      for(const row of entries()){
        remember(row);
        const value=fold((row.textContent??'')+' '+(row.dataset.esCommandKeywords??''));
        row.hidden=changed.get(row)||!words.every(term=>value.includes(term));
        if(!row.hidden)visible++;
      }
      for(const group of body.querySelectorAll('[data-es-command-group]')){
        if(group.closest('[data-es-command]')!==root)continue;
        remember(group);group.hidden=changed.get(group)||![...group.querySelectorAll('[data-es-command-item]')].some(e=>e.closest('[data-es-command]')===root&&!e.hidden);
      }
      if(empty)empty.hidden=visible!==0;if(count)count.textContent=String(visible);
    }
    const openerAvailable=()=>active&&open.isConnected&&!open.closest('[hidden],[inert]')&&!open.matches(':disabled,[aria-disabled=true]');
    const canOpen=()=>openerAvailable()&&dialog.isConnected&&!dialog.open&&!document.querySelector('dialog[open]');
    function show(){
      if(!canOpen())return;
      query.value='';refresh();dialog.showModal();
      // Native autofocus can close or dispose the palette before showModal returns.
      if(active&&dialog.open&&dialog.contains(query))query.focus({preventScroll:true});
    }
    function restore(){
      if(!openerAvailable()||dialog.open)return;
      const focused=document.activeElement;
      if(focused===open||focused===document.body||focused===document.documentElement||dialog.contains(focused))open.focus({preventScroll:true});
    }
    function hide(){if(dialog.open){dialog.close();restore();}}
    function keys(event){
      if(!active||event.defaultPrevented||event.isComposing||!(event.target instanceof Element)||event.target.closest('[data-es-command]')!==root)return;
      if(shortcut&&canOpen()&&!event.repeat&&event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.key.toLowerCase()==='k'&&!event.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false])')){
        event.preventDefault();show();return;
      }
      if(dialog.open&&dialog.contains(event.target)&&event.key==='Escape'){event.preventDefault();event.stopPropagation();hide();return;}
      if(!dialog.open||!body.contains(event.target))return;
      const list=available(),index=list.indexOf(event.target);
      if(event.target===query){
        if(event.key==='ArrowDown'&&list.length){event.preventDefault();list[0].focus();}
        else if(event.key==='ArrowUp'&&list.length){event.preventDefault();list.at(-1).focus();}
        else if(event.key==='Enter'){event.preventDefault();list[0]?.click();}
      }else if(index!==-1){
        let next;
        if(event.key==='ArrowDown')next=(index+1)%list.length;
        else if(event.key==='ArrowUp')next=(index+list.length-1)%list.length;
        else if(event.key==='Home')next=0;
        else if(event.key==='End')next=list.length-1;
        else return;
        event.preventDefault();list[next].focus();
      }
    }
    function action(event){
      if(!active||!(event.target instanceof Element)||event.target.closest('[data-es-command]')!==root)return;
      const item=event.target.closest('a[href],button[type=button]');
      if(item&&available().includes(item))hide();
    }
    dialog.append(body);fallback.hidden=true;open.hidden=false;search.hidden=false;
    if(shortcut)open.setAttribute('aria-keyshortcuts','Alt+K');
    query.addEventListener('input',refresh);open.addEventListener('click',show);close.addEventListener('click',hide);
    dialog.addEventListener('close',restore);body.addEventListener('click',action);root.addEventListener('keydown',keys);
    refresh();
    const dispose=()=>{
      if(!active)return;active=false;hide();
      query.removeEventListener('input',refresh);open.removeEventListener('click',show);close.removeEventListener('click',hide);
      dialog.removeEventListener('close',restore);body.removeEventListener('click',action);root.removeEventListener('keydown',keys);
      holder.insertBefore(body,after);original.forEach(([e,v])=>e.hidden=v);changed.forEach((v,e)=>e.hidden=v);
      if(count)count.textContent=oldCount;query.value=originalQuery;
      oldKeys===null?open.removeAttribute('aria-keyshortcuts'):open.setAttribute('aria-keyshortcuts',oldKeys);
      roots.delete(root);
    };
    dispose.refresh=refresh;
    roots.set(root,dispose);return dispose;
  }
  ns.commandpalette=Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-command]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.commandpalette;
export default api;
export const init = api.init;
