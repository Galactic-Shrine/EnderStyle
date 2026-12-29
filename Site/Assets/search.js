/*! EnderStyle — public documentation search presentation */
(() => {
 function init(){
  const button=document.querySelector('#doc-shell-navbar [data-es-doc-global-open]');
  if(!button)return;
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-keyshortcuts','Alt+S');
  const label=button.querySelector('.es-doc-search-trigger-label');
  if(label&&!label.textContent.endsWith('…'))label.textContent+='…';
  const shortcut=document.createElement('kbd');shortcut.className='es-doc-search-shortcut';shortcut.setAttribute('aria-hidden','true');
  shortcut.textContent=/Mac|iPhone|iPad/.test(navigator.platform)?'Option S':'Alt S';button.append(shortcut);
  document.addEventListener('keydown',event=>{
   if(event.defaultPrevented||event.repeat||!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||((event.code!=='KeyS')&&event.key.toLowerCase()!=='s'))return;
   if(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
   if(document.querySelector('dialog[open]')||!button.getClientRects().length)return;
   event.preventDefault();button.click();
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else if(document.querySelector('#doc-shell-navbar [data-es-doc-global-open]'))init();else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
