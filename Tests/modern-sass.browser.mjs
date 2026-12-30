import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {compileString} from 'sass';
import {fixture} from './browser-fixture.mjs';
const cssDefault=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const cssCustom=compileString('@use "EnderStyle" with ($config-otp-cell: clamp(1.6rem,7vw,2.2rem), $config-otp-height: 3.2rem, $config-otp-font-size: 1.05rem, $config-temporal-compact-width: 10rem, $config-duration-compact-width: 5rem, $config-duration-compact-gap: .35rem, $config-duration-result-gap: .5rem, $config-quantity-compact-width: 5rem, $config-quantity-compact-button-width: 2.25rem, $config-transfer-compact-height: 7rem, $config-transfer-actions-gap: .5rem, $config-tree-compact-indent: 1rem, $config-tree-compact-line-offset: .65rem, $config-tree-compact-padding: .35rem .5rem, $config-tree-chevron-size: .5rem, $config-lightbox-compact-thumb: 8rem, $config-lightbox-compact-gap: .5rem, $config-lightbox-tile-radius: .7rem, $config-lightbox-dialog-radius: .9rem, $config-lightbox-image-height: 55vh, $config-key-compact-font-size: .85em, $config-key-radius: .4em, $config-key-sequence-gap: .5rem, $config-rating-small-size: 1.4rem, $config-rating-small-gap: .2rem, $config-timeline-line-size: 3px, $config-timeline-compact-marker: 1rem, $config-timeline-compact-gap: .65rem, $config-timeline-horizontal-width: 11rem);',{loadPaths:[resolve('Src/Scss')]}).css;
const image='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#7967a4"/><path fill="#a18dc4" d="M0 90V65L48 25 86 65 124 35 160 72V90Z"/></svg>').toString('base64');
const html=`<main id="examples" class="es-stack es-gap-3 es-p-2" style="max-width:62rem;margin:auto">
<label>Code<input class="es-input es-otp-input es-otp-input--segmented" maxlength="6" inputmode="numeric" value="012345"></label>
<label>Date<input class="es-input es-temporal es-temporal--compact" type="date"></label>
<fieldset class="es-duration es-duration--compact"><legend>Durée</legend><div class="es-duration__fields"><label class="es-field">H<input class="es-input" type="number" value="2"></label><label class="es-field">M<input class="es-input" type="number" value="30"></label></div><div class="es-duration__result">Total <output>150 min</output></div></fieldset>
<div class="es-quantity es-quantity--compact" data-es-quantity-ready><button class="es-button">−</button><input class="es-input" type="number" value="2" aria-label="Quantité"><button class="es-button">+</button></div>
<div class="es-transfer es-transfer--compact"><div class="es-transfer__panel"><label class="es-field">Disponibles<select class="es-select es-transfer__list" multiple><option>A</option><option>B</option></select></label><div class="es-transfer__actions"><button class="es-button">→</button><button class="es-button">←</button></div><label class="es-field">Choisis<select class="es-select es-transfer__list" multiple><option>C</option></select></label></div><span class="es-transfer__status">1 / 3</span></div>
<ul class="es-tree es-tree--compact es-tree--lines es-tree--boxed"><li><details open><summary>Dossier</summary><ul><li><a class="es-tree__row" href="#">Fichier</a></li></ul></details></li></ul>
<div class="es-lightbox es-lightbox--compact"><div class="es-lightbox__grid"><figure class="es-lightbox__tile"><a href="#"><img alt="Paysage" src="${image}"></a><figcaption>Image</figcaption></figure><figure class="es-lightbox__tile"><a href="#"><img alt="Paysage" src="${image}"></a><figcaption>Image</figcaption></figure></div></div>
<div class="es-keys es-keys--sequence"><kbd class="es-key es-key--compact">Alt</kbd><kbd class="es-key es-key--compact">S</kbd></div>
<div class="es-rating es-rating--sm"><label class="es-rating__option"><input type="radio" name="rating" checked><svg class="es-rating__symbol" viewBox="0 0 24 24"><path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg></label><label class="es-rating__option"><input type="radio" name="rating"><svg class="es-rating__symbol" viewBox="0 0 24 24"><path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg></label></div>
<ol class="es-timeline es-timeline--compact es-timeline--horizontal"><li class="es-timeline__item"><span class="es-timeline__marker">1</span><div class="es-timeline__content"><time class="es-timeline__date">2026</time><h3 class="es-timeline__title">Début</h3></div></li><li class="es-timeline__item"><span class="es-timeline__marker">2</span><div class="es-timeline__content"><time class="es-timeline__date">2027</time><h3 class="es-timeline__title">Suite</h3></div></li></ol>
</main><dialog class="es-lightbox__dialog"><header class="es-lightbox__header"><h3>Image</h3></header><img class="es-lightbox__image" alt="Paysage" src="${image}"></dialog>`;
const output=process.env.ENDERSTYLE_MODERN_SASS_SHOTS;
const near=(v,expected,label)=>assert.ok(Math.abs(parseFloat(v)-expected)<.17,`${label}: ${v} != ${expected}`);
test('modern native controls honor Sass geometry across all three themes and four viewports',async()=>{
 const f=await fixture();try{const p=await f.browser.newPage({reducedMotion:'reduce'});if(output)await mkdir(output,{recursive:true});
 for(const theme of ['light','dark','ender'])for(const [mode,css] of [['default',cssDefault],['custom',cssCustom]])for(const width of [320,390,1280,2560]){
 const c=mode==='custom';await p.setViewportSize({width,height:800});
 await p.setContent(`<!doctype html><html data-es-theme="${theme}"><meta charset="utf-8"><style>${css}</style><body>${html}</body></html>`);
 const cs=(selector,property,pseudo=null)=>p.locator(selector).first().evaluate((el,{property,pseudo})=>getComputedStyle(el,pseudo)[property],{property,pseudo});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${theme}/${mode}/${width}: overflow`);
 near(await cs('.es-otp-input','fontSize'),c?16.8:18.4,'OTP font');near(await cs('.es-otp-input','minHeight'),c?51.2:48,'OTP height');
 const cell=c?Math.min(35.2,Math.max(25.6,width*.07)):Math.min(38.4,Math.max(27.2,width*.08));
 near(await cs('.es-otp-input','width'),cell*6+2,'OTP cell scaling');
 near(await cs('.es-temporal','width'),c?160:144,'date width');near(await cs('.es-duration__fields .es-field','width'),c?80:64,'duration width');
 near(await cs('.es-duration__fields','gap'),c?5.6:4,'duration gap');near(await cs('.es-duration__result','gap'),c?8:5.6,'duration result gap');
 near(await cs('.es-quantity .es-input','width'),c?80:64,'quantity width');near(await cs('.es-quantity .es-button','minWidth'),c?36:32,'quantity button width');
 near(await cs('.es-transfer__list','minHeight'),c?112:104,'transfer list height');near(await cs('.es-transfer__actions','gap'),c?8:5.6,'transfer actions gap');
 near(await cs('.es-tree ul','marginLeft'),c?10.4:8.8,'tree line offset');near(await cs('.es-tree summary','paddingTop'),c?5.6:4,'tree density');
 near(await cs('.es-tree summary','width','::before'),c?8:7.2,'tree chevron');
 assert.ok(await p.locator('.es-lightbox__tile img').first().evaluate(async e=>{await e.decode();return e.naturalWidth>0;}),'gallery image decodes');near(await cs('.es-lightbox__grid','gap'),c?8:5.6,'lightbox gap');near(await cs('.es-lightbox__tile a','borderTopLeftRadius'),c?11.2:8,'thumbnail radius');
 near(await cs('.es-key','fontSize'),c?13.6:12,'key font');near(await cs('.es-keys','gap'),c?8:6.4,'sequence gap');
 near(await cs('.es-rating__symbol','width'),c?22.4:18.4,'rating symbol');near(await cs('.es-rating','gap'),c?3.2:1.6,'rating gap');
 near(await cs('.es-timeline__marker','width'),c?16:13.6,'timeline marker');if(width>=768){near(await cs('.es-timeline__item','height','::before'),c?3:2,'horizontal timeline rail thickness');assert.ok(parseFloat(await cs('.es-timeline__item','width','::before'))>=parseFloat(await cs('.es-timeline__item','width')));}else near(await cs('.es-timeline__item','inlineSize','::before'),c?3:2,'vertical timeline line');
 if(width>=768)near(await cs('.es-timeline','gridAutoColumns').then(x=>x.match(/minmax\(([^,]+)/)?.[1]),c?176:144,'horizontal minimum');
 await p.locator('.es-lightbox__dialog').evaluate(d=>d.showModal());near(await cs('.es-lightbox__dialog','borderTopLeftRadius'),c?14.4:11.2,'lightbox dialog radius');near(await cs('.es-lightbox__image','maxHeight'),c?440:520,'image viewport height');await p.locator('.es-lightbox__dialog').evaluate(d=>d.close());
 if(output&&width===1280)await p.locator('#examples').screenshot({path:resolve(output,theme+'-'+mode+'.png')});
 }
 // Touch target guards stay independent of customization.
 const touch=await f.browser.newPage({viewport:{width:390,height:800},hasTouch:true,isMobile:true});
 await touch.setContent(`<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${cssCustom}</style><body>${html}</body></html>`);
 for(const selector of ['.es-quantity .es-button','.es-rating__option','.es-tree summary'])assert.ok(await touch.locator(selector).first().evaluate(e=>e.getBoundingClientRect().height>=44),selector+' touch height');
 }finally{await f.close();}
});
