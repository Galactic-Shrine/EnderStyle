import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';
import {sendMedia} from './media-response.mjs';

const root=fileURLToPath(new URL('../Site/Public/',import.meta.url));
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.mjs':'application/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.png':'image/png','.webm':'video/webm','.wav':'audio/wav','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8'};
let f,server,origin;
before(async()=>{
 f=await fixture();server=createServer(async(req,res)=>{
  try{
   let pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
   if(pathname.startsWith('/EnderStyle/'))pathname=pathname.slice('/EnderStyle'.length);
   const path=resolve(root,'.'+pathname);
   if(!path.startsWith(resolve(root)+sep)||!types[extname(path)])throw Error('Forbidden path');
   const bytes=await readFile(path);if(sendMedia(req,res,bytes,types[extname(path)]))return;
   res.writeHead(200,{'Content-Type':types[extname(path)]});res.end(bytes);
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));origin='http://127.0.0.1:'+server.address().port+'/EnderStyle/';
});
after(async()=>{if(server)await new Promise(ok=>server.close(ok));if(f)await f.close();});

test('Complete localized pages preserve navigation, localized search and flags',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 const issues=[];p.on('pageerror',e=>issues.push(e.message));p.on('response',r=>{if(r.status()>=400)issues.push(r.url()+' '+r.status());});
 try{
  await p.goto(origin+'typography.html');
  const active=await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang')));
  assert.ok(['fr','en','es','pt'].every(lang=>active.includes(lang)));
  for(const [lang,title,searchLabel,flagSearch,flagCode,flagTerm,copy] of [
   ['es','Tipografía','Buscar en la documentación','España','es','bandera','Código '],
   ['pt','Tipografia','Pesquisar na documentação','Brasil','br','bandeira','Código '],
   ['it','Tipografia','Cerca nella documentazione','Italia','it','bandier','Codice '],
   ['ja','タイポグラフィ','ドキュメントを検索','日本','jp','旗','コード'],
   ['de','Typografie','Dokumentation durchsuchen','Deutschland','de','Flagge','Code ']
  ].filter(([lang])=>active.includes(lang))){
   await p.locator('.es-site-language-menu summary').click();
   await p.locator('.es-site-language-menu [hreflang="'+lang+'"]').click();
   assert.match(p.url(),new RegExp('/'+lang+'/typography\\.html$'));
   assert.equal(await p.locator('html').getAttribute('lang'),lang);
   assert.equal(await p.locator('main h1').first().textContent(),title);
   assert.deepEqual(await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang'))),active);
   assert.equal(await p.locator('[data-es-doc-global-open]').getAttribute('aria-label'),searchLabel);
   await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill(title);
   await p.locator('[data-es-doc-results] a[href="typography.html"]').first().click();
   assert.match(p.url(),new RegExp('/'+lang+'/typography\\.html$'));
   // Dynamic UI must follow the selected language as well as static text.
   await p.locator('#type-sizes .doc-code summary').click();
   await p.locator('#type-sizes [data-doc-copy]').click();
   await p.waitForFunction(prefix=>document.querySelector('#type-sizes [role=status]').textContent.startsWith(prefix),copy);
   await p.goto(origin+lang+'/importmap-exemple.html');
   await p.locator('#module-dropdown[data-es-dropdown-ready]').waitFor();
   assert.equal(await p.locator('html').getAttribute('data-importmap-ready'),'true');
   await p.goto(origin+lang+'/flags.html');await p.locator('#flag-search').fill(flagSearch);
   assert.ok(await p.locator('#flag-'+flagCode).isVisible());
   const flagResult=await p.locator('#flag-result').textContent();assert.ok(flagResult.includes(flagTerm)&&flagResult.includes('278'),lang+' '+flagResult);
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
  await p.goto(origin+'typography.html');
  const active=await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang')));
  const codes=Object.fromEntries(Object.entries({fr:'fr',en:'gb',es:'es',pt:'pt',it:'it',ja:'jp',de:'de'}).filter(([lang])=>active.includes(lang)));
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
test('public carousel demonstrations are independently numbered 01–13 in all complete languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900}});
 try{
  await p.goto(origin+'typography.html');
  const active=await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang')));
  for(const lang of active){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'media.html');
   const headings=await p.locator('main .doc-meta h2').allTextContents();
   assert.deepEqual(headings.map(h=>h.trim().slice(0,2)),['01','02','03','04','05','06','07','08','09','10','11','12','13'],lang);
   assert.equal(await p.locator('main #media-figure').count(),0);
   for(const id of ['carousel-sides','carousel-bottom','carousel-thumbs','carousel-dots','carousel-story','carousel-config']){
    assert.equal(await p.locator('#'+id+' [data-es-carousel-controls]').isVisible(),true);
   }
   const index=await p.evaluate(()=>globalThis.EnderDocSearchIndex.filter(r=>r.href==='media.html'&&r.heading).map(r=>r.title));
   for(const heading of headings)assert.ok(index.includes(heading.trim()),lang+' '+heading);
  }
 }finally{await p.close();}
});


test('English navbar examples and copied HTML use matching localized labels',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(origin+'en/navbar-variantes.html');
  const preview=p.locator('[data-gallery-preview="simple"]');
  assert.equal(await preview.getAttribute('lang'),null);
  assert.deepEqual(await preview.locator('.es-navbar__links a').allTextContents(),['Home','Documentation','About']);
  const copied=await p.locator('#code-simple').inputValue();
  const info=await p.evaluate(html=>{const doc=new DOMParser().parseFromString(html,'text/html');return [...doc.querySelectorAll('.es-navbar__links a')].map(a=>[a.textContent,a.getAttribute('href'),a.getAttribute('class')]);},copied);
  assert.deepEqual(info,[['Home','#simple','es-navbar__link'],['Documentation','#simple','es-navbar__link'],['About','#simple','es-navbar__link']]);
  const rendered=await p.locator('#highlight-simple code').textContent();
  assert.equal(rendered.trim(),copied.trim());
  assert.equal(await p.locator('main [data-gallery-preview][lang="fr"]').count(),0);
 }finally{await p.close();}
});


test('all completed demo languages localize the navbar text and preserve copied markup',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(origin+'navbar-variantes.html');
  const active=await p.locator('.es-site-language-menu a').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('hreflang')));
  for(const lang of active.filter(l=>l!=='fr')){
   const packs=JSON.parse(await readFile(new URL('../Site/Locales/EnderSite.'+lang+'.json',import.meta.url),'utf8'));
   const {createHash}=await import('node:crypto');
   const key=s=>'text.'+createHash('sha256').update(s).digest('hex').slice(0,20);
   const expected=['Accueil','Documentation','À propos'].map(s=>packs[key(s)]);
   await p.goto(origin+lang+'/navbar-variantes.html');
   const preview=p.locator('[data-gallery-preview="simple"]');
   assert.equal(await preview.getAttribute('lang'),null,lang);
   assert.deepEqual(await preview.locator('.es-navbar__links a').allTextContents(),expected,lang);
   const copied=await p.locator('#code-simple').inputValue();
   const actual=await p.evaluate(html=>{const doc=new DOMParser().parseFromString(html,'text/html');return [...doc.querySelectorAll('.es-navbar__links a')].map(a=>[a.textContent,a.getAttribute('href'),a.getAttribute('class')]);},copied);
   assert.deepEqual(actual,expected.map(t=>[t,'#simple','es-navbar__link']),lang);
   assert.equal((await p.locator('#highlight-simple code').textContent()).trim(),copied.trim(),lang);
   assert.equal(await p.locator('main [data-gallery-preview][lang="fr"]').count(),0,lang);
   await p.setViewportSize({width:320,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);await p.setViewportSize({width:1440,height:900});
  }
 }finally{await p.close();}
});

