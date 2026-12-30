import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile,mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { compileString } from 'sass';
import { fixture } from './browser-fixture.mjs';

const cssDefault=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const cssCustom=compileString('@use "EnderStyle" with ($config-tabs-tab-padding: .45rem .7rem, $config-tabs-panel-radius: .9rem, $config-tabs-vertical-list-width: 8rem, $config-pagination-size: 2rem, $config-pagination-radius: .7rem, $config-nav-link-padding: .4rem .6rem, $config-nav-radius: .9rem, $config-sidebar-width: 13rem, $config-sidebar-compact-link-size: .75rem, $config-sidebar-link-padding: .4rem .5rem, $config-drawer-width: 18rem, $config-drawer-height: 18rem, $config-drawer-padding: .7rem, $config-drawer-max-viewport-height: 65, $config-tooltip-max-width: 14rem, $config-tooltip-font-size: .8rem, $config-popover-width: 16rem, $config-popover-padding: .7rem, $config-gallery-min-width: 9rem, $config-carousel-padding: .65rem, $config-carousel-indicator-size: 1.65rem, $config-table-compact-block: .2rem, $config-table-compact-inline: .4rem, $config-table-sort-height: 1.6rem);',{loadPaths:[resolve('Src/Scss')]}).css;
const html=`<main id="examples" style="max-width:60rem;margin:auto;padding:.75rem;display:grid;gap:1rem">
<nav class="es-nav es-nav--horizontal"><a class="es-nav__brand" href="#">Ender</a><ul class="es-nav__links"><li><a href="#" aria-current="page">Accueil</a></li><li><a href="#">Documentation</a></li></ul></nav>
<section class="es-tabs es-tabs--vertical"><div class="es-tabs__list" role="tablist"><a class="es-tabs__tab" href="#panel" role="tab" aria-selected="true">Aperçu</a><a class="es-tabs__tab" href="#panel" role="tab">Détails</a></div><div class="es-tabs__panels"><div class="es-tabs__panel" id="panel" role="tabpanel">Panneau d'onglet</div></div></section>
<nav aria-label="Pagination"><ul class="es-pagination"><li><a href="#">1</a></li><li><a href="#" aria-current="page">2</a></li><li><a href="#">3</a></li></ul></nav>
<div class="es-sidebar-layout"><aside class="es-sidebar es-sidebar--compact"><h2 class="es-sidebar__title">Sections</h2><ul class="es-sidebar__list"><li><a href="#" class="es-sidebar__link" aria-current="page">Accueil</a></li><li><details class="es-sidebar__section" open><summary>Catégories</summary><ul><li><a class="es-sidebar__link" href="#">Exemple</a></li></ul></details></li></ul></aside><div class="es-sidebar-content"><div class="es-popover" popover data-es-overlay-positioned style="--es-overlay-x:8px;--es-overlay-y:8px"><h3 class="es-popover__title">Popover</h3><div class="es-popover__body">Aperçu de détails.</div></div><span class="es-tooltip"><button id="tip-button" class="es-button">Info</button><span class="es-tooltip__bubble">Aide accessible</span></span></div></div>
<div class="es-gallery"><div class="es-carousel"><div class="es-carousel__slides"><div class="es-carousel__slide"><div class="es-media es-media--4x3">Image</div></div></div><div class="es-carousel__controls"><button class="es-carousel__indicator" aria-current="true">1</button><button class="es-carousel__indicator">2</button></div></div><figure class="es-figure"><div class="es-media es-media--4x3">Photo</div><figcaption>Légende</figcaption></figure></div>
<div class="es-table-scroll"><table class="es-table es-table--compact es-table--hover"><caption>Tableau compact</caption><thead><tr><th><button class="es-table__sort">Nom <span class="es-table__sort-indicator"></span></button></th><th>État</th></tr></thead><tbody><tr><td>Document</td><td>Disponible</td></tr></tbody></table></div>
</main><dialog class="es-drawer"><header class="es-drawer__header"><h2>Panneau</h2><button id="close-drawer">Fermer</button></header><div class="es-drawer__body">Contenu</div><footer class="es-drawer__footer">Actions</footer></dialog>`;
const output=process.env.ENDERSTYLE_SASS_SHOTS;
const num=(v)=>parseFloat(v);
const near=(actual,expected,description)=>assert.ok(Math.abs(num(actual)-expected)<.15,`${description}: ${actual} != ${expected}`);
test('custom navigation and overlay geometry takes effect at mobile and ultrawide sizes',async()=>{
 const f=await fixture();try{
 const page=await f.browser.newPage({reducedMotion:'reduce'});
 if(output)await mkdir(output,{recursive:true});
 for(const theme of ['light','dark','ender'])for(const [mode,css] of [['default',cssDefault],['custom',cssCustom]]){
  const custom=mode==='custom';
  for(const width of [320,390,1280,2560]){
   await page.setViewportSize({width,height:800});
   await page.setContent(`<!doctype html><html data-es-theme="${theme}"><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`);
   const cs=(selector,property)=>page.locator(selector).first().evaluate((el,p)=>getComputedStyle(el)[p],property);
   const fit=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
   assert.ok(fit,`${theme}/${mode}/${width}: overflow ${JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>[e.className,e.getBoundingClientRect().right,e.getBoundingClientRect().width])))}`);
   near(await cs('.es-nav__links a','paddingTop'),custom?6.4:10.4,'nav padding');
   near(await cs('.es-nav','borderTopLeftRadius'),custom?14.4:9.6,'nav radius');
   near(await cs('.es-tabs__tab','paddingTop'),custom?7.2:10.4,'tab padding');
   near(await cs('.es-tabs__panel','borderTopLeftRadius'),custom?14.4:8.8,'tab panel radius');
   near(await cs('.es-pagination a','minWidth'),custom?32:40,'pagination');
   near(await cs('.es-pagination a','borderTopLeftRadius'),custom?11.2:6.4,'pagination radius');
   near(await page.locator('.es-sidebar-layout').evaluate(e=>parseFloat(getComputedStyle(e).getPropertyValue('--es-sidebar-width'))),custom?13:16,'sidebar variable');
   near(await cs('.es-sidebar__link','fontSize'),custom?12:12.8,'compact sidebar');
   await page.locator('.es-popover').evaluate(e=>e.showPopover());
   near(await cs('.es-popover','width'),Math.min(custom?256:320,width-16),'popover width');
   await page.locator('.es-popover').evaluate(e=>e.hidePopover());
   near(await cs('.es-carousel','paddingTop'),custom?10.4:16,'carousel padding');
   near(await cs('.es-carousel__indicator','minWidth'),custom?26.4:32,'carousel indicator');
   near(await cs('.es-table td','paddingTop'),custom?3.2:5.6,'table block padding');
   near(await cs('.es-table td','paddingLeft'),custom?6.4:8.8,'table inline padding');
   await page.locator('#tip-button').focus();
   near(await cs('.es-tooltip__bubble','fontSize'),custom?12.8:14,'tooltip font');
   assert.ok(await page.locator('.es-tooltip__bubble').isVisible());
   await page.locator('#tip-button').blur();
   if(output&&width===1280)await page.locator('#examples').screenshot({path:resolve(output,`${theme}-${mode}.png`)});
   await page.locator('.es-drawer').evaluate(d=>d.showModal());
   near(await cs('.es-drawer','width'),Math.min(width,custom?288:384),'drawer width');
   near(await cs('.es-drawer__body','paddingTop'),custom?11.2:16,'drawer padding');
   await page.setViewportSize({width,height:320});
   await page.locator('.es-drawer').evaluate(d=>{d.close();d.classList.add('es-drawer--top');d.showModal()});
   near(await cs('.es-drawer','height'),Math.min(custom?288:384,320*(custom?.65:.9)),'drawer height cap');
   await page.locator('.es-drawer').evaluate(d=>d.close());
  }
 }
 }finally{await f.close();}
});
