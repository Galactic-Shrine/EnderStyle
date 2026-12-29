/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';
 const dictionaries=globalThis.EnderDocSearchLocales||{};
 const normalize=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase().trim();
 const words=value=>normalize(value).split(/\s+/).filter(Boolean);
 const matches=(value,query)=>words(query).every(word=>normalize(value).includes(word));
 const language=()=>document.documentElement.lang.toLowerCase().split('-')[0];
 const tr=(key,values={})=>{const template=dictionaries[language()]?.[key]??dictionaries.en?.[key]??key;return template.replace(/\{([\w]+)\}/g,(_,name)=>String(values[name]??''));};
 function element(tag,className,text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
 function locateHeading(){const hash=location.hash;if(!hash.startsWith('#es-find='))return;let text;try{text=decodeURIComponent(hash.slice(9));}catch{return;}const main=document.querySelector('.es-doc-layout > main,body > main');if(!main)return;const heading=[...main.querySelectorAll('h1,h2,h3')].find(e=>normalize(e.textContent)===normalize(text));if(!heading)return;heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
 function globalSearch(){
  const nav=document.querySelector('#doc-shell-navbar,#main-navbar,#edge-top-nav'),actions=nav?.querySelector('.es-navbar__actions');
  const index=globalThis.EnderDocSearchIndex;if(!actions||!Array.isArray(index)||!globalThis.EnderStyle?.dialog)return;
  const li=element('li'),button=element('button','es-button es-button--secondary es-doc-search-trigger');button.type='button';button.dataset.esDocGlobalOpen='';button.dataset.esDialogOpen='es-doc-search-dialog';button.setAttribute('aria-label',tr('global.open'));button.title=tr('global.open');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','es-icon');svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');svg.setAttribute('stroke-linecap','round');const circle=document.createElementNS(svg.namespaceURI,'circle');circle.setAttribute('cx','10.5');circle.setAttribute('cy','10.5');circle.setAttribute('r','6.5');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','m15.2 15.2 5.3 5.3');svg.append(circle,path);button.append(svg,element('span','es-doc-search-trigger-label',tr('global.short')));li.append(button);actions.prepend(li);
  const dialog=element('dialog','es-dialog es-doc-search-dialog');dialog.id='es-doc-search-dialog';dialog.setAttribute('aria-labelledby','es-doc-search-title');
  const header=element('header','es-dialog__header'),title=element('h2','es-dialog__title',tr('global.title'));title.id='es-doc-search-title';header.append(title);
  const body=element('div','es-dialog__body'),label=element('label','es-label',tr('global.open'));label.htmlFor='es-doc-global-input';const input=element('input','es-input');input.id=label.htmlFor;input.type='search';input.placeholder=tr('global.placeholder');input.autofocus=true;input.autocomplete='off';
  const status=element('p','es-doc-search-status',tr('global.hint'));status.setAttribute('role','status');const list=element('ul','es-sidebar__list es-doc-search-results');list.dataset.esDocResults='';body.append(label,input,status,list);
  const footer=element('footer','es-dialog__footer'),form=element('form');form.method='dialog';const close=element('button','es-button es-button--secondary',tr('global.close'));close.type='submit';form.append(close);footer.append(form);dialog.append(header,body,footer);document.body.append(dialog);globalThis.EnderStyle.dialog.init(button);
  function render(){list.replaceChildren();const query=input.value.trim();if(!query){status.textContent=tr('global.hint');return;}const found=index.filter(record=>matches(record.title+' '+record.page+' '+(record.aliases??''),query)).sort((a,b)=>Number(normalize(b.title).startsWith(normalize(query)))-Number(normalize(a.title).startsWith(normalize(query))));status.textContent=found.length?tr('global.count',{count:found.length}):tr('global.empty');
   for(const record of found.slice(0,40)){if(!/^[a-z0-9-]+\.html$/.test(record.href))continue;const item=element('li'),a=element('a','es-sidebar__link');a.href=record.href+(record.heading?'#es-find='+encodeURIComponent(record.title):'');a.append(element('strong','',record.title),element('small','',record.page));a.addEventListener('click',()=>{dialog.close();});item.append(a);list.append(item);}}
  input.addEventListener('input',render);button.addEventListener('click',()=>{input.focus();render();});dialog.addEventListener('close',()=>{input.value='';render();});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close();}},true);
  input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){const first=list.querySelector('a');if(first){e.preventDefault();first.focus();}}});
  list.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp'].includes(e.key))return;const links=[...list.querySelectorAll('a')],i=links.indexOf(document.activeElement);if(i<0)return;e.preventDefault();if(e.key==='ArrowUp'&&i===0)input.focus();else links[Math.max(0,Math.min(links.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus();});
 }
 function localSearch(){const main=document.querySelector('.es-doc-layout > main');if(!main||main.querySelector('[data-doc-search],[data-icon-search]'))return;const cards=[...main.querySelectorAll('.gallery-card,.doc-card')];if(cards.length<2)return;
  const box=element('div','es-doc-local-search'),label=element('label','es-label',tr('local.label')),input=element('input','es-input'),status=element('p','es-doc-search-status',tr('local.count',{count:cards.length}));input.id='es-doc-local-input';input.type='search';input.placeholder=tr('local.placeholder');label.htmlFor=input.id;status.setAttribute('role','status');box.append(label,input,status);cards[0].before(box);
  const descriptions=cards.map(card=>({card,text:(card.querySelector('.gallery-meta,.doc-meta')??card).textContent}));const update=()=>{let count=0;descriptions.forEach(({card,text})=>{card.hidden=!matches(text,input.value);if(!card.hidden)count++;});status.textContent=count?tr('local.count',{count}):tr('local.empty');};input.addEventListener('input',update);
 }
 function boot(){globalSearch();localSearch();locateHeading();addEventListener('hashchange',locateHeading);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