test('scrollbar demonstrations and copied HTML are present across seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const [lang,title] of [['fr','Barres de défilement'],['en','Scrollbars'],['es','Barras de desplazamiento'],['pt','Barras de rolagem'],['it','Barre di scorrimento'],['ja','スクロールバー'],['de','Bildlaufleisten']]){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'scrollbars.html');
   assert.equal(await p.locator('main h1').textContent(),title,lang);
   assert.equal(await p.locator('main .doc-preview').count(),8,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   assert.equal(await p.locator('main .doc-preview > .es-scrollbar-frame > .es-scrollbar--detailed').count(),8,lang);
   assert.equal(await p.locator('main .doc-preview .es-scrollbar--arrows').count(),4,lang);
   for(const id of ['scrollbar-native','scrollbar-thin','scrollbar-accent','scrollbar-round','scrollbar-square','scrollbar-horizontal','scrollbar-custom','scrollbar-rtl']){
    const preview=p.locator('#'+id+' .doc-preview > .es-scrollbar-frame');
    const code=await p.locator('#source-'+id).textContent();
    const diff=await preview.evaluate((e,code)=>{const template=document.createElement('template');template.innerHTML=code;return template.content.firstElementChild.isEqualNode(e);},code);
    assert.ok(diff,lang+' '+id);
   }
   const index=await p.evaluate(()=>globalThis.EnderDocSearchIndex.filter(r=>r.href==='scrollbars.html'));
   assert.ok(index.length>=9,lang);
  }
  await p.goto(origin+'scrollbars.html');
  for(const width of [320,1440,2560]){
   await p.setViewportSize({width,height:900});
   const sizes=await p.locator('main .doc-preview').evaluateAll(previews=>previews.map(el=>{
    const f=el.querySelector('.es-scrollbar-frame'),r=f.querySelector('.es-scrollbar'),c=getComputedStyle(el),
      avail=el.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),
      outer=f.getBoundingClientRect(),inner=r.getBoundingClientRect();
    return {width:outer.width,avail,height:outer.height,maxHeight:9*parseFloat(getComputedStyle(document.documentElement).fontSize),
      gaps:[inner.left-outer.left,inner.top-outer.top,outer.right-inner.right,outer.bottom-inner.bottom]};
   }));
   for(const [i,s] of sizes.entries()){
    assert.ok(Math.abs(s.width-s.avail)<=1,width+' full width '+i+' '+JSON.stringify(s));
    if(i!==5)assert.ok(Math.abs(s.height-s.maxHeight)<=1,width+' original height '+i+' '+JSON.stringify(s));
    assert.ok(s.gaps.every(g=>g>=6),width+' insets '+i+' '+JSON.stringify(s));
   }
  }
  await p.goto(origin+'scss-guide.html');
  assert.match(await p.locator('main').textContent(),/\$config-scrollbar-thumb/);
 }finally{await p.close();}
});

test('dialog previews and native dialogs have matching localized copy in seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'dialogs.html');
   assert.equal(await p.locator('main .doc-preview').count(),15,lang);
   assert.equal(await p.locator('main .es-dialog-preview-stage[inert] .es-dialog--preview').count(),11,lang);
   assert.equal(await p.locator('main dialog[open]').count(),0,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   const mismatches=await p.locator('main .doc-preview:has(.es-dialog-preview-stage)').evaluateAll(previews=>previews.filter(preview=>{
    const code=document.getElementById('source-'+preview.dataset.docPreview);
    if(!code)return true;
    const template=document.createElement('template');template.innerHTML=code.textContent;
    const stage=preview.querySelector('.es-dialog-preview-stage'),dialog=preview.querySelector('dialog'),inline=stage.querySelector('.es-dialog');
    return !stage.isEqualNode(template.content.querySelector('.es-dialog-preview-stage'))||!dialog.isEqualNode(template.content.querySelector('dialog'))||inline.textContent.trim()!==dialog.textContent.trim();
   }).map(p=>p.dataset.docPreview));
   assert.deepEqual(mismatches,[],lang);
   const index=await p.evaluate(()=>globalThis.EnderDocSearchIndex.filter(r=>r.href==='dialogs.html'));
   assert.equal(index.length,16,lang);
   if(lang==='ja'||lang==='en'){
    const opener=p.locator('#dialog-danger [data-es-dialog-open]'),modal=p.locator('#dialog-danger dialog');
    await opener.click();assert.ok(await modal.evaluate(e=>e.matches(':modal')));
    await modal.locator('button[value=cancel]').click();assert.equal(await modal.isVisible(),false);
   }
  }
 }finally{await p.close();}
});

test('nested dropdown examples stay localized, copyable and usable in seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const [lang,categories] of [['fr','Catégories'],['en','Categories'],['es','Categorías'],['pt','Categorias'],['it','Categorie'],['ja','カテゴリ'],['de','Kategorien']]){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'dropdown.html');
   assert.equal(await p.locator('main .doc-card').count(),17,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   assert.equal(await p.locator('#nested-deep-deep > summary').textContent(),categories,lang);
   for(const id of ['nested-single','nested-multiple','nested-deep','nested-rtl']){
    const preview=p.locator('#dropdown-'+id+' .doc-preview');
    assert.ok(await preview.evaluate(e=>{
     const copy=document.getElementById('source-'+e.dataset.docPreview);
     const t=document.createElement('template');t.innerHTML=copy.textContent;
     const actual=e.firstElementChild.cloneNode(true);
     for(const element of [actual,...actual.querySelectorAll('details')])element.removeAttribute('data-es-dropdown-ready');
     return actual.isEqualNode(t.content.firstElementChild);
    }),lang+' '+id);
   }
   const index=await p.evaluate(()=>globalThis.EnderDocSearchIndex.filter(x=>x.href==='dropdown.html'));
   assert.ok(index.length>=16,lang);
   if(lang==='en'||lang==='ja'){
    await p.locator('#nested-multiple-root > summary').scrollIntoViewIfNeeded();
    for(const id of ['nested-multiple-root','nested-multiple-services','nested-multiple-account'])await p.locator('#'+id+' > summary').click();
    for(const id of ['nested-multiple-root','nested-multiple-services','nested-multiple-account'])assert.ok(await p.locator('#'+id).evaluate(e=>e.open),lang+' '+id);
    await p.keyboard.press('Escape');await p.keyboard.press('Escape');
    assert.equal(await p.locator('#nested-multiple-root').evaluate(e=>e.open),false);
   }
  }
 }finally{await p.close();}
});

test('both rank examples have exact localized HTML and messages across all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 const interactive=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const [lang,prefix] of [['fr','Rang : '],['en','Rank: '],['es','Posición: '],['pt','Posição: '],['it','Posizione: '],['ja','順位：'],['de','Position: ']]){
   const url=origin+(lang==='fr'?'':lang+'/')+'reorder.html';
   await p.goto(url);assert.equal(await p.locator('main .doc-preview').count(),7,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   for(const id of ['reorder-rank-vertical','reorder-rank-horizontal']){
    const preview=p.locator('#'+id+' .doc-preview');
    assert.ok(await preview.evaluate(e=>{
     const src=document.getElementById('source-'+e.dataset.docPreview);
     const t=document.createElement('template');t.innerHTML=src.textContent;return e.firstElementChild.isEqualNode(t.content.firstElementChild);
    }),lang+' '+id);
    const labels=await preview.locator('[data-es-reorder-rank]').evaluateAll(e=>e.map(a=>a.getAttribute('aria-label')));
    assert.ok(labels.every(label=>label.startsWith(prefix)),lang+' '+labels);
   }
   await interactive.goto(url);
   const vert=interactive.locator('#demo-reorder-rank-vertical'),horiz=interactive.locator('#demo-reorder-rank-horizontal');
   const a=vert.locator('[data-es-reorder-item=a] [data-es-reorder-rank]');await a.fill('4');await a.press('Enter');
   assert.deepEqual(await vert.locator('[data-es-reorder-list] > li').evaluateAll(rows=>rows.map(r=>r.dataset.esReorderItem)),['b','c','d','a'],lang);
   const e=horiz.locator('[data-es-reorder-item=e] [data-es-reorder-rank]');await e.fill('1');await e.press('Enter');assert.equal(await e.inputValue(),'5',lang);
   const feedback=await horiz.locator('[data-es-reorder-status]').textContent();assert.ok(feedback.includes('4')&&feedback.includes('5')&&!feedback.includes('{min}'),lang+' '+feedback);
   assert.ok(await interactive.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
  }
 }finally{await p.close();await interactive.close();}
});

test('RGBA selector examples have native form fallback, localized labels and matching copied markup',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 const native=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  for(const [lang,label] of [['fr','Opacité'],['en','Opacity'],['es','Opacidad'],['pt','Opacidade'],['it','Opacità'],['ja','不透明度'],['de','Deckkraft']]){
   const url=origin+(lang==='fr'?'':lang+'/')+'colors-picker.html';
   await p.goto(url);await native.goto(url);
   assert.equal(await p.locator('main [data-doc-preview]').count(),8,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   for(const [id,initial] of [['color-rgba','50'],['color-rgba-palette','75']]){
    const root=p.locator('#demo-'+id),slider=root.getByRole('slider',{name:label,exact:true});
    assert.equal(await slider.inputValue(),initial,lang);
    await slider.fill('35');
    assert.match(await root.locator('[data-es-color-output]').textContent(),/^rgba\(.*0\.35\)$/);
    assert.equal(await root.locator('[data-es-color-alpha-output]').textContent(),'35%');
    const original=native.locator('#demo-'+id);
    const code=await native.locator('#source-'+id).textContent();
    assert.ok(await original.evaluate((e,code)=>{const t=document.createElement('template');t.innerHTML=code;return t.content.firstElementChild.isEqualNode(e);},code),lang+' '+id);
    assert.equal(await original.locator('[data-es-color-alpha]').inputValue(),initial);
   }
   const palette=p.locator('#demo-color-rgba-palette');
   await palette.locator('[data-es-color-value="#6f42c1"]').click();
   assert.equal(await palette.locator('[data-es-color-output]').textContent(),'rgba(111, 66, 193, 0.35)');
   await palette.locator('button[type=reset]').click();
   await p.waitForFunction(()=>document.querySelector('#demo-color-rgba-palette [data-es-color-output]').textContent==='rgba(229, 192, 116, 0.75)');
  }
 }finally{await native.close();await p.close();}
});

