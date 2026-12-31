import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
const script=await readFile(new URL('../Src/Js/Documentation/EnderDocSearch.js',import.meta.url),'utf8');
async function open(page,lang,records){
 await page.setContent(`<html lang="${lang}"><body><nav id="doc-shell-navbar"><ul class="es-navbar__actions"></ul></nav><main><h1>Test</h1></main></body></html>`);
 await page.evaluate(records=>{globalThis.EnderDocSearchIndex=records;globalThis.EnderStyle={dialog:{init(button){button.addEventListener('click',()=>document.getElementById('es-doc-search-dialog').showModal());}}};},records);
 await page.addScriptTag({content:script});await page.locator('[data-es-doc-global-open]').click();
}
const record=title=>({title,page:'Test',href:'test.html',heading:true});
test('documentation search preserves Japanese voicing, width equivalence and IME keyboard focus',async()=>{
 const f=await fixture();try{
 const p=await f.browser.newPage();await open(p,'ja',['ガイド','カイド','Altキー'].map(record));
 const input=p.locator('#es-doc-global-input'),titles=p.locator('[data-es-doc-results] strong');
 await input.fill('ｶﾞ');assert.deepEqual(await titles.allTextContents(),['ガイド']);
 await input.fill('カ');assert.deepEqual(await titles.allTextContents(),['カイド']);
 await input.fill('Ａｌｔ');assert.deepEqual(await titles.allTextContents(),['Altキー']);
 assert.ok(await input.evaluate(e=>document.activeElement===e));
 await input.evaluate(e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',isComposing:true,bubbles:true,cancelable:true})));
 assert.ok(await input.evaluate(e=>document.activeElement===e));
 await input.evaluate(e=>e.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',isComposing:true,bubbles:true,cancelable:true})));
 assert.equal(await p.locator('#es-doc-search-dialog').evaluate(e=>e.open),true);
 await input.press('ArrowDown');assert.ok(await p.locator('[data-es-doc-results] a').first().evaluate(e=>document.activeElement===e));
 await p.keyboard.press('Escape');assert.equal(await p.locator('#es-doc-search-dialog').evaluate(e=>e.open),false);
 await p.close();
 }finally{await f.close();}
});
test('German sharp S and French accents match without changing technical anchors',async()=>{
 const f=await fixture();try{
 const p=await f.browser.newPage();await open(p,'de',[record('Straße')]);const input=p.locator('#es-doc-global-input');await input.fill('Strasse');assert.deepEqual(await p.locator('[data-es-doc-results] strong').allTextContents(),['Straße']);await p.close();
 const fr=await f.browser.newPage();await open(fr,'fr',[record('Défilement')]);await fr.locator('#es-doc-global-input').fill('defilement');assert.deepEqual(await fr.locator('[data-es-doc-results] strong').allTextContents(),['Défilement']);await fr.close();
 }finally{await f.close();}
});
