import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import {fixture} from './browser-fixture.mjs';import {readFile} from 'node:fs/promises';
const catalog=JSON.parse(await readFile(new URL('../Src/Icons/Brands/catalogue.json',import.meta.url),'utf8'));
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('brands catalogue loads original files, two Ender variants, and no fabricated pending logos',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url.replace('index.html','icons.html'));await p.getByRole('link',{name:'Catalogue des marques et technologies'}).click();assert.ok(p.url().endsWith('brands.html'));assert.equal(await p.locator('[data-brand-name]').count(),catalog.assets.length+1);assert.equal(await p.locator('[data-brand-name="Ender"] svg').count(),2);assert.equal(await p.locator('[data-brand-category]').count(),3);
 for(const img of await p.locator('.brand-preview img').all()){await img.scrollIntoViewIfNeeded();assert.ok(await img.evaluate(async e=>{await e.decode();return e.naturalWidth>0&&e.naturalHeight>0;}));}
 assert.equal(await p.locator('[data-brand-name="Apple"]').count(),0);assert.equal(await p.locator('[data-brand-name="NVIDIA"]').count(),0);await p.setViewportSize({width:320,height:780});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
