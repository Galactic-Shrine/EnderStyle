import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {compileString} from 'sass';
import {fixture} from './browser-fixture.mjs';
const defaults=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const custom=compileString('@use "EnderStyle" with ($config-command-head-padding: .45rem .65rem, $config-command-body-padding: .4rem, $config-command-compact-padding: .2rem .4rem, $config-command-group-title-size: .9rem, $config-context-area-padding: .45rem .6rem, $config-context-panel-radius: .7rem, $config-context-compact-padding: .3rem .6rem, $config-empty-radius: .8rem, $config-empty-compact-icon-size: 2.4rem, $config-empty-compact-padding: .5rem, $config-stat-compact-padding: .3rem .5rem, $config-stat-compact-value-size: 1.4rem, $config-stat-radius: .9rem, $config-reorder-compact-padding: .35rem .5rem, $config-reorder-actions-gap: .4rem, $config-filter-controls-gap: .65rem, $config-filter-empty-padding: .4rem, $config-bulk-toolbar-padding: .3rem .5rem, $config-bulk-table-check-size: 1.4rem, $config-validation-summary-radius: .7rem, $config-validation-title-size: 1.1rem, $config-inline-edit-compact-padding: .35rem .65rem, $config-copy-toolbar-gap: .3rem .5rem, $config-file-field-compact-width: 17rem, $config-file-field-compact-padding: .4rem .6rem, $config-repeat-compact-gap: .45rem, $config-repeat-compact-padding: .6rem);',{loadPaths:[resolve('Src/Scss')]}).css;
const html=`<main id="examples" class="es-stack es-gap-3 es-p-2" style="max-width:62rem;margin:auto">
<div class="es-context es-context--compact"><div class="es-context__area">Zone contextuelle</div><div class="es-context__panel"><p class="es-context__heading">Actions</p><button>Ouvrir</button><button>Fermer</button></div></div>
<div class="es-empty-state es-empty-state--compact"><span class="es-empty-state__icon">◇</span><h3 class="es-empty-state__title">Aucun élément</h3><p class="es-empty-state__description">Contenu indisponible.</p><div class="es-empty-state__actions"><button class="es-button">Ajouter</button></div></div>
<dl class="es-stat es-stat--compact"><div><dt>Documents</dt><dd><span class="es-stat__value">42</span><span class="es-stat__detail">Aujourd'hui</span></dd></div></dl>
<div class="es-reorder es-reorder--compact"><ol class="es-reorder__list"><li class="es-reorder__item"><span class="es-reorder__position">1</span><span class="es-reorder__label">Document</span><div class="es-reorder__actions"><button class="es-button">↑</button><button class="es-button">↓</button></div></li></ol></div>
<div class="es-filter"><div class="es-filter__controls"><label>Filtre<input class="es-input" type="search"></label><button class="es-button">Effacer</button></div><div class="es-filter__empty">Aucun résultat</div></div>
<div class="es-bulk"><div class="es-bulk__toolbar"><label class="es-check"><input type="checkbox"> Tout</label><span class="es-bulk__count">0</span><button class="es-button">Action</button></div><div class="es-table-scroll"><table class="es-table"><thead><tr><th>Sélection</th><th>Nom</th></tr></thead><tbody><tr><td class="es-bulk__table-check"><input type="checkbox" aria-label="Choisir"></td><td>Document</td></tr></tbody></table></div></div>
<div class="es-validation"><div class="es-validation-summary" tabindex="-1"><h3 class="es-validation-summary__title">Validation</h3><ul><li><button class="es-validation-summary__link">Champ requis</button></li></ul></div></div>
<div class="es-inline-edit es-inline-edit--compact"><div class="es-inline-edit__view"><span class="es-inline-edit__value">Étiquette</span><button class="es-button">Modifier</button></div></div>
<div class="es-copy"><pre class="es-copy__source">exemple</pre><div class="es-copy__toolbar"><button class="es-button">Copier</button><span class="es-copy__status">Prêt</span></div></div>
<div class="es-file-field es-file-field--compact"><input class="es-file es-file-field__input" type="file" aria-label="Fichier"><ul class="es-file-field__list"><li class="es-file-field__item"><span class="es-file-field__name">exemple.txt</span><span class="es-file-field__size">1 Ko</span><button class="es-button">×</button></li></ul></div>
<div class="es-repeat es-repeat--compact"><div class="es-repeat__list"><div class="es-repeat__row"><label class="es-field">Nom<input class="es-input"></label><button class="es-button">Supprimer</button></div></div><div class="es-repeat__actions"><button class="es-button">Ajouter</button></div></div>
</main><div class="es-command es-command--compact"><dialog class="es-dialog es-command__dialog"><header class="es-command__head"><h3>Commandes</h3><button>×</button></header><main class="es-command__body"><div class="es-command__search"><label>Recherche<input class="es-input"></label></div><div class="es-command__group"><p class="es-command__group-title">Actions</p><ul class="es-command__list"><li><button>Créer</button></li><li><button>Fermer</button></li></ul></div></main></dialog></div>`;
const output=process.env.ENDERSTYLE_DYNAMIC_SASS_SHOTS;
const near=(v,expected,label)=>assert.ok(Math.abs(parseFloat(v)-expected)<.15,`${label}: ${v} != ${expected}`);
test('dynamic application Sass options are effective at all viewport sizes without affecting default geometry',async()=>{
 const f=await fixture();try{const p=await f.browser.newPage({reducedMotion:'reduce'});if(output)await mkdir(output,{recursive:true});
 for(const theme of ['light','dark','ender'])for(const [mode,css] of [['default',defaults],['custom',custom]])for(const width of [320,390,1280,2560]){
 const c=mode==='custom';await p.setViewportSize({width,height:800});
 await p.setContent(`<!doctype html><html data-es-theme="${theme}"><meta charset="utf-8"><style>${css}</style><body>${html}</body></html>`);
 const cs=(selector,property)=>p.locator(selector).first().evaluate((el,p)=>getComputedStyle(el)[p],property);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${theme}/${mode}/${width}: overflow`);
 near(await cs('.es-context__area','paddingTop'),c?7.2:9.6,'context area');
 near(await cs('.es-context__panel','borderTopLeftRadius'),c?11.2:7.2,'context panel');
 near(await cs('.es-context__panel button','paddingTop'),c?4.8:3.2,'compact context item');
 near(await cs('.es-empty-state','borderTopLeftRadius'),c?12.8:10.4,'empty state radius');
 near(await cs('.es-empty-state__icon','width'),c?38.4:32,'empty icon');
 near(await cs('.es-empty-state','paddingTop'),c?8:10.4,'empty padding');
 near(await cs('.es-stat','paddingTop'),c?4.8:7.2,'compact statistic');
 near(await cs('.es-stat__value','fontSize'),c?22.4:19.2,'stat value');
 near(await cs('.es-stat','borderTopLeftRadius'),c?14.4:9.6,'stat radius');
 near(await cs('.es-reorder__item','paddingTop'),c?5.6:4,'reorder density');
 near(await cs('.es-reorder__actions','gap'),c?6.4:4,'reorder actions');
 near(await cs('.es-filter__controls','gap'),c?10.4:7.2,'filter controls gap');
 near(await cs('.es-filter__empty','paddingTop'),c?6.4:9.6,'filter empty padding');
 near(await cs('.es-bulk__toolbar','paddingTop'),c?4.8:7.2,'bulk toolbar');
 near(await cs('.es-bulk__table-check input','width'),c?22.4:19.2,'bulk checkbox');
 near(await cs('.es-validation-summary','borderTopLeftRadius'),c?11.2:8,'validation radius');
 near(await cs('.es-validation-summary__title','fontSize'),c?17.6:16,'validation title');
 near(await cs('.es-inline-edit__view','paddingTop'),c?5.6:4,'inline editing');
 near(await cs('.es-copy__toolbar','rowGap'),c?4.8:7.2,'copy row gap');
 near(await cs('.es-copy__toolbar','columnGap'),c?8:11.2,'copy column gap');
 near(await cs('.es-file-field','maxWidth'),c?272:320,'file width');
 near(await cs('.es-file-field__item','paddingTop'),c?6.4:4,'file padding');
 near(await cs('.es-repeat__list','gap'),c?7.2:4.8,'repeater gap');
 near(await cs('.es-repeat__row','paddingTop'),c?9.6:6.4,'repeater padding');
 await p.locator('.es-command__dialog').evaluate(d=>d.showModal());
 near(await cs('.es-command__head','paddingTop'),c?7.2:10.4,'command head');
 near(await cs('.es-command__body','paddingTop'),c?6.4:9.6,'command body');
 near(await cs('.es-command__group-title','fontSize'),c?14.4:12.8,'command group title');
 near(await cs('.es-command__list button','paddingTop'),c?3.2:4.8,'command compact');
 await p.locator('.es-command__dialog').evaluate(d=>d.close());
 if(output&&width===1280)await p.locator('#examples').screenshot({path:resolve(output,theme+'-'+mode+'.png')});
 }
 }finally{await f.close();}
});
