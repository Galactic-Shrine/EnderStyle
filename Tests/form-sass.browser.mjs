import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {compileString} from 'sass';
import {fixture} from './browser-fixture.mjs';
const defaults=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const custom=compileString('@use "EnderStyle" with ($config-accordion-gap: .7rem, $config-disclosure-radius: .8rem, $config-disclosure-summary-padding: .55rem .8rem, $config-dialog-width: 22rem, $config-dialog-padding: .8rem, $config-list-compact-padding: .3rem .5rem, $config-avatar-size: 3rem, $config-avatar-overlap: .55rem, $config-breadcrumb-gap: .8rem, $config-dropzone-padding: .75rem, $config-date-range-gap: .5rem, $config-switch-track-width: 3.2rem, $config-switch-track-height: 1.8rem, $config-switch-thumb-size: 1.25rem, $config-switch-thumb-inset: .2rem, $config-range-height: 2rem, $config-file-input-radius: .75rem, $config-group-button-radius: .7rem, $config-segmented-label-height: 2.8rem, $config-input-group-addon-padding: .4rem .5rem, $config-floating-label-height: 3.75rem, $config-floating-label-rest-inset: 1.2rem, $config-password-toggle-size: 3rem, $config-password-meter-height: 1rem, $config-chip-small-height: 1.8rem, $config-chip-close-size: 1.7rem, $config-stepper-marker-size: 2rem, $config-spoiler-padding: .55rem);',{loadPaths:[resolve('Src/Scss')]}).css;
const html=`<main id="examples" class="es-stack es-gap-3 es-p-2" style="max-width:62rem;margin:auto">
<div class="es-accordion"><details class="es-disclosure" open><summary>Détails</summary><div class="es-disclosure__body">Contenu</div></details><details class="es-disclosure"><summary>Autre</summary><div class="es-disclosure__body">Contenu</div></details></div>
<ul class="es-list es-list--compact"><li class="es-list__item"><button class="es-list__action">Contact</button></li><li class="es-list__item">Autre contact</li></ul>
<div class="es-avatar-group es-avatar-group--overlap"><span class="es-avatar">AB</span><span class="es-avatar es-avatar--rounded">CD</span></div>
<nav class="es-breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="#">Accueil</a></li><li aria-current="page">Section</li></ol></nav>
<form class="es-stack">
<label class="es-switch"><input type="checkbox" checked> Actif</label>
<label>Volume<input class="es-range" type="range"></label>
<label>Fichier<input class="es-file" type="file"></label>
<div class="es-dropzone"><label>Déposer<input class="es-file" type="file"></label></div>
<div class="es-date-range"><label>Début<input class="es-input" type="date"></label><label>Fin<input class="es-input" type="date"></label></div>
<div class="es-button-group es-button-group--joined"><button class="es-button" type="button">A</button><button class="es-button" type="button">B</button></div>
<div class="es-segmented"><label class="es-segmented__option"><input type="radio" name="segment" checked><span class="es-segmented__label">A</span></label><label class="es-segmented__option"><input type="radio" name="segment"><span class="es-segmented__label">B</span></label></div>
<div class="es-input-group"><span class="es-input-group__addon">@</span><input class="es-input" aria-label="Nom"></div>
<div class="es-floating-label"><input id="floating" class="es-input" placeholder=" "><label class="es-label" for="floating">Nom</label></div>
<div class="es-password"><input class="es-input" aria-label="Mot de passe" type="password"><button type="button" class="es-password__toggle">Afficher</button></div>
<div class="es-password__strength"><meter class="es-password__meter" min="0" max="4" value="2">2</meter></div>
<div class="es-chip-group"><span class="es-chip es-chip--sm">HTML</span><span class="es-chip">CSS <button type="button" class="es-chip__close" aria-label="Retirer">×</button></span></div>
<div class="es-stepper"><ol class="es-stepper__steps"><li aria-current="step">Étape 1</li><li>Étape 2</li></ol></div>
<details class="es-spoiler es-spoiler--click"><summary>Révéler</summary><div class="es-spoiler__content">Texte</div></details>
</form>
</main><dialog class="es-dialog"><header class="es-dialog__header"><h2 class="es-dialog__title">Dialogue</h2></header><div class="es-dialog__body">Contenu</div></dialog>`;
const output=process.env.ENDERSTYLE_FORM_SASS_SHOTS;
const near=(v,expected,description)=>assert.ok(Math.abs(parseFloat(v)-expected)<.15,`${description}: ${v} != ${expected}`);
test('form and disclosure Sass options apply to real styles in three themes and four viewports',async()=>{
 const f=await fixture();try{const p=await f.browser.newPage({reducedMotion:'reduce'});if(output)await mkdir(output,{recursive:true});
 for(const theme of ['light','dark','ender'])for(const [mode,css] of [['default',defaults],['custom',custom]])for(const width of [320,390,1280,2560]){
 const c=mode==='custom';await p.setViewportSize({width,height:800});
 await p.setContent(`<!doctype html><html data-es-theme="${theme}"><meta charset="utf-8"><style>${css}</style><body>${html}</body></html>`);
 const cs=(selector,property,pseudo=null)=>p.locator(selector).first().evaluate((el,{property,pseudo})=>getComputedStyle(el,pseudo)[property],{property,pseudo});
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${theme}/${mode}/${width}: overflow`);
 near(await cs('.es-accordion','gap'),c?11.2:7.2,'accordion gap');
 near(await cs('.es-disclosure','borderTopLeftRadius'),c?12.8:8.8,'disclosure radius');
 near(await cs('.es-disclosure summary','paddingTop'),c?8.8:14.4,'summary padding');
 near(await cs('.es-list__action','paddingLeft'),c?8:10.4,'compact list');
 near(await cs('.es-avatar','width'),c?48:40,'avatar size');
 near(await cs('.es-avatar','marginLeft'),c?-8.8:-5.6,'avatar overlap');
 near(await cs('.es-breadcrumb li','gap'),c?12.8:9.6,'breadcrumb gap');
 near(await cs('.es-switch input','width'),c?51.2:44.8,'switch track');
 near(await cs('.es-switch input','height'),c?28.8:24.8,'switch height');
 near(await cs('.es-switch input','width','::before'),c?20:16.8,'switch thumb');
 near(await cs('.es-switch input','right','::before'),c?3.2:2.88,'checked thumb inset');
 near(await cs('.es-range','minHeight'),c?32:36,'range height');
 near(await cs('.es-file','borderTopLeftRadius'),c?12:7.2,'file radius');
 near(await cs('.es-dropzone','paddingTop'),c?12:20,'dropzone');
 near(await cs('.es-date-range','gap'),c?8:12,'date gap');
 near(await cs('.es-button-group .es-button','borderTopLeftRadius'),c?11.2:7.2,'button join');
 near(await cs('.es-segmented__label','minHeight'),c?44.8:40,'segmented label');
 near(await cs('.es-input-group__addon','paddingTop'),c?6.4:8.8,'input addon');
 near(await cs('.es-floating-label .es-input','minHeight'),c?60:56,'floating field height');
 near(await cs('.es-floating-label .es-label','top'),c?19.2:16.8,'floating rest inset');
 near(await cs('.es-password__toggle','minWidth'),c?48:44,'password toggle');
 near(await cs('.es-password__meter','height'),c?16:12.8,'meter');
 near(await cs('.es-chip--sm','minHeight'),c?28.8:24,'small chip');
 near(await cs('.es-chip__close','width'),c?27.2:24,'close target');
 near(await cs('.es-stepper__steps li','width','::before'),c?32:28,'stepper marker');
 near(await cs('.es-spoiler','paddingTop'),c?8.8:12,'spoiler padding');
 await p.locator('.es-dialog').evaluate(d=>d.showModal());const usable=await p.evaluate(()=>document.documentElement.clientWidth),expectedWidth=Math.min(usable-32,c?352:576),actualWidth=parseFloat(await cs('.es-dialog','width'));assert.ok(actualWidth<=expectedWidth+.15&&actualWidth>=expectedWidth-7,'dialog width respects native viewport clamp');near(await cs('.es-dialog__body','paddingTop'),c?12.8:20,'dialog padding');await p.locator('.es-dialog').evaluate(d=>d.close());
 if(output&&width===1280)await p.locator('#examples').screenshot({path:resolve(output,theme+'-'+mode+'.png')});
 }
 }finally{await f.close();}
});
