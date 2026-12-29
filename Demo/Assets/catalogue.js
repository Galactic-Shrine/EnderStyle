/* EnderStyle demo-only enhancements. Source is always plain accessible text without JS. */
(() => {
 'use strict';
 const locale=()=>document.documentElement.lang.split('-')[0].toLowerCase();
 const tr=(key,values={},fallback='')=>{
  const packs=globalThis.EnderDocSearchLocales||{};
  return (packs[locale()]?.[key]??packs.fr?.[key]??fallback).replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));
 };
 function init(){
  document.querySelectorAll('button[data-doc-copy]').forEach(button=>{
   const code=document.getElementById(button.dataset.docCopy);
   const status=button.nextElementSibling;
   if(!code||!status)return;
   button.hidden=false;
   button.addEventListener('click',async()=>{
    if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(code.textContent);status.textContent=tr('copy.success',{},'Code copié.');return;}catch{}}
    const selection=globalThis.getSelection(),range=document.createRange();range.selectNodeContents(code);selection?.removeAllRanges();selection?.addRange(range);status.textContent=tr('copy.fallback',{},'Code sélectionné. Copiez avec Ctrl+C.');
   });
  });
  const input=document.querySelector('[data-doc-search]');
  if(input){input.closest('.doc-filter').hidden=false;const tiles=[...document.querySelectorAll('[data-doc-tile]')],status=document.querySelector('[data-doc-count]');
   input.addEventListener('input',()=>{let visible=0;const q=input.value.trim().toLocaleLowerCase(locale());for(const tile of tiles){tile.hidden=!tile.querySelector('.doc-tile__info').textContent.toLocaleLowerCase(locale()).includes(q);if(!tile.hidden)visible++;}
    document.querySelectorAll('[data-doc-section]').forEach(section=>{section.hidden=!section.querySelector('[data-doc-tile]:not([hidden])');});
    if(status)status.textContent=tr(visible===1?'catalogue.one':'catalogue.many',{count:visible},'{count} page'+(visible===1?'':'s'));});
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
