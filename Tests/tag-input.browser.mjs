import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f,source,css,layout;
before(async()=>{f=await fixture();source=await readFile(new URL('../Src/Js/TagInput.js',import.meta.url),'utf8');css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'))['tag-input.html'].cards;});
after(async()=>{if(f)await f.close();});
async function tab(index=0,options={},script=true,body){const p=await f.browser.newPage(options);await p.setContent(`<!doctype html><html lang="fr" data-es-theme="ender"><style>${css}</style><body>${body??layout[index].html}${script?'<script>'+source+'</script>':''}</body></html>`);return p;}
const raw=p=>p.locator('[data-es-tag-values]');const entry=p=>p.locator('[data-es-tag-entry]');const status=p=>p.locator('[data-es-tag-status]');const chips=p=>p.locator('[data-es-tag-list] .es-chip__label');const add=p=>p.locator('[data-es-tag-add]');
async function enter(p,value){await entry(p).fill(value);await entry(p).press('Enter');}
test('native multi-line field and form values remain usable without scripting',async()=>{
 const p=await tab(1,{javaScriptEnabled:false,viewport:{width:320,height:900}},false);try{
  assert.ok(await p.locator('[data-es-tag-enhanced]').isHidden());assert.ok(await raw(p).isVisible());assert.equal(await raw(p).inputValue(),'API\nSCSS');await raw(p).fill('alpha beta\ncomma, allowed');assert.deepEqual(await p.locator('form').evaluate(f=>Array.from(new FormData(f))),[['tags','alpha beta\ncomma, allowed']]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('adds free punctuation, Unicode and literal HTML as text without duplicate keys',async()=>{
 const p=await tab();try{
  assert.deepEqual(await chips(p).allTextContents(),['HTML','CSS','JavaScript']);assert.ok(await p.locator('[data-es-tag-source]').evaluate(e=>!e.open));assert.ok(await raw(p).isHidden());assert.ok(await add(p).isDisabled());
  await enter(p,'  café, thé  ');assert.equal(await raw(p).inputValue(),'HTML\nCSS\nJavaScript\ncafé, thé');assert.equal(await entry(p).inputValue(),'');assert.equal(await entry(p).evaluate(e=>e===document.activeElement),true);
  await enter(p,'CAFE\u0301, THÉ');assert.equal(await chips(p).count(),4);assert.match(await status(p).textContent(),/existe déjà/);assert.ok(await entry(p).evaluate(e=>e.validity.customError));
  await entry(p).fill('<img src=x>');await add(p).click();assert.equal(await chips(p).last().textContent(),'<img src=x>');assert.equal(await p.locator('[data-es-tag-list] img').count(),0);assert.equal(await entry(p).evaluate(e=>e===document.activeElement),true);
  await enter(p,'css');assert.equal(await chips(p).count(),5);assert.match(await status(p).textContent(),/existe déjà/);
 }finally{await p.close();}
});
test('count, length, native form validity and pending drafts are enforced',async()=>{
 const p=await tab(1);try{
  await enter(p,'PHP');await enter(p,'JS');await enter(p,'Ruby');assert.equal(await chips(p).count(),4);assert.match(await status(p).textContent(),/4 étiquettes/);assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),false);await entry(p).fill('');assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),true);
  await p.getByRole('button',{name:'Supprimer JS'}).click();await enter(p,'x'.repeat(21));assert.match(await status(p).textContent(),/20 caractères/);assert.equal(await chips(p).count(),3);
  await entry(p).fill('Dart');assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),false);await entry(p).press('Enter');assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),true);assert.deepEqual(await p.locator('form').evaluate(f=>Array.from(new FormData(f))),[['tags','API\nSCSS\nPHP\nDart']]);
  await raw(p).evaluate(e=>{e.maxLength=10;});await p.waitForFunction(()=>document.querySelector('[data-es-tag-values]').validity.customError);assert.match(await status(p).textContent(),/trop longue/);await raw(p).evaluate(e=>e.removeAttribute('maxlength'));await p.waitForFunction(()=>!document.querySelector('[data-es-tag-values]').validity.customError);assert.equal(await status(p).textContent(),'');
 }finally{await p.close();}
});
test('bulk editing exposes duplicate and minimum errors, native reset and cancellation',async()=>{
 const p=await tab(1);try{
  await p.locator('[data-es-tag-source] summary').click();await raw(p).fill('API\napi\nSQL');assert.deepEqual(await chips(p).allTextContents(),['API','api','SQL']);assert.ok(await raw(p).evaluate(e=>e.validity.customError));await p.getByRole('button',{name:'Supprimer api',exact:true}).click();assert.equal(await raw(p).inputValue(),'API\nSQL');assert.ok(await raw(p).evaluate(e=>e.validity.valid));
  await raw(p).fill('  \n  ');assert.ok(await raw(p).evaluate(e=>e.validity.customError));await p.locator('[data-es-tag-source] summary').click();assert.equal(await p.locator('form').evaluate(f=>f.checkValidity()),false);assert.ok(await p.locator('[data-es-tag-source]').evaluate(e=>e.open));assert.match(await status(p).textContent(),/Au moins 1/);
  await p.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('[data-es-tag-list]').childElementCount===2);assert.equal(await raw(p).inputValue(),'API\nSCSS');assert.equal(await entry(p).inputValue(),'');assert.ok(await raw(p).evaluate(e=>e.validity.valid));
  await enter(p,'JSON');await p.locator('form').evaluate(f=>f.addEventListener('reset',e=>e.preventDefault(),{once:true}));await p.getByRole('button',{name:'Réinitialiser'}).click();assert.equal(await raw(p).inputValue(),'API\nSCSS\nJSON');
 }finally{await p.close();}
});
test('keyboard moves through tags in RTL, preserves focus, and wraps at 320 pixels',async()=>{
 const p=await tab(2,{viewport:{width:320,height:780}});try{
  await entry(p).focus();await entry(p).press('Backspace');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Supprimer HTML5');await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Supprimer UTF-8');await p.keyboard.press('Delete');assert.equal(await raw(p).inputValue(),'CSS Grid\nHTML5');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Supprimer HTML5');await p.keyboard.press('Escape');assert.ok(await entry(p).evaluate(e=>e===document.activeElement));await enter(p,'A'.repeat(150));
  for(const theme of ['light','dark','ender','auto']){await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await p.locator('[data-es-tag-list]').evaluate(e=>e.scrollWidth<=e.clientWidth+1));}
  await p.emulateMedia({forcedColors:'active'});assert.ok(await p.locator('[data-es-tag-list]').evaluate(e=>getComputedStyle(e).borderTopWidth==='1px'));
 }finally{await p.close();}
});
test('read-only, fieldsets and external form association follow the native field',async()=>{
 const p=await tab(3);try{
  assert.ok(await entry(p).isDisabled());assert.equal(await p.locator('[data-es-tag-remove]:enabled').count(),0);await p.locator('[data-es-tag-remove]').first().evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(await raw(p).inputValue(),'HTML\nSCSS');await raw(p).evaluate(e=>e.readOnly=false);await p.waitForFunction(()=>!document.querySelector('[data-es-tag-entry]').disabled);await enter(p,'JS');assert.equal(await chips(p).count(),3);
 }finally{await p.close();}
 const other=await tab(0,{},true,'<form id="external"></form><fieldset disabled>'+layout[0].html.replace('name="tags"','name="tags" form="external"')+'</fieldset>');try{
  assert.ok(await entry(other).isDisabled());assert.equal(await other.locator('[data-es-tag-remove]:enabled').count(),0);await other.locator('fieldset').evaluate(e=>e.disabled=false);await other.waitForFunction(()=>!document.querySelector('[data-es-tag-entry]').disabled);assert.equal(await entry(other).evaluate(e=>e.form.id),'external');await entry(other).fill('pending');assert.equal(await other.locator('#external').evaluate(f=>f.checkValidity()),false);await entry(other).press('Enter');assert.equal(await other.locator('#external').evaluate(f=>f.checkValidity()),true);assert.equal(await other.locator('#external').evaluate(f=>new FormData(f).get('tags')),'HTML\nCSS\nJavaScript\npending');
 }finally{await other.close();}
});
test('author custom validity and source data survive disposal and old event operations stop',async()=>{
 const p=await tab(1);try{
  await p.evaluate(()=>{const root=document.querySelector('[data-es-tag-input]'),source=root.querySelector('textarea');window.dispose=EnderStyle.taginput.init(root);if(dispose!==EnderStyle.taginput.init(root))throw Error('not idempotent');source.setCustomValidity('app error');dispose.refresh();});assert.equal(await raw(p).evaluate(e=>e.validationMessage),'app error');await p.evaluate(()=>dispose());assert.ok(await p.locator('[data-es-tag-enhanced]').isHidden());assert.ok(await p.locator('[data-es-tag-source]').evaluate(e=>e.open));assert.equal(await raw(p).evaluate(e=>e.validationMessage),'app error');
  await p.evaluate(()=>{const root=document.querySelector('[data-es-tag-input]'),source=root.querySelector('textarea');source.setCustomValidity('');window.newDispose=EnderStyle.taginput.init(root);dispose();window.changes=0;source.addEventListener('change',()=>changes++);source.addEventListener('input',()=>{newDispose();window.replacement=EnderStyle.taginput.init(root);},{once:true});});await enter(p,'NFC');assert.equal(await raw(p).inputValue(),'API\nSCSS\nNFC');assert.equal(await chips(p).count(),3);assert.equal(await p.evaluate(()=>changes),0);await enter(p,'REST');assert.equal(await p.evaluate(()=>changes),1);
 }finally{await p.close();}
});

