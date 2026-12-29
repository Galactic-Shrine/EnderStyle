import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('direct documentation links cover the local component pages and fit mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(f.url.replace('index.html','installation.html'));
  const side=p.locator('.es-doc-sidebar');const refs=await side.locator('a').evaluateAll(a=>a.map(e=>e.getAttribute('href')));assert.ok(refs.length>=20);assert.ok(!refs.includes('catalogue.html'));
  for(const href of refs){const r=await p.request.get(new URL(href,p.url()).href);assert.equal(r.status(),200,href);}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('presentation gallery contains five real snippets and source text is inert, selectable and copied',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:900}});
 try{await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{globalThis.__copy=text;}}}));
 await p.goto(f.url.replace('index.html','components.html'));assert.equal(await p.locator('[data-doc-preview]').count(),5);
 await p.locator('#buttons .doc-code summary').click();const code=p.locator('#source-buttons');assert.ok(await code.locator('.es-syntax-tag').count()>0);assert.equal(await code.locator('button').count(),0);
 await p.locator('#buttons [data-doc-copy]').click();await p.waitForFunction(()=>document.querySelector('#buttons [role=status]').textContent==='Code copié.');
 assert.equal(await p.evaluate(()=>globalThis.__copy),await code.textContent());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