test('single carousel configurator localizes caption anchors and two opacity modes with exact copied markup',async()=>{
 const p=await f.browser.newPage({viewport:{width:1280,height:900}});
 const native=await f.browser.newPage({viewport:{width:1280,height:900},javaScriptEnabled:false});
 try{
  for(const [lang,label,mode] of [['fr','Position de la légende','Mode d’opacité'],['en','Caption position','Opacity mode'],['es','Posición de la leyenda','Modo de opacidad'],['pt','Posição da legenda','Modo de opacidade'],['it','Posizione della didascalia','Modalità di opacità'],['ja','キャプションの位置','不透明度モード'],['de','Position der Bildunterschrift','Deckkraftmodus']]){
   const url=origin+(lang==='fr'?'':lang+'/')+'media.html';
   await p.setViewportSize({width:1280,height:900});
   await p.goto(url);await native.goto(url);
   assert.equal(await p.locator('main [data-es-carousel-settings]').count(),1,lang);
   const c=p.locator('#carousel-config'),caption=c.locator('[data-es-carousel-config="caption-placement"]'),opacity=c.locator('[data-es-carousel-config="opacity-mode"]');
   assert.ok((await caption.locator('..').textContent()).trim().startsWith(label),lang);
   assert.ok((await opacity.locator('..').textContent()).trim().startsWith(mode),lang);
   assert.equal(await caption.locator('option').count(),9,lang);
   await caption.selectOption('outside-start');
   assert.equal(await c.getAttribute('data-es-carousel-effective-caption-placement'),'outside-start',lang);
   await opacity.selectOption('separate');
   await c.locator('[data-es-carousel-style="arrow-background-opacity"]').fill('50');
   await c.locator('[data-es-carousel-style="arrow-border-opacity"]').fill('10');
   assert.equal(await c.evaluate(el=>el.style.getPropertyValue('--es-carousel-arrow-border-opacity')),'10%',lang);
   assert.equal(await c.locator('[data-es-carousel-style="arrow-border-opacity"]').getAttribute('aria-valuetext'),'10%',lang);
   await p.setViewportSize({width:320,height:900});
   await c.locator('[data-es-carousel-placement-select]').selectOption('inside-start');
   await c.locator('[data-es-carousel-indicator-select]').selectOption('thumbnail');
   await caption.selectOption('inside-start');
   const safe=await c.evaluate(el=>{
    const a=el.querySelector('[data-es-carousel-status]').getBoundingClientRect();
    const out=[...el.querySelectorAll('[data-es-carousel-prev],[data-es-carousel-next],[data-es-carousel-go]')].filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());
    return out.every(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1)&&document.documentElement.scrollWidth<=innerWidth+1;
   });
   assert.ok(safe,lang+' mobile caption');
   const authored=native.locator('#carousel-config'),code=await native.locator('#source-carousel-configurator').textContent();
   assert.ok(await authored.evaluate((e,code)=>{const t=document.createElement('template');t.innerHTML=code;return t.content.firstElementChild.isEqualNode(e);},code),lang);
   assert.ok(await authored.locator('[data-es-carousel-settings]').isHidden(),lang);
  }
 }finally{await native.close();await p.close();}
});

test('documentation outline uses real ScrollSpy, native deep links and the active localized section in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const url=origin+(lang==='fr'?'':lang+'/')+'media.html';
   await p.setViewportSize({width:1440,height:900});await p.goto(url);
   const toc=p.locator('.es-doc-toc [data-es-doc-toc]'),links=toc.locator('a'),current=toc.locator('a[aria-current="location"]');
   assert.equal(await toc.getAttribute('data-es-scrollspy-ready'),'',lang);assert.equal(await links.count(),13,lang);assert.equal(await current.count(),1,lang);
   const href=await links.nth(4).getAttribute('href'),label=(await links.nth(4).textContent()).trim();
   await p.goto(url+href);await p.waitForFunction(h=>document.querySelector('.es-doc-toc [aria-current="location"]')?.getAttribute('href')===h,href,{timeout:5000});
   assert.equal((await current.textContent()).trim(),label,lang);assert.match(label,/^05/);
   assert.equal(await p.locator('.es-doc-sidebar [aria-current="page"]').count(),1,lang);
   const currentHeading=await current.evaluate(a=>document.getElementById(decodeURIComponent(a.hash.slice(1)))?.textContent.trim());
   assert.equal(currentHeading,label,lang);
   await p.setViewportSize({width:320,height:900});
   const other=await links.nth(6).getAttribute('href');
   await p.evaluate(h=>document.getElementById(decodeURIComponent(h.slice(1))).scrollIntoView({block:'start',behavior:'instant'}),other);
   await p.waitForFunction(h=>document.querySelector('.es-doc-toc [aria-current="location"]')?.getAttribute('href')===h,other,{timeout:5000});
   assert.ok(!await p.locator('.es-doc-toc > details').evaluate(e=>e.open),lang+' mobile disclosure');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('the current-preview dropzone retains native files without stale events in every current locale',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'forms-advanced.html');
   const result=await p.locator('#drop-file').evaluate(input=>{
    const root=input.closest('[data-es-dropzone]');let changes=0;input.addEventListener('change',()=>changes++);
    const stop=EnderStyle.dropzone.init(root);input.addEventListener('input',()=>{stop();EnderStyle.dropzone.init(root);},{once:true});
    const dt=new DataTransfer();dt.items.add(new File(['synthetic'],'photo.png',{type:'image/png'}));
    root.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
    return {changes,files:[...input.files].map(f=>f.name),output:root.querySelector('[data-es-dropzone-files]').textContent};
   });
   assert.deepEqual(result,{changes:0,files:['photo.png'],output:'photo.png'},lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('current-preview native ranges reflect changed limits and detached output associations in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'forms-advanced.html');
   const r=await p.locator('#volume').evaluate(async field=>{
    const out=document.getElementById(field.dataset.esRangeOutput);
    field.value='80';field.dispatchEvent(new Event('input',{bubbles:true}));field.max='50';field.dataset.esRangeSuffix=' units';await Promise.resolve();
    const clamped=[field.value,out.value];
    out.htmlFor.value='other';out.value='Author';field.value='25';field.dispatchEvent(new Event('input',{bubbles:true}));await Promise.resolve();
    return {clamped,detached:out.value};
   });
   assert.deepEqual(r,{clamped:['50','50 units'],detached:'Author'},lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('current-preview tooltips cancel an obsolete native opening and retain focus in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'overlays.html');
   const tip=p.locator('#tip-help'),target=tip.locator('..').locator('[data-es-tooltip-target]');
   const state=await tip.evaluate(async bubble=>{
    const root=bubble.parentElement,button=root.querySelector('[data-es-tooltip-target]'),dispose=EnderStyle.overlay.initTooltip(root);
    bubble.addEventListener('beforetoggle',e=>{if(e.newState==='open'){dispose();EnderStyle.overlay.initTooltip(root);}},{once:true});
    button.focus();await Promise.resolve();await Promise.resolve();
    return {native:bubble.matches(':popover-open'),open:root.hasAttribute('data-es-tooltip-open'),ready:root.hasAttribute('data-es-tooltip-ready'),focused:document.activeElement===button,description:button.getAttribute('aria-describedby')};
   });
   assert.deepEqual(state,{native:false,open:false,ready:true,focused:true,description:'tip-help'},lang);
   await target.evaluate(e=>e.blur());await target.focus();await tip.waitFor({state:'visible',timeout:3000});
   await p.keyboard.press('Escape');await tip.waitFor({state:'hidden',timeout:3000});
   assert.ok(await target.evaluate(e=>document.activeElement===e),lang);
  }
 }finally{await p.close();}
});


test('Calendar documentation is localized with exact reusable HTML in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}}),native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  for(const [lang,title,today,project] of [
   ['fr','Calendriers','Aujourd’hui','Réunion de projet'],['en','Calendars','Today','Project meeting'],['es','Calendarios','Hoy','Reunión de proyecto'],['pt','Calendários','Hoje','Reunião de projeto'],['it','Calendari','Oggi','Riunione di progetto'],['ja','カレンダー','今日','プロジェクト会議'],['de','Kalender','Heute','Projektbesprechung']
  ]){
   const url=origin+(lang==='fr'?'':lang+'/')+'calendar.html';await p.goto(url);assert.equal(await p.locator('main h1').textContent(),title);assert.equal(await p.locator('main .doc-card').count(),4);assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}),lang+' duplicate IDs');assert.equal(await p.locator('.es-doc-sidebar a[href="calendar.html"]').getAttribute('aria-current'),'page');
   const calendar=p.locator('#calendar-agenda .doc-preview');await calendar.locator('[data-es-calendar-day="2027-01-15"]').waitFor();assert.equal(await calendar.locator('[data-es-calendar-today]').textContent(),today);assert.match(await calendar.locator('[data-es-calendar-day="2027-01-08"]').getAttribute('aria-label'),new RegExp(project));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   const month=await calendar.locator('[data-es-calendar-heading]').textContent();assert.equal(month,await p.evaluate(lang=>new Intl.DateTimeFormat(lang,{month:'long',year:'numeric',timeZone:'UTC',calendar:'gregory'}).format(new Date(Date.UTC(2027,0,1))),lang));
   await native.goto(url);assert.ok(await native.locator('#calendar-agenda [data-es-calendar-panel]').isHidden());assert.equal(await native.locator('#calendar-agenda [data-es-calendar-event]:visible').count(),4);
   assert.ok(await native.locator('#calendar-agenda').evaluate(card=>{const code=card.querySelector('code').textContent,template=document.createElement('template');template.innerHTML=code;return template.innerHTML.trim()===card.querySelector('.doc-preview').innerHTML.trim();}),lang+' code and fallback differ');
  }
  assert.deepEqual(errors,[]);
 }finally{await p.close();await native.close();}
});


