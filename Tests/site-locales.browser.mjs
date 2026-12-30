import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';

const root=fileURLToPath(new URL('../Site/Public/',import.meta.url));
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.mjs':'application/javascript;charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8'};
let f,server,origin;
before(async()=>{
 f=await fixture();server=createServer(async(req,res)=>{
  try{
   let pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
   if(pathname.startsWith('/EnderStyle/'))pathname=pathname.slice('/EnderStyle'.length);
   const path=resolve(root,'.'+pathname);
   if(!path.startsWith(resolve(root)+sep)||!types[extname(path)])throw Error('Forbidden path');
   res.writeHead(200,{'Content-Type':types[extname(path)]});res.end(await readFile(path));
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));origin='http://127.0.0.1:'+server.address().port+'/EnderStyle/';
});
after(async()=>{if(server)await new Promise(ok=>server.close(ok));if(f)await f.close();});

test('Spanish and Portuguese pages preserve navigation, localized search and flags',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 const issues=[];p.on('pageerror',e=>issues.push(e.message));p.on('response',r=>{if(r.status()>=400)issues.push(r.url()+' '+r.status());});
 try{
  await p.goto(origin+'typography.html');
  for(const [lang,title,searchLabel,flagSearch,flagCode,flagTerm] of [
   ['es','Tipografía','Buscar en la documentación','España','es','bandera'],
   ['pt','Tipografia','Pesquisar na documentação','Brasil','br','bandeira']
  ]){
   await p.locator('.es-site-language-menu summary').click();
   await p.locator('.es-site-language-menu [hreflang="'+lang+'"]').click();
   assert.match(p.url(),new RegExp('/'+lang+'/typography\\.html$'));
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
   assert.equal(await p.locator('main h1').first().textContent(),title);
   assert.deepEqual(await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang'))),['fr','en','es','pt']);
   assert.equal(await p.locator('[data-es-doc-global-open]').getAttribute('aria-label'),searchLabel);
   await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill(title);
   await p.locator('[data-es-doc-results] a[href="typography.html"]').first().click();
   assert.match(p.url(),new RegExp('/'+lang+'/typography\\.html$'));
   // Dynamic UI must follow the selected language as well as static text.
   await p.locator('#type-sizes .doc-code summary').click();
   await p.locator('#type-sizes [data-doc-copy]').click();
   await p.waitForFunction(()=>document.querySelector('#type-sizes [role=status]').textContent.startsWith('Código '));
   await p.goto(origin+lang+'/importmap-exemple.html');
   await p.locator('#module-dropdown[data-es-dropdown-ready]').waitFor();
   assert.equal(await p.locator('html').getAttribute('data-importmap-ready'),'true');
   await p.goto(origin+lang+'/flags.html');await p.locator('#flag-search').fill(flagSearch);
   assert.ok(await p.locator('#flag-'+flagCode).isVisible());
   assert.match(await p.locator('#flag-result').textContent(),new RegExp(flagTerm+'.*278'));
   await p.goto(origin+lang+'/typography.html');
   await p.setViewportSize({width:320,height:900});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.setViewportSize({width:1440,height:900});
  }
  assert.deepEqual(issues,[]);
 }finally{await p.close();}
});

test('language selector displays the active flag and flags with accessible language labels',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  const codes={fr:'fr',en:'gb',es:'es',pt:'pt'};
  for(const [lang,code] of Object.entries(codes)){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'typography.html');
   const menu=p.locator('.es-site-language-menu');
   const summary=menu.locator('summary');
   assert.equal((await summary.textContent()).trim(),'');
   assert.ok(await summary.getAttribute('aria-label'));
   await summary.locator('img').waitFor({state:'visible'});
   assert.equal(await summary.locator('img').evaluate(img=>getComputedStyle(img).borderRadius),'3px');
   assert.ok(await summary.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0));
   assert.match(await summary.locator('img').getAttribute('src'),new RegExp('/'+code+'\\.svg$'));
   await summary.click();
   for(const [target,targetCode] of Object.entries(codes)){
    const item=menu.locator('a[hreflang="'+target+'"]');
    assert.ok((await item.textContent()).trim());
    assert.match(await item.locator('img').getAttribute('src'),new RegExp('/'+targetCode+'\\.svg$'));
    await item.locator('img').waitFor({state:'visible'});
    assert.ok(await item.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0));
   }
  }
  await p.setViewportSize({width:320,height:900});
  await p.goto(origin+'typography.html');
  await p.locator('#doc-shell-navbar [data-es-navbar-toggle]').click();
  await p.locator('.es-site-language-menu summary').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('version selector falls back to the same French page for pre-language releases',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(origin+'es/installation.html');
  await p.locator('.es-site-version-menu summary').click();
  const old=p.locator('.es-site-version-menu a[href="../versions/1.0.0-alpha.1/installation.html"]');
  assert.match(await old.textContent(),/FR/);
  await old.click();
  assert.equal(await p.locator('html').getAttribute('lang'),'fr');
  assert.deepEqual(await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang'))),['fr','en']);
 }finally{await p.close();}
});
test('public carousel demonstrations are independently numbered 01–09 in all four languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900}});
 try{
  for(const lang of ['fr','en','es','pt']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'media.html');
   const headings=await p.locator('main .doc-meta h2').allTextContents();
   assert.deepEqual(headings.map(h=>h.trim().slice(0,2)),['01','02','03','04','05','06','07','08','09'],lang);
   assert.equal(await p.locator('main #media-figure').count(),0);
   for(const id of ['carousel-sides','carousel-bottom','carousel-thumbs','carousel-dots','carousel-story','carousel-config']){
    assert.equal(await p.locator('#'+id+' [data-es-carousel-controls]').isVisible(),true);
   }
   const index=await p.evaluate(()=>globalThis.EnderDocSearchIndex.filter(r=>r.href==='media.html'&&r.heading).map(r=>r.title));
   for(const heading of headings)assert.ok(index.includes(heading.trim()),lang+' '+heading);
  }
 }finally{await p.close();}
});
