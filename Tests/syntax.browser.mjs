import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,openDemoTheme,closeDemoTheme} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('syntax uses inert native spans and preserves text exactly through repeated rendering',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:900}});const dialogs=[];
 p.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss();});
 try{
  await p.goto(f.url.replace('index.html','syntax.html'));
  const hostile=p.locator('#hostile');assert.ok(await hostile.locator('.es-syntax-tag').count()>0);assert.equal(await hostile.locator('img,script').count(),0);
  const text=await hostile.textContent();assert.match(text,/<img src=x onerror="alert\(1\)">/);
  const after=await hostile.evaluate(e=>{EnderStyle.syntax.highlight(e,'html');return e.textContent;});assert.equal(after,text);
  assert.deepEqual(dialogs,[]);
  assert.ok(await p.locator('#php-code .es-syntax-variable').count()>0);assert.ok(await p.locator('#js-code .es-syntax-keyword').count()>0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('theme changes syntax palette while local theme retains its own palette',async()=>{
 const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','syntax.html'));const normal=p.locator('#html-code .es-syntax-tag').first(),local=p.locator('#syntax-local .es-syntax-tag').first();
 const a=await normal.evaluate(e=>getComputedStyle(e).color),b=await local.evaluate(e=>getComputedStyle(e).color);assert.equal(a,b);
 await openDemoTheme(p);await p.getByRole('button',{name:'Clair',exact:true}).click();await closeDemoTheme(p);
 assert.notEqual(await normal.evaluate(e=>getComputedStyle(e).color),a);assert.equal(await local.evaluate(e=>getComputedStyle(e).color),b);
 }finally{await p.close();}
});
test('code remains readable without JavaScript',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:800}});
 try{await p.goto(f.url.replace('index.html','syntax.html'));assert.match(await p.locator('#html-code').textContent(),/<nav class="es-navbar"/);assert.equal(await p.locator('#html-code span').count(),0);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}
});