test('Tag input documentation is localized with native form fallback and dynamic messages in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}}),native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  for(const [lang,title,placeholder,duplicate,remove] of [
   ['fr','Saisie d’étiquettes','Saisir une étiquette','Cette étiquette existe déjà.','Supprimer HTML'],['en','Tag input','Enter a tag','This tag already exists.','Remove HTML'],['es','Entrada de etiquetas','Introduce una etiqueta','Esta etiqueta ya existe.','Eliminar HTML'],['pt','Introdução de etiquetas','Introduza uma etiqueta','Esta etiqueta já existe.','Remover HTML'],['it','Inserimento di etichette','Inserisci un’etichetta','Questa etichetta esiste già.','Rimuovi HTML'],['ja','タグ入力','タグを入力','このタグは既に存在します。','HTML を削除'],['de','Tag-Eingabe','Tag eingeben','Dieser Tag existiert bereits.','HTML entfernen']
  ]){
   const url=origin+(lang==='fr'?'':lang+'/')+'tag-input.html';await p.goto(url);assert.equal(await p.locator('main h1').textContent(),title);assert.equal(await p.locator('main .doc-card').count(),4);assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}),lang+' duplicate IDs');assert.equal(await p.locator('.es-doc-sidebar a[href="tag-input.html"]').getAttribute('aria-current'),'page');
   const tag=p.locator('#tag-free .doc-preview'),entry=tag.locator('[data-es-tag-entry]');await tag.locator('[data-es-tag-remove]').first().waitFor();assert.equal(await entry.getAttribute('placeholder'),placeholder);assert.equal(await tag.locator('[data-es-tag-remove]').first().getAttribute('aria-label'),remove);assert.deepEqual(await tag.locator('.es-chip__label').allTextContents(),['HTML','CSS','JavaScript']);await entry.fill('HTML');await entry.press('Enter');assert.equal(await tag.locator('[data-es-tag-status]').textContent(),duplicate);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   await native.goto(url);assert.ok(await native.locator('#tag-free [data-es-tag-enhanced]').isHidden());assert.ok(await native.locator('#tag-free [data-es-tag-values]').isVisible());assert.equal(await native.locator('#tag-free [data-es-tag-values]').inputValue(),'HTML\nCSS\nJavaScript');
   assert.ok(await native.locator('#tag-free').evaluate(card=>{const code=card.querySelector('code').textContent,template=document.createElement('template');template.innerHTML=code;return template.innerHTML.trim()===card.querySelector('.doc-preview').innerHTML.trim();}),lang+' code and fallback differ');
  }
  assert.deepEqual(errors,[]);
 }finally{await p.close();await native.close();}
});


test('Kanban documentation is localized with native state selection and exact HTML in seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}}),native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  for(const [lang,title,todo,doing,task,grip] of [
   ['fr','Tableau Kanban','À faire','En cours','Conception','Glisser vers une colonne'],['en','Kanban board','To do','In progress','Design','Drag to a column'],['es','Tablero Kanban','Por hacer','En curso','Diseño','Arrastrar a una columna'],['pt','Quadro Kanban','Por fazer','Em andamento','Concepção','Arrastar para uma coluna'],['it','Bacheca Kanban','Da fare','In corso','Progettazione','Trascina verso una colonna'],['ja','カンバンボード','未着手','進行中','デザイン','列にドラッグ'],['de','Kanban-Board','Offen','Läuft','Entwurf','In eine Spalte ziehen']
  ]){
   const url=origin+(lang==='fr'?'':lang+'/')+'kanban.html';await p.goto(url);assert.equal(await p.locator('main h1').textContent(),title);assert.equal(await p.locator('main .doc-card').count(),4);assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}),lang+' duplicate IDs');assert.equal(await p.locator('.es-doc-sidebar a[href="kanban.html"]').getAttribute('aria-current'),'page');
   const board=p.locator('#kanban-standard .doc-preview'),card=board.locator('[data-es-kanban-card="1"]');await card.locator('[data-es-kanban-handle]').waitFor();assert.equal(await card.locator('[data-es-kanban-handle]').getAttribute('title'),grip);assert.equal(await board.locator('[data-es-kanban-column="todo"] h3').textContent(),todo);assert.equal(await card.locator('[data-es-kanban-label]').textContent(),task);await card.locator('select').selectOption('doing');assert.equal(await card.evaluate(e=>e.closest('[data-es-kanban-column]').dataset.esKanbanColumn),'doing');const status=await board.locator('[data-es-kanban-status]').textContent();assert.ok(status.includes(task)&&status.includes(doing),lang+' '+status);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   await native.goto(url);assert.ok(await native.locator('#kanban-standard [data-es-kanban-handle]').first().isHidden());assert.ok(await native.locator('#kanban-standard select').first().isVisible());assert.equal(await native.locator('#kanban-standard [data-es-kanban-card="1"] select').inputValue(),'todo');
   assert.ok(await native.locator('#kanban-standard').evaluate(c=>{const code=c.querySelector('code').textContent,template=document.createElement('template');template.innerHTML=code;return template.innerHTML.trim()===c.querySelector('.doc-preview').innerHTML.trim();}),lang+' code and fallback differ');
  }
  assert.deepEqual(errors,[]);
 }finally{await p.close();await native.close();}
});


test('Numeric interval documentation is localized with native form fallback and exact HTML in seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}}),native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  for(const [lang,title,group,min,max] of [
   ['fr','Intervalles numériques','Intervalle numérique','Minimum','Maximum'],['en','Numeric intervals','Numeric interval','Minimum','Maximum'],['es','Intervalos numéricos','Intervalo numérico','Mínimo','Máximo'],['pt','Intervalos numéricos','Intervalo numérico','Mínimo','Máximo'],['it','Intervalli numerici','Intervallo numerico','Minimo','Massimo'],['ja','数値範囲','数値範囲','最小値','最大値'],['de','Numerische Intervalle','Numerisches Intervall','Minimum','Maximum']
  ]){
   const url=origin+(lang==='fr'?'':lang+'/')+'interval.html';await p.goto(url);assert.equal(await p.locator('main h1').textContent(),title);assert.equal(await p.locator('main .doc-card').count(),4);assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}),lang+' duplicate IDs');assert.equal(await p.locator('.es-doc-sidebar a[href="interval.html"]').getAttribute('aria-current'),'page');
   const interval=p.locator('#interval-decimal .doc-preview [data-es-interval]');await interval.locator('[data-es-interval-lower-value]').waitFor();assert.equal(await interval.getAttribute('aria-label'),group);assert.deepEqual(await interval.locator('label').allTextContents(),[min,max]);
   const expected=await p.evaluate(lang=>new Intl.NumberFormat(lang,{useGrouping:false,maximumSignificantDigits:21}).format(-2.5)+' °C',lang);assert.equal(await interval.locator('[data-es-interval-lower-value]').textContent(),expected);assert.equal(await interval.locator('[data-es-interval-lower]').getAttribute('aria-valuetext'),expected);assert.equal(await interval.locator('[data-es-interval-lower]').inputValue(),'-2.5');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),lang);
   await native.goto(url);assert.ok(await native.locator('#interval-decimal [data-es-interval-rail]').isHidden());assert.ok(await native.locator('#interval-decimal [data-es-interval-lower]').isVisible());assert.ok(await native.locator('#interval-decimal [data-es-interval-upper]').isVisible());
   assert.ok(await native.locator('#interval-decimal').evaluate(c=>{const code=c.querySelector('code').textContent,template=document.createElement('template');template.innerHTML=code;return template.innerHTML.trim()===c.querySelector('.doc-preview').innerHTML.trim();}),lang+' code and fallback differ');
  }
  assert.deepEqual(errors,[]);
 }finally{await p.close();await native.close();}
});


