/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';function init(){
 const layout=document.querySelector('.es-doc-layout');if(!layout)return;
 const main=layout.querySelector(':scope > main'),toc=layout.querySelector('[data-es-doc-toc]'),panel=toc?.closest('aside');if(!main||!toc||!panel)return;
 const visibleHeading=el=>!el.closest('.doc-preview,.gallery-preview,[aria-hidden=true]');
 const headings=[...main.querySelectorAll('h2')].filter(visibleHeading);const groups=new Map(),entries=[],seen=new Set();let serial=0;
 function label(heading,stripBadge=false){if(!stripBadge)return heading.textContent.trim();const clone=heading.cloneNode(true);clone.querySelectorAll('.es-badge').forEach(e=>e.remove());return clone.textContent.trim();}
 function target(heading){if(!heading.id){let id='doc-heading-'+(++serial);while(document.getElementById(id))id='doc-heading-'+(++serial);heading.id=id;}return heading.id;}
 function item(heading,groupName){if(seen.has(heading))return;seen.add(heading);if(groupName){let group=groups.get(groupName);if(!group){group={name:groupName,headings:[]};groups.set(groupName,group);entries.push(group);}group.headings.push(heading);}else entries.push({heading});}
 for(const heading of headings){
  const meta=heading.closest('.gallery-meta,.doc-meta'),badge=meta?.querySelector('.es-badge');const category=meta?.dataset.docCategory??badge?.textContent.trim();
  if(category){item(heading,category);continue;}
  const section=heading.closest('section[data-icon-category],section[data-doc-section],section[data-brand-flat-category],section[data-brand-category]');
  if(section&&section.querySelector('h2')===heading){const children=[...section.querySelectorAll('h3')].filter(visibleHeading);if(children.length){const name=label(heading,true);target(heading);children.forEach(child=>item(child,name));continue;}}
  item(heading,null);
 }
 function link(heading){const li=document.createElement('li'),a=document.createElement('a');a.className='es-sidebar__link';a.href='#'+encodeURIComponent(target(heading));a.textContent=label(heading);li.append(a);return li;}
 let first=true;for(const entry of entries){if(entry.heading){toc.append(link(entry.heading));continue;}const li=document.createElement('li'),details=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ul');details.className='es-sidebar es-doc-toc-group';details.dataset.esDocTocCategory=entry.name;details.open=first;first=false;summary.textContent=entry.name;list.className='es-sidebar__list';entry.headings.forEach(h=>list.append(link(h)));details.append(summary,list);li.append(details);toc.append(li);}
 panel.hidden=!entries.length;
 const small=matchMedia('(max-width:55.99rem)');const sync=()=>{layout.querySelectorAll('aside > details.es-doc-disclosure').forEach(el=>{el.open=!small.matches;});};sync();small.addEventListener('change',sync);
 if(location.hash.startsWith('#doc-heading-')){const id=decodeURIComponent(location.hash.slice(1));document.getElementById(id)?.scrollIntoView();const match=[...toc.querySelectorAll('a')].find(a=>a.hash==='#'+encodeURIComponent(id));const group=match?.closest('details.es-doc-toc-group');if(group)group.open=true;}
 }if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();})();
