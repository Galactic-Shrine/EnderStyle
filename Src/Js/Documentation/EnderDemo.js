/*! EnderStyle — Galactic-Shrine — MIT License */
(()=>{'use strict';function init(){const link=document.querySelector('[data-es-demo-return]');if(!link)return;
 const origins=new Set(['examples.html','positionnement.html','navbar-variantes.html','catalogue.html','construction.html','installation.html','index.html']);
 const from=new URL(location.href).searchParams.get('from');if(origins.has(from))link.href=from;
 link.addEventListener('click',event=>{if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;try{const ref=new URL(document.referrer),own=new URL(location.href);const dir=own.pathname.slice(0,own.pathname.lastIndexOf('/')+1);if(ref.protocol===own.protocol&&ref.host===own.host&&ref.pathname.startsWith(dir)&&origins.has(ref.pathname.slice(dir.length))&&history.length>1){event.preventDefault();history.back();}}catch{}});
 document.querySelectorAll('a[href="#demo"]').forEach(a=>a.addEventListener('click',e=>e.preventDefault()));
 document.querySelectorAll('form:not([method="dialog"])').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();const target=form.getAttribute('action');if(target?.startsWith('#')&&target.length>1)document.getElementById(target.slice(1))?.scrollIntoView();}));
 }if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();})();
