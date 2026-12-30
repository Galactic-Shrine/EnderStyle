/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns=globalThis.EnderStyle??={};
  if(ns.table)return;
  const initialized=new WeakMap(), types=new Set(['text','number','date']);
  function value(cell,type){
    const raw=(cell.getAttribute('data-es-sort-value')??cell.textContent).trim();
    if(!raw)return null;
    if(type==='text')return raw;
    if(type==='number')return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)&&Number.isFinite(Number(raw))?Number(raw):null;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(raw))return null;
    const date=Date.parse(raw+'T00:00:00Z');
    return Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===raw?date:null;
  }
  function init(table){
    if(!(table instanceof HTMLTableElement))throw new TypeError('Expected table element.');
    if(initialized.has(table))return initialized.get(table);
    if(table.tHead?.rows.length!==1||!table.tBodies.length)return ()=>{};
    const headers=[...table.tHead.rows[0].cells];
    const simpleRow=row=>row.cells.length===headers.length&&[...row.cells].every(c=>c.colSpan===1&&c.rowSpan===1);
    const eligible=()=>[...table.tBodies].every(body=>[...body.rows].every(simpleRow));
    if(!simpleRow(table.tHead.rows[0])||!eligible())return ()=>{};
    let collator;try{collator=new Intl.Collator(document.documentElement.lang||undefined,{sensitivity:'base',numeric:true});}catch{collator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});}
    let active=null,direction=1;const controls=[];
    function sort(control){
      // Do not reorder complex body rows that may have been added since initialization.
      if(!eligible())return;
      direction=active===control?-direction:1;active=control;
      const doc=table.ownerDocument,focused=table.contains(doc.activeElement)?doc.activeElement:null;
      const selection=focused&&typeof focused.selectionStart==='number'?[focused.selectionStart,focused.selectionEnd,focused.selectionDirection]:null;
      for(const body of table.tBodies){
        const entries=[...body.rows].map((row,index)=>({row,index,key:value(row.cells[control.index],control.type)}));
        entries.sort((a,b)=>{
          if(a.key===null||b.key===null)return a.key===b.key?a.index-b.index:a.key===null?1:-1;
          const cmp=control.type==='text'?collator.compare(a.key,b.key):(a.key>b.key?1:a.key<b.key?-1:0);
          return cmp?cmp*direction:a.index-b.index;
        });
        // Move only rows that actually change position. Native moveBefore preserves
        // focus and element state; older engines keep the original nodes as well.
        for(let i=0;i<entries.length;i++){
          const row=entries[i].row,current=body.rows[i]??null;
          if(row===current)continue;
          if(body.isConnected&&typeof body.moveBefore==='function')body.moveBefore(row,current);
          else body.insertBefore(row,current);
        }
      }
      // On older engines, moving a focused row can reset focus to the document.
      // Never override a different control selected intentionally by application code.
      if(focused?.isConnected&&table.contains(focused)&&(doc.activeElement===doc.body||doc.activeElement===doc.documentElement)&&!focused.matches(':disabled')&&!focused.closest('[hidden],[inert]')){
        focused.focus({preventScroll:true});
        if(selection&&doc.activeElement===focused)focused.setSelectionRange(...selection);
      }
      for(const c of controls){c.header.removeAttribute('aria-sort');c.button.removeAttribute('data-es-sort-direction');}
      control.header.setAttribute('aria-sort',direction===1?'ascending':'descending');
      control.button.dataset.esSortDirection=direction===1?'ascending':'descending';
    }
    headers.forEach((header,index)=>{
      const type=header.dataset.esSortType;
      if(header.tagName!=='TH'||!types.has(type)||!header.textContent.trim()||header.querySelector('a,button,input,select,textarea,[tabindex],[contenteditable]'))return;
      const original=[...header.childNodes],prior=header.getAttribute('aria-sort');
      const button=document.createElement('button');button.type='button';button.className='es-table__sort';
      const indicator=document.createElement('span');indicator.className='es-table__sort-indicator';indicator.setAttribute('aria-hidden','true');
      button.append(...original,indicator);header.replaceChildren(button);header.removeAttribute('aria-sort');
      const control={header,index,type,button,original,prior};const handler=()=>sort(control);control.handler=handler;
      button.addEventListener('click',handler);controls.push(control);
    });
    if(!controls.length)return ()=>{};
    table.setAttribute('data-es-table-ready','');
    const dispose=()=>{
      if(initialized.get(table)!==dispose)return;
      for(const c of controls){c.button.removeEventListener('click',c.handler);c.header.replaceChildren(...c.original);if(c.prior===null)c.header.removeAttribute('aria-sort');else c.header.setAttribute('aria-sort',c.prior);}
      table.removeAttribute('data-es-table-ready');initialized.delete(table);
    };
    initialized.set(table,dispose);return dispose;
  }
  ns.table=Object.freeze({init});
  const boot=()=>document.querySelectorAll('table[data-es-table-sort]').forEach(init);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.table;
export default api;
export const init = api.init;