test('live status remains available to assistive technology and drafts block real form submission',async()=>{
 const p=await tab(1);try{
  assert.equal(await status(p).getAttribute('aria-live'),'polite');assert.ok(await status(p).evaluate(e=>getComputedStyle(e).display!=='none'&&getComputedStyle(e).position==='absolute'));assert.equal(await p.locator('[data-es-tag-list]').getAttribute('role'),'list');
  await p.locator('form').evaluate(f=>f.addEventListener('submit',e=>{e.preventDefault();window.submitted=(window.submitted??0)+1;}));await entry(p).fill('pending');await p.locator('form').evaluate(f=>f.requestSubmit());assert.equal(await p.evaluate(()=>window.submitted??0),0);await entry(p).press('Enter');await p.locator('form').evaluate(f=>f.requestSubmit());assert.equal(await p.evaluate(()=>window.submitted),1);assert.equal(await status(p).evaluate(e=>getComputedStyle(e).position),'static');
  await p.locator('[data-es-tag-source] summary').click();await raw(p).fill('API\napi');assert.ok(await raw(p).evaluate(e=>e.validity.customError));await p.evaluate(()=>{const root=document.querySelector('[data-es-tag-input]');root.querySelector('textarea').setCustomValidity('application validation');EnderStyle.taginput.init(root).refresh();});assert.equal(await raw(p).evaluate(e=>e.validationMessage),'application validation');await p.evaluate(()=>EnderStyle.taginput.init(document.querySelector('[data-es-tag-input]'))());assert.equal(await raw(p).evaluate(e=>e.validationMessage),'application validation');
 }finally{await p.close();}
});
