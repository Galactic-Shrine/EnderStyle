/* Native documentation table of contents; all document text remains unchanged. */
(()=>{'use strict';function init(){
 const layout=document.querySelector('.es-doc-layout');if(!layout)return;
 const main=layout.querySelector(':scope > main'),toc=layout.querySelector('[data-es-doc-toc]'),panel=toc?.closest('aside');
 if(!main||!toc||!panel)return;
 const headings=[...main.querySelectorAll('h2')].filter(el=>!el.closest('.doc-preview, [aria-hidden=true]'));
 for(const [index,heading] of headings.entries()){if(!heading.id){let id='doc-heading-'+(index+1);while(document.getElementById(id))id+='-';heading.id=id;}const li=document.createElement('li'),a=document.createElement('a');a.className='es-sidebar__link';a.href='#'+encodeURIComponent(heading.id);a.textContent=heading.textContent.trim();li.append(a);toc.append(li);}
 panel.hidden=!headings.length;
 const small=matchMedia('(max-width:55.99rem)');const sync=()=>{layout.querySelectorAll('aside > details.es-doc-disclosure').forEach(el=>{el.open=!small.matches;});};sync();small.addEventListener('change',sync);
 if(location.hash.startsWith('#doc-heading-'))document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
 }if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();})();