test('New slider icon is searchable by its localized keywords in catalogue and documentation across seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:1280,height:900}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  for(const [lang,query] of [['fr','curseurs horizontaux'],['en','horizontal sliders'],['es','deslizadores horizontales'],['pt','cursores horizontais'],['it','cursori orizzontali'],['ja','水平スライダー'],['de','horizontale Schieberegler']]){
   const url=origin+(lang==='fr'?'':lang+'/')+'icons.html';await p.goto(url);const search=p.locator('#icon-query');await search.fill(query);assert.deepEqual(await p.locator('[data-icon-name]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.iconName)),['sliders-horizontal'],lang);assert.equal(await p.locator('[data-icon-name="sliders-horizontal"] svg').count(),2);await search.fill('');assert.equal(await p.locator('[data-icon-name]:visible').count(),1051);assert.match(await p.locator('#icon-count').textContent(),/2102/);assert.match(await p.locator('#icon-count').textContent(),/1051/);assert.equal(await p.locator('main a.es-button[href="brands.html"]').count(),0);assert.equal(await p.locator('main .gallery-index,main .doc-index').count(),0);
   await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill(query);const result=p.locator('[data-es-doc-results] a').filter({hasText:'sliders-horizontal'});await result.waitFor();assert.match(await result.getAttribute('href'),/^icons\.html#[a-zA-Z0-9_-]+$/);await p.keyboard.press('Escape');
  }
  assert.deepEqual(errors,[]);
 }finally{await p.close();}
});

test('table column visibility demos and their copied HTML remain localized and usable in seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 const labels={fr:'Colonnes visibles',en:'Visible columns',es:'Columnas visibles',pt:'Colunas visíveis',it:'Colonne visibili',ja:'表示する列',de:'Sichtbare Spalten'};
 try{
  for(const [lang,label] of Object.entries(labels)){
   const url=origin+(lang==='fr'?'':lang+'/')+'tables.html';await p.goto(url);
   const basic=p.locator('#table-columns-basic .doc-preview'),sort=p.locator('#table-columns-sort .doc-preview'),rtl=p.locator('#table-columns-rtl .doc-preview');
   assert.equal(await basic.locator('legend').textContent(),label,lang);assert.equal(await basic.locator('[data-es-table-columns]').getAttribute('data-es-table-columns-ready'),'',lang);
   assert.ok(await sort.locator('[data-es-table-ready]').count(),lang);
   const ctl=basic.locator('[data-es-table-column-toggle=tasks]');await ctl.uncheck();
   assert.equal(await basic.locator('[data-es-table-column-hidden]').count(),4,lang);
   assert.equal(await basic.locator('thead th').first().isVisible(),true,lang);
   assert.equal(await rtl.locator('[data-es-table-column-toggle=category]').isChecked(),false,lang);
   const html=await p.locator('#table-columns-basic pre code[data-es-language=html]').textContent();
   assert.ok(html.includes(label)&&html.includes('data-es-table-column-toggle="tasks"'),lang);
   assert.equal(await basic.locator('thead th').first().evaluate(e=>getComputedStyle(e).whiteSpace),'nowrap',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
  await p.setViewportSize({width:1440,height:950});await p.goto(origin+'tables.html');
  const fill=await p.locator('#table-columns-rtl .doc-preview').evaluate(e=>{
    const css=getComputedStyle(e),inner=e.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
    return Math.abs(e.querySelector('form').getBoundingClientRect().width-inner)<2;
  });
  assert.ok(fill,'RTL table should occupy the entire preview width');
  const fallback=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
  try{await fallback.goto(origin+'tables.html');const demo=fallback.locator('#table-columns-rtl .doc-preview');assert.equal(await demo.locator('fieldset').isVisible(),false);assert.equal(await demo.locator('thead th:visible').count(),4);assert.equal(await demo.locator('[data-es-table-column-hidden]').count(),0);}finally{await fallback.close();}
 }finally{await p.close();}
});

test('real local pagination demos preserve all seven languages, sorting, filtering and progressive fallback',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 const messages={fr:'Page {page} / {pages} · {total} résultats',en:'Page {page} / {pages} · {total} results',es:'Página {page} / {pages} · {total} resultados',pt:'Página {page} / {pages} · {total} resultados',it:'Pagina {page} / {pages} · {total} risultati',ja:'{page} / {pages} ページ · {total} 件',de:'Seite {page} / {pages} · {total} Ergebnisse'};
 try{
  for(const [lang,message] of Object.entries(messages)){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'pagination.html');
   const list=p.locator('#pagination-local-list .doc-preview'),table=p.locator('#pagination-local-table .doc-preview'),grid=p.locator('#pagination-local-grid .doc-preview');
   const s=list.locator('[data-es-page-status]'),filled=(a,b,c)=>message.replace('{page}',a).replace('{pages}',b).replace('{total}',c);
   assert.equal(await s.textContent(),filled(1,3,6),lang);
   assert.equal(await list.locator('[data-es-page-item]:visible').count(),2,lang);
   await list.locator('[data-es-page-next]').click();assert.equal(await s.textContent(),filled(2,3,6),lang);
   const html=await p.locator('#pagination-local-list pre code[data-es-language=html]').textContent();assert.ok(html.includes(message)&&html.includes('data-es-page-list'),lang);
   const sort=table.locator('[data-es-sort-type=number] button');await sort.click();await sort.click();
   await p.waitForFunction(()=>document.querySelector('#page-list-2 tbody tr:first-child td').textContent==='18');
   assert.equal(await table.locator('[data-es-page-item]:visible').count(),2,lang);
   const term=await table.locator('tbody tr:first-child td:last-child').textContent();await table.locator('[data-es-filter-query]').fill(term);
   await p.waitForFunction(()=>document.querySelectorAll('#page-list-2 [data-es-filter-excluded]').length===3);
   assert.equal(await table.locator('[data-es-page-status]').textContent(),filled(1,2,3),lang);
   const select=grid.locator('select[data-es-page-size]');await select.selectOption('6');assert.equal(await grid.locator('[data-es-page-item]:visible').count(),6,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
  const fallback=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
  try{await fallback.goto(origin+'pagination.html');assert.equal(await fallback.locator('#page-list-1 [data-es-page-item]:visible').count(),6);assert.equal(await fallback.locator('#pagination-local-list .doc-preview [data-es-page-controls]').isVisible(),false);}finally{await fallback.close();}
 }finally{await p.close();}
});

test('native table width demos remain localized and combine actual widths with sorting and visibility',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 const labels={fr:'Largeurs des colonnes (px)',en:'Column widths (px)',es:'Anchos de columna (px)',pt:'Larguras das colunas (px)',it:'Larghezze delle colonne (px)',ja:'列幅（px）',de:'Spaltenbreiten (px)'};
 try{
  for(const [lang,label] of Object.entries(labels)){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'tables.html');
   const basic=p.locator('#table-widths-basic .doc-preview'),combined=p.locator('#table-widths-combined .doc-preview');
   assert.equal(await basic.locator('[data-es-table-width-controls] legend').textContent(),label,lang);
   assert.equal(await combined.locator('[data-es-table-width-controls] legend').textContent(),label,lang);
   assert.ok(await basic.locator('[data-es-table-widths-ready]').count(),lang);
   const html=await p.locator('#table-widths-basic pre code[data-es-language=html]').textContent();
   assert.ok(html.includes(label)&&html.includes('data-es-table-width="project"'),lang);
   await combined.locator('[data-es-table-width="project"]').fill('250');
   await combined.locator('thead button').first().click();
   await combined.locator('[data-es-table-column-toggle=tasks]').uncheck();
   await p.waitForFunction(()=>document.querySelector('#widths-combined').style.getPropertyValue('--es-table-width-total')==='590px');
   const width=await combined.locator('thead th').first().evaluate(h=>h.getBoundingClientRect().width);
   assert.ok(Math.abs(width-250)<2,lang+' '+width);
   assert.ok(await combined.locator('.es-table-scroll').evaluate(e=>e.scrollWidth>e.clientWidth),lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
  const fallback=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
  try{await fallback.goto(origin+'tables.html');const demo=fallback.locator('#table-widths-combined .doc-preview');assert.equal(await demo.locator('[data-es-table-width-controls]').isVisible(),false);assert.equal(await demo.locator('thead th:visible').count(),4);}finally{await fallback.close();}
 }finally{await p.close();}
});

test('public installation and quick start omit local Python server instructions in all seven languages',async()=>{
 const p=await f.browser.newPage();
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'installation.html');
   assert.equal(await p.locator('#http,#code-http').count(),0,lang);
   assert.doesNotMatch(await p.locator('main').textContent(),/python -m http\.server|127\.0\.0\.1:8000/);
   assert.equal(await p.locator('#classic,#importmap').count(),2,lang);
   await p.goto(prefix+'quickstart.html');
   assert.equal(await p.locator('#guide-2').count(),0,lang);
   assert.doesNotMatch(await p.locator('main').textContent(),/python -m http\.server|127\.0\.0\.1:8000/);
   assert.equal(await p.locator('#guide-0,#guide-1').count(),2,lang);
  }
 }finally{await p.close();}
});

