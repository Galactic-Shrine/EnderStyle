import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

test('advanced controls and interactions display original HTML and real reusable examples',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{for(const [page,count] of [['controls',7],['interactions',4]]){
  await p.goto(f.url.replace('index.html',page+'.html'));assert.equal(await p.locator('[data-doc-preview]').count(),count);
  const pairs=await p.evaluate(()=>[...document.querySelectorAll('[data-doc-preview]')].map(e=>{const code=document.getElementById('source-'+e.dataset.docPreview),template=document.createElement('template');template.innerHTML=code.textContent;return {slug:e.dataset.docPreview,exact:template.innerHTML===e.innerHTML,ids:[...e.querySelectorAll('[id]')].map(x=>x.id)};}));
  assert.deepEqual(pairs.filter(x=>!x.exact),[]);const ids=pairs.flatMap(x=>x.ids);assert.equal(ids.length,new Set(ids).size);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }}finally{await p.close();}
});
test('gallery code is colored, exactly copiable, and remains non-executable',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:900}});
 try{await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{globalThis.__copy=text;}}}));
  for(const [page,slug] of [['controls','toolbar'],['interactions','tabs']]){
   await p.goto(f.url.replace('index.html',page+'.html'));await p.locator('#'+slug+' .doc-code summary').click();const code=p.locator('#source-'+slug);assert.ok(await code.locator('.es-syntax-tag').count()>0);assert.equal(await code.locator('svg,button,script').count(),0);
   await p.locator('#'+slug+' [data-doc-copy]').click();await p.waitForFunction(()=>globalThis.__copy!==undefined);assert.equal(await p.evaluate(()=>globalThis.__copy),await code.textContent());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
 }finally{await p.close();}
});
