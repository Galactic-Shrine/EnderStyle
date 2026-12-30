/*! EnderStyle — Galactic-Shrine — MIT License */
(() => {
  'use strict';
  const ns = globalThis.EnderStyle ??= {};
  if (ns.scrollspy) return;
  const initialized = new WeakMap();
  function init(nav) {
    if (!(nav instanceof Element)) throw new TypeError('Expected scrollspy navigation Element.');
    if (initialized.has(nav)) return initialized.get(nav);
    const rootId = nav.getAttribute('data-es-scrollspy-root');
    const root = rootId ? document.getElementById(rootId) : null;
    if (rootId && !root) return () => {};
    const previous = new Map(), entries = [];
    for (const link of nav.querySelectorAll('a[href^="#"]')) {
      const owner = link.closest('[data-es-scrollspy]');
      if (owner && owner !== nav && nav.contains(owner)) continue;
      let id;
      try { id = decodeURIComponent(link.getAttribute('href').slice(1)); } catch { continue; }
      if (!id) continue;
      const target = document.getElementById(id);
      if (!target || (root && !root.contains(target)) || entries.some(e => e.target === target)) continue;
      entries.push({link, target}); previous.set(link, link.getAttribute('aria-current'));
    }
    if (!entries.length) return () => {};
    const scrollTarget = root ?? window;
    let frame = 0, selected, disposed = false;
    const raw = Number(nav.getAttribute('data-es-scrollspy-offset') ?? 12);
    const offset = Number.isFinite(raw) ? Math.max(0, raw) : 12;
    function select(link) {
      if(selected===link)return;
      selected=link;
      for(const entry of entries){
        if(entry.link===selected)entry.link.setAttribute('aria-current','location');
        else entry.link.removeAttribute('aria-current');
      }
    }
    function update() {
      frame = 0;
      if (disposed) return;
      const y = root ? root.getBoundingClientRect().top + root.clientTop : 0;
      const height = root ? root.clientHeight : window.innerHeight;
      const line = y + Math.min(offset, Math.max(0, height - 1));
      const visible = entries.filter(e => e.target.isConnected && e.target.getClientRects().length)
        .map(e => ({...e, top: e.target.getBoundingClientRect().top})).sort((a,b) => a.top-b.top);
      if (!visible.length) {select(null);return;}
      let next = visible[0];
      for (const e of visible) if (e.top <= line + 1) next = e; else break;
      const scrolling = root ?? document.scrollingElement;
      if (scrolling && scrolling.scrollHeight > scrolling.clientHeight + 2 &&
          scrolling.scrollTop + scrolling.clientHeight >= scrolling.scrollHeight - 2) next = visible.at(-1);
      select(next.link);
    }
    function schedule() { if (!frame && !disposed) frame = requestAnimationFrame(update); }
    scrollTarget.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    if (observer) { observer.observe(root ?? document.documentElement); entries.forEach(e=>observer.observe(e.target)); }
    function dispose() {
      if(disposed)return;disposed = true; if(frame) cancelAnimationFrame(frame);
      scrollTarget.removeEventListener('scroll',schedule); window.removeEventListener('resize',schedule); window.removeEventListener('hashchange',schedule);
      observer?.disconnect();
      for(const [link,value] of previous) { if(value===null) link.removeAttribute('aria-current'); else link.setAttribute('aria-current',value); }
      nav.removeAttribute('data-es-scrollspy-ready'); initialized.delete(nav);
    }
    initialized.set(nav,dispose); nav.setAttribute('data-es-scrollspy-ready',''); update(); return dispose;
  }
  ns.scrollspy = Object.freeze({init});
  const boot=()=>document.querySelectorAll('[data-es-scrollspy]').forEach(nav=>init(nav));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

;
const api = globalThis.EnderStyle.scrollspy;
export default api;
export const init = api.init;