test('migration documents only the current transition and its required adaptations in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'migration.html');
   assert.equal(await p.locator('main .doc-card').count(),2,lang);
   assert.equal(await p.locator('#guide-0 h3').count(),4,lang);
   const main=await p.locator('main').textContent();assert.doesNotMatch(main,/1\.0\.0-alpha\.[012]\b/,lang);
   assert.match(await p.locator('#guide-0 h2').textContent(),/1\.0\.0-alpha\.3/);
   assert.match(main,/Configuration\/Variables/);assert.match(main,/config-\*/);
   assert.match(await p.locator('#guide-code-0-0-0').textContent(),/<span class="flag flag-fr" role="img"/);
   assert.match(await p.locator('#guide-code-0-0-1').textContent(),/class="es-flag es-flag-fr" style="--es-flag-radius:25%"/);
   const button=p.locator('[data-doc-copy="guide-code-0-0-1"]');await button.click();
   await p.waitForFunction(()=>document.querySelector('[data-doc-copy="guide-code-0-0-1"]').nextElementSibling.textContent.trim().length>0);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('version selector groups published prereleases separately in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 const labels={fr:'Préversions',en:'Prereleases',es:'Versiones preliminares',pt:'Pré-lançamentos',it:'Versioni preliminari',ja:'プレリリース',de:'Vorabversionen'};
 try{
  for(const [lang,label] of Object.entries(labels)){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'migration.html');
   const menu=p.locator('.es-site-version-menu');
   await menu.locator('summary').click();
   const group=menu.locator('[data-es-version-group=prerelease]');
   assert.equal(await group.getAttribute('aria-label'),label,lang);
   assert.equal(await menu.locator('[data-es-version-group=stable]').count(),0,lang);
   assert.equal(await group.locator('a').count(),4,lang);
   const names=await group.locator('a').allTextContents();
   for(let i=0;i<4;i++)assert.match(names[i],new RegExp('1\\.0\\.0-alpha\\.'+(3-i)),lang);
   assert.equal(await menu.locator('a[aria-current=page]').count(),1,lang);
   assert.equal(await group.locator('a[aria-current=page]').count(),0,lang);
   const active=menu.locator('a[aria-current=page]');
   assert.equal(await active.isVisible(),true,lang);
   await group.locator('a').first().click();
   assert.match(p.url(),/versions\/1\.0\.0-alpha\.3\//,lang);
  }
 }finally{await p.close();}
});

test('flag catalogue uses continents, five sizes, optional shapes and both copy methods across locales',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'flags.html');
   assert.equal(await p.locator('[data-flag-card]').count(),278,lang);
   assert.equal(await p.locator('[data-flag-group]').count(),8,lang);
   assert.equal(await p.locator('#flags-europe #flag-fr').count(),1,lang);
   assert.equal(await p.locator('#flags-north-america #flag-ca').count(),1,lang);
   assert.equal(await p.locator('#flags-antarctica #flag-aq').count(),1,lang);
   assert.equal(await p.locator('#flags-international #flag-un').count(),1,lang);
   const flags=p.locator('#flag-fr .flag-samples img');
   const metrics=()=>flags.evaluateAll(nodes=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height,radius:getComputedStyle(n).borderRadius,clip:getComputedStyle(n).clipPath})));
   assert.equal(await p.locator('#flag-size').inputValue(),'24',lang);
   for(const size of [16,20,24,32,40]){
    await p.locator('#flag-size').selectOption(String(size));
    const [rect,square]=await metrics();
    assert.ok(Math.abs(rect.height-size)<1&&Math.abs(rect.width-size*4/3)<1,lang+' '+JSON.stringify(rect));
    assert.ok(Math.abs(square.height-size)<1&&Math.abs(square.width-size)<1,lang+' '+JSON.stringify(square));
    assert.equal(rect.radius,'0px',lang);
   }
   for(const radius of ['es-rounded-sm','es-rounded-md','es-rounded-lg','es-rounded-pill']){
    await p.locator('#flag-radius').selectOption(radius);
    assert.ok(parseFloat((await metrics())[0].radius)>0,lang);
    assert.equal((await metrics())[1].radius,'0px',lang);
   }
   await p.locator('#flag-radius').selectOption('es-rounded-sm');
   for(const shape of ['es-rounded-sm','es-rounded-md','es-rounded-lg','es-rounded-circle','es-shape-hexagon','es-shape-diamond','es-shape-pentagon','es-shape-shield','es-shape-octagon']){
    await p.locator('#flag-shape').selectOption(shape);
    const [rect,square]=await metrics();
    assert.equal(rect.radius,'4px',lang);
    assert.ok(Math.abs(square.width-40)<1&&Math.abs(square.height-40)<1,lang);
    if(shape.startsWith('es-shape'))assert.match(square.clip,/polygon/,lang);
    else assert.ok(parseFloat(square.radius)>0,lang);
    if(shape==='es-rounded-circle')assert.equal(square.radius,'50%',lang);
    assert.ok((await p.locator('#flag-image-fr').textContent()).includes(shape),lang);
    assert.ok((await p.locator('#flag-classes-fr').textContent()).includes(shape),lang);
   }
   await p.locator('#flag-fr details summary').click();
   const label=await p.locator('#flag-fr [data-flag-name]').textContent();
   const image=await p.locator('#flag-image-fr').textContent(),classes=await p.locator('#flag-classes-fr').textContent();
   assert.ok(image.includes('4x3/fr.svg')&&image.includes('1x1/fr.svg')&&image.includes(label)&&image.includes('40px')&&image.includes('es-rounded-sm')&&image.includes('es-shape-octagon'),lang);
   assert.ok(classes.includes('es-flag es-flag-fr')&&classes.includes('es-flag--square')&&classes.includes(label)&&classes.includes('40px')&&classes.includes('es-rounded-sm')&&classes.includes('es-shape-octagon'),lang);
   await p.locator('[data-doc-copy="flag-classes-fr"]').click();
   await p.waitForFunction(()=>document.querySelector('[data-doc-copy="flag-classes-fr"]').nextElementSibling.textContent.trim().length>0);
   await p.locator('#flag-radius').selectOption('');
   await p.locator('#flag-shape').selectOption('');
   assert.doesNotMatch(await p.locator('#flag-classes-fr').textContent(),/es-rounded|es-shape/,lang);
   assert.equal((await metrics())[1].clip,'none',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
  await p.goto(origin+'flags.html');
  await p.evaluate(()=>{let a=document.createElement('span');a.className='es-flag es-flag-fr';a.style.fontSize='24px';a.id='flag-class-test';document.querySelector('main').append(a);});
  const a=p.locator('#flag-class-test');
  assert.equal(await a.evaluate(e=>getComputedStyle(e).borderRadius),'0px');
  await a.evaluate(e=>e.classList.add('es-rounded-md'));
  assert.ok(parseFloat(await a.evaluate(e=>getComputedStyle(e).borderRadius))>0);
  assert.match(await a.evaluate(e=>getComputedStyle(e).backgroundImage),/4x3\/fr\.svg/);
 }finally{await p.close();}
});

