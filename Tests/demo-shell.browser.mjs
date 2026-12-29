import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('all documentation pages use the approved shared shell and navigation links',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 const pages=['index','catalogue','components','controls','dropdown','flags','icons','interactions','navbar-variantes','navbar','navbar-edges','navigation','odyssey','sidebar','syntax','utilities','construction'];
 try{for(const slug of pages){
   await p.goto(f.url.replace('index.html',slug+'.html'));
   const main=p.locator('body.es-demo-page');assert.equal(await main.count(),1,slug);
   assert.match(await main.evaluate(e=>getComputedStyle(e).backgroundImage),/linear-gradient/,slug);
   const nav=p.locator(slug==='navbar'?'#main-navbar':slug==='navbar-edges'?'#edge-top-nav':'#doc-shell-navbar');
   assert.equal(await nav.count(),1,slug);assert.equal(await nav.getByRole('link',{name:'Catalogue',exact:true}).isVisible(),true,slug);assert.equal(await nav.getByRole('link',{name:'Syntaxe',exact:true}).isVisible(),true,slug);
   assert.ok(await nav.locator('img').first().evaluate(async e=>{await e.decode();return e.naturalWidth>0;}),slug);
   assert.equal(await p.locator('.es-demo-footer').count(),1,slug);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),slug);
  }}finally{await p.close();}
});
test('common mobile header opens and navigation links reach catalogue and syntax',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{await p.goto(f.url.replace('index.html','controls.html'));const n=p.locator('#doc-shell-navbar'),toggle=n.locator('[data-es-navbar-toggle]');
  await toggle.click();await n.getByRole('link',{name:'Catalogue',exact:true}).click();assert.ok(p.url().endsWith('catalogue.html'));
  await p.locator('#doc-shell-navbar [data-es-navbar-toggle]').click();await p.locator('#doc-shell-navbar').getByRole('link',{name:'Syntaxe',exact:true}).click();assert.ok(p.url().endsWith('syntax.html'));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