test('icon catalogue offers five exact dimensions in every locale without changing search',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'icons.html');
   const control=p.locator('#icon-size');
   assert.equal(await control.inputValue(),'24',lang);
   assert.deepEqual(await control.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value)),['16','20','24','32','40'],lang);
   await p.locator('#icon-query').fill('info');
   const icons=p.locator('[data-icon-name=info] svg');
   assert.equal(await icons.count(),2,lang);
   for(const size of [16,20,24,32,40]){
    await control.selectOption(String(size));
    const metrics=await icons.evaluateAll(nodes=>nodes.map(n=>[n.getBoundingClientRect().width,n.getBoundingClientRect().height]));
    assert.ok(metrics.every(([w,h])=>Math.abs(w-size)<.5&&Math.abs(h-size)<.5),lang+' '+JSON.stringify(metrics));
   }
   await p.locator('#icon-query').fill('');
   assert.equal(await p.locator('[data-icon-name]:visible').count(),1051,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('five sizes are available with working native form controls and exact code in all locales',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'forms-advanced.html');
   for(const id of ['control-sizes','advanced-control-sizes']){
    const preview=p.locator('[data-doc-preview="'+id+'"]');
    assert.equal(await preview.locator('fieldset').count(),5,lang);
    const heights=await preview.locator('fieldset > .es-field:first-of-type .es-input').evaluateAll(nodes=>nodes.map(n=>parseFloat(getComputedStyle(n).minBlockSize)));
    assert.equal(heights.length,5,lang);
    assert.ok(heights.every((v,i)=>!i||v>heights[i-1]),lang+' '+heights);
    assert.equal(await p.locator('#source-'+id).count(),1,lang);
   }
   const input=p.locator('#size-input-xs');await input.fill('Test');assert.equal(await input.inputValue(),'Test');
   const pass=p.locator('#size-password-xl');await pass.fill('test');
   await p.locator('#advanced-control-sizes .es-control--xl [data-es-password-toggle]').click();
   assert.equal(await pass.getAttribute('type'),'text',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('declarative toggler works in the seven localized guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'toggler.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),4,lang);
   await p.locator('#toggle-class [data-es-toggler]').click();
   assert.equal(await p.locator('#toggle-card.es-rounded-pill').count(),1,lang);
   await p.locator('#toggle-attribute [data-es-toggler]').first().click();
   assert.equal(await p.locator('#toggle-content').getAttribute('hidden'),'',lang);
   await p.locator('#toggle-attribute [data-es-toggler]').first().click();
   assert.equal(await p.locator('#toggle-content').getAttribute('hidden'),null,lang);
   await p.locator('#toggle-safety [data-es-toggler]').click();
   assert.equal(await p.locator('#toggle-disabled').isDisabled(),true,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('overflow navigation retains every link in the seven localized guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'nav-overflow.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),4,lang);
   const basic=p.locator('#overflow-basic [data-es-nav-overflow]');
   assert.equal(await basic.locator('[data-es-overflow-list] > li:not([data-es-overflow-more]),[data-es-overflow-menu] > li').count(),5,lang);
   const fixed=p.locator('#overflow-fixed [data-es-nav-overflow]');
   await fixed.locator('summary').click();
   assert.equal(await fixed.locator('[data-es-overflow-menu] > li').count(),5,lang);
   const box=await fixed.locator('[data-es-overflow-menu]').boundingBox();
   assert.ok(box.x>=-1&&box.x+box.width<=321,lang);
   await p.keyboard.press('Escape');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('combobox search, free entry and five sizes work in the seven localized guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'combobox.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),5,lang);
   const single=p.locator('#combobox-single [data-es-combobox]'),input=single.getByRole('combobox');
   await input.fill('Deutsch');await input.press('Enter');
   assert.equal(await single.locator('select').inputValue(),'de',lang);
   const free=p.locator('#combobox-free [data-es-combobox]'),entry=free.getByRole('combobox');
   await entry.fill('Kiwi');await entry.press('Enter');
   assert.equal(await free.locator('select option[value=Kiwi]').evaluate(e=>e.selected),true,lang);
   await entry.press('Escape');
   const heights=await p.locator('#combobox-sizes [data-es-combobox-input]').evaluateAll(nodes=>nodes.map(n=>parseFloat(getComputedStyle(n).minBlockSize)));
   assert.equal(heights.length,5,lang);assert.ok(heights.every((v,i)=>!i||v>heights[i-1]),lang+' '+heights);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('date picker supports native values, ranges and multiple dates in every locale',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'datepicker.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),5,lang);
   const one=p.locator('#datepicker-single [data-es-datepicker]');
   await one.locator('[data-es-datepicker-toggle]').click();
   await one.locator('[data-es-datepicker-day="2026-12-12"]').click();
   assert.equal(await one.locator('[data-es-datepicker-start]').inputValue(),'2026-12-12',lang);
   const range=p.locator('#datepicker-range [data-es-datepicker]');
   await range.locator('[data-es-datepicker-toggle]').click();
   assert.equal(await range.locator('table').count(),2,lang);
   await range.locator('[data-es-datepicker-day="2026-12-14"]').click();
   await range.locator('[data-es-datepicker-day="2026-12-18"]').click();
   assert.equal(await range.locator('[data-es-datepicker-end]').inputValue(),'2026-12-18',lang);
   const multi=p.locator('#datepicker-multiple [data-es-datepicker]');
   await multi.locator('[data-es-datepicker-toggle]').click();
   await multi.locator('[data-es-datepicker-day="2026-12-11"]').click();
   assert.equal(await multi.locator('textarea').inputValue(),'2026-12-10\n2026-12-11',lang);
   await p.keyboard.press('Escape');
   assert.equal(await p.locator('#datepicker-inline table').count(),3,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('additional card and adorned field variants render in every locale',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'cards.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),16,lang);
   assert.equal(await p.locator('#card-overlay .es-card__overlay').count(),1,lang);
   assert.equal(await p.locator('#card-joined .es-card').count(),3,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   await p.goto(prefix+'forms-advanced.html');
   await p.locator('#adorn-search').fill('Test');
   assert.equal(await p.locator('#adorn-search').inputValue(),'Test',lang);
   await p.locator('#form-adorn-action [data-es-password-toggle]').click();
   assert.equal(await p.locator('#adorn-password').getAttribute('type'),'text',lang);
   assert.equal(await p.locator('#form-adorn-sizes .es-field-adorn').count(),5,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('new presentation utilities and helpers have localized working examples',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'utilities.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),20,lang);
   assert.equal(await p.locator('#util-colors .es-border-2').evaluate(e=>getComputedStyle(e).borderTopWidth),'2px',lang);
   assert.equal(await p.locator('#util-grid-extended .es-container-query').evaluate(e=>getComputedStyle(e).containerType),'inline-size',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   await p.goto(prefix+'helpers.html');
   const lift=p.locator('#helper-lift .es-hover-lift');
   await lift.focus();
   await p.waitForTimeout(220);
   assert.notEqual(await lift.evaluate(e=>getComputedStyle(e).translate),'none',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('component variants and external collapse work across the seven localized guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'collapse.html');
   assert.equal(await p.locator('[data-doc-preview]').count(),3,lang);
   const button=p.locator('#collapse-vertical [data-es-toggler]');
   await button.click();assert.equal(await button.getAttribute('aria-expanded'),'true',lang);
   await button.click();assert.equal(await button.getAttribute('aria-expanded'),'false',lang);
   await p.locator('#collapse-multiple a[data-es-toggler]').click();assert.ok(await p.locator('#collapse-first').isVisible(),lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   await p.goto(prefix+'accordions.html');
   await p.locator('#accordion-all [data-es-toggler-action=on]').click();
   assert.equal(await p.locator('#accordion-actions details[open]').count(),2,lang);
   await p.locator('#accordion-all [data-es-toggler-action=off]').click();
   assert.equal(await p.locator('#accordion-actions details[open]').count(),0,lang);
   await p.goto(prefix+'lists.html');
   assert.equal(await p.locator('#avatar-status .es-avatar-status').count(),3,lang);
   await p.goto(prefix+'buttons.html');
   assert.equal(await p.locator('[data-doc-preview=button-direct-sizes] button').count(),5,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});

test('dialog drawer and presentation variants work in all seven guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'dialogs.html');
   await p.locator('#dialog-static [data-es-dialog-open]').click();await p.keyboard.press('Escape');
   assert.ok(await p.locator('#dialog-static-demo').isVisible(),lang);
   await p.locator('#dialog-static-demo form button').click();
   await p.locator('#dialog-nonmodal [data-es-dialog-open]').click();
   assert.ok(await p.locator('#dialog-nonmodal-demo').evaluate(e=>e.open&&!e.matches(':modal')),lang);
   await p.locator('#dialog-nonmodal-demo form button').click();
   await p.goto(prefix+'drawers.html');await p.locator('#drawer-static-sheet [data-es-drawer-open]').click();await p.keyboard.press('Escape');
   assert.ok(await p.locator('#drawer-sheet-demo').isVisible(),lang);await p.locator('#drawer-sheet-demo form button').click();
   await p.goto(prefix+'progress.html');assert.equal(await p.locator('#progress-stacked [role=progressbar]').count(),2,lang);
   await p.goto(prefix+'lists.html');await p.locator('#list-horizontal input').first().check();assert.ok(await p.locator('#list-horizontal input').first().isChecked(),lang);
   await p.goto(prefix+'loading.html');assert.equal(await p.locator('#spinner-growing .es-spinner--grow').count(),3,lang);assert.equal(await p.locator('#spinner-growing .es-spinner--grow').first().evaluate(e=>getComputedStyle(e).animationName),'none',lang);
   await p.goto(prefix+'navigation.html');assert.equal(await p.locator('#breadcrumb-custom .es-breadcrumb').count(),2,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});


test('multi slide, peek, fade and interval carousels are copyable and functional in all seven guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'media.html');
   const group=p.locator('#carousel-group-demo');
   assert.equal(await group.locator('[data-es-carousel-active]').count(),2,lang);
   await group.locator('[data-es-carousel-next]').click();
   assert.equal(await group.locator('[aria-current=true]').getAttribute('data-es-carousel-go'),'1',lang);
   assert.equal(await p.locator('#carousel-peek-demo [data-es-carousel-partial][inert]').count(),1,lang);
   await p.locator('#carousel-fade-demo [data-es-carousel-prev]').click();
   assert.equal(await p.locator('#carousel-fade-demo [aria-current=true]').getAttribute('data-es-carousel-go'),'3',lang);
   assert.equal(await p.locator('#carousel-interval-demo [data-es-carousel-interval]').count(),4,lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   for(const id of ['carousel-multiple','carousel-peek','carousel-fade','carousel-intervals']){
    const matches=await p.locator('[data-doc-preview="'+id+'"]').evaluate(preview=>{
     EnderStyle.carousel.init(preview.querySelector('[data-es-carousel]'))();
     const t=document.createElement('template');t.innerHTML=document.getElementById('source-'+preview.dataset.docPreview).textContent;
     const actual=preview.querySelector('[data-es-carousel]'),expected=t.content.querySelector('[data-es-carousel]');
     // Restoring controller-owned style properties may leave an empty style attribute.
     for(const el of actual.querySelectorAll('[style=""]'))el.removeAttribute('style');
     if(actual.getAttribute('style')==='')actual.removeAttribute('style');
     // Auto-generated site-search anchors are documentation metadata, not component markup.
     for(const el of actual.querySelectorAll('h3[id^=es-search-]'))el.removeAttribute('id');
     return actual.isEqualNode(expected)?null:{actual:actual.outerHTML,expected:expected.outerHTML};
    });
    assert.equal(matches,null,lang+' '+id);
   }
  }
 }finally{await p.close();}
});


test('dropdown closure modes, placed and modal toasts, stepper and tabs work in seven localized guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'dropdown.html');
   const menu=p.locator('#dropdown-autoclose-inside');await menu.locator('summary').click();await menu.locator('.es-dropdown__item').first().click();
   assert.equal(await menu.evaluate(e=>e.open),false,lang);
   assert.ok(await menu.locator('summary').evaluate(e=>e===document.activeElement),lang);
   await p.goto(prefix+'notifications.html');assert.equal(await p.locator('main .doc-card').count(),14,lang);
   await p.locator('[data-es-toast-show=toast-middle-center]').click();
   assert.ok(await p.locator('#toast-middle-center').isVisible(),lang);await p.locator('#toast-middle-center [data-es-toast-close]').click();
   await p.locator('[data-es-dialog-open=toast-modal-demo]').click();
   await p.locator('[data-es-toast-show=toast-dialog-local]').click();
   assert.ok(await p.locator('#toast-modal-demo #toast-dialog-local').isVisible(),lang);
   await p.locator('#toast-dialog-local [data-es-toast-close]').click();await p.locator('#toast-modal-demo form button').click();
   await p.goto(prefix+'forms-advanced.html');
   const step=p.locator('#stepper-scroll-demo');await step.locator('[data-es-step-next]').click();
   assert.equal(await step.locator('[aria-current=step]').count(),1,lang);
   await p.goto(prefix+'tabs.html');
   const tabs=p.locator('#tabs-scroll-fade');await tabs.locator('[data-es-tab]').first().focus();await p.keyboard.press('End');
   assert.equal(await tabs.locator('[aria-selected=true]').getAttribute('href'),'#tabs-scroll-4',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
  }
 }finally{await p.close();}
});


test('overlay options and Vite and Parcel guides are localized and copyable in all seven languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'overlays.html');
   await p.locator('#tip-boundary-frame [data-es-tooltip-target]').focus();
   assert.ok(await p.locator('#tip-boundary-text').isVisible(),lang);await p.keyboard.press('Escape');
   await p.locator('[data-es-popover][popovertarget=pop-manual-demo]').click();
   await p.mouse.click(1,1);assert.ok(await p.locator('#pop-manual-demo').isVisible(),lang);
   await p.locator('#pop-manual-demo button[popovertargetaction=hide]').click();
   for(const [name,regex,code] of [['vite',/vite@8\.4\.6/,'#guide-code-1'],['parcel',/parcel@2\.16\.4/,'#guide-code-2']]){
    await p.goto(prefix+name+'.html');
    assert.match(await p.locator('#guide-code-0').textContent(),regex,lang);
    assert.match(await p.locator(code).textContent(),/Dropdown\.mjs/,lang);
    const nav=p.locator('.es-doc-sidebar a[href="'+name+'.html"]');assert.equal(await nav.getAttribute('aria-current'),'page',lang);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   }
   assert.match(await p.locator('#guide-code-0').textContent(),/overrides\.@lezer\/lr=1\.4\.2/,lang);
  }
 }finally{await p.close();}
});


test('two visual families and local overrides work in all seven guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   const prefix=origin+(lang==='fr'?'':lang+'/');
   await p.goto(prefix+'styles.html');
   assert.equal(await p.locator('main [data-doc-preview]').count(),3,lang);
   const get=(id,selector)=>p.locator('#'+id+' '+selector).first().evaluate(e=>{const s=getComputedStyle(e);return {shadow:s.boxShadow,background:s.backgroundColor,color:s.color};});
   const classic=await get('visual-classic','.es-toast'),raised=await get('visual-3d','.es-toast');
   assert.notEqual(classic.shadow,'none',lang);assert.match(raised.shadow,/inset/,lang);
   assert.equal(classic.background,raised.background,lang);assert.equal(classic.color,raised.color,lang);
   assert.match((await get('visual-mixed','.es-style--3d')).shadow,/inset/,lang);
   assert.equal((await get('visual-mixed','.es-button:not(.es-style--3d)')).shadow,'none',lang);
   const nav=p.locator('.es-doc-sidebar a[href="styles.html"]');assert.equal(await nav.getAttribute('aria-current'),'page',lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   const native=await p.locator('#style-3d .doc-preview').evaluate(preview=>{
    const temp=document.createElement('template');temp.innerHTML=document.getElementById('source-style-3d').textContent;
    const clone=preview.firstElementChild.cloneNode(true);
    for(const node of clone.querySelectorAll('h3[id^=es-search-]'))node.removeAttribute('id');
    return clone.isEqualNode(temp.content.firstElementChild);
   });
   assert.ok(native,lang+' exact copied markup');
   await p.goto(prefix+'scss-guide.html');
   const code=p.locator('code').filter({hasText:'$config-visual-default-style'}).first();
   assert.match(await code.textContent(),/\$config-theme-ender-overrides/,lang);
  }
 }finally{await p.close();}
});

test('Sass palette lists compiled colors and accessible contrasts in every locale',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  for(const lang of ['fr','en','es','pt','it','ja','de']){
   await p.goto(origin+(lang==='fr'?'':lang+'/')+'colors.html');
   assert.equal(await p.locator('[data-palette-token]').count(),260,lang);
   assert.equal(await p.locator('.doc-palette-family').count(),20,lang);
   const results=await p.locator('[data-palette-token]').evaluateAll(nodes=>{
    const rgb=value=>(value.match(/\d+(?:\.\d+)?/g)||[]).slice(0,3).map(Number);
    const lum=values=>values.reduce((sum,c,i)=>{const x=c/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);
    return nodes.map(n=>{const style=getComputedStyle(n),v=rgb(style.backgroundColor),fg=rgb(style.color),a=lum(v),b=lum(fg);const expected='#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('').toUpperCase();return {token:n.dataset.paletteToken,hex:expected,match:n.textContent.includes(expected),ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});
   });
   assert.ok(results.every(r=>r.match&&r.ratio>=4.5),lang);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),lang);
   assert.equal(await p.locator('.doc-preview').count(),8,lang);
  }
  await p.setViewportSize({width:1440,height:1000});await p.goto(origin+'colors.html');
  await p.locator('#sass-palette').scrollIntoViewIfNeeded();
  await p.screenshot({path:'Historique/Recettes-PostAlpha2/0273-palette.png'});
 }finally{await p.close();}
});
