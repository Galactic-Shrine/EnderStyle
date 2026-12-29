
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';

const root=fileURLToPath(new URL('../Site/Public/',import.meta.url));
const config=JSON.parse(await readFile(new URL('../Site/site.json',import.meta.url),'utf8'));
const guides=JSON.parse(await readFile(new URL('../Site/pages.json',import.meta.url),'utf8'));
const pages=[...config.pages,...Object.keys(guides)];
const mime={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.mjs':'application/javascript;charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8','.map':'application/json'};
let f,server,origin;
before(async()=>{
  f=await fixture();
  server=createServer(async(req,res)=>{
    try{
      let pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
      if(pathname.startsWith('/EnderStyle/'))pathname=pathname.slice('/EnderStyle'.length);
      if(pathname==='/')pathname='/index.html';
      const path=resolve(root,'.'+pathname);
      if(!path.startsWith(resolve(root)+sep)||!mime[extname(path)])throw Error('Forbidden path');
      const bytes=await readFile(path);
      res.writeHead(200,{'Content-Type':mime[extname(path)]});
      res.end(bytes);
    }catch{if(!res.headersSent)res.writeHead(404);res.end();}
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));origin='http://127.0.0.1:'+server.address().port;
});
after(async()=>{if(server)await new Promise(ok=>server.close(ok));if(f)await f.close();});

test('each public page loads under a GitHub Pages project subpath with no broken resources',async()=>{
  const p=await f.browser.newPage({viewport:{width:1440,height:900}});
  const failures=[];p.on('pageerror',e=>failures.push(e.message));p.on('requestfailed',r=>failures.push(r.url()+' '+r.failure()?.errorText));p.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url());});
  try{
    for(const name of pages){
      const response=await p.goto(origin+'/EnderStyle/'+name,{waitUntil:'networkidle'});
      assert.equal(response.status(),200,name);
      await p.evaluate(()=>document.fonts.ready);
      assert.ok(await p.locator('main').isVisible(),name);
      assert.equal(await p.locator('a[href*="odyssey.html"],a[href*="navbar-edges.html"],a[href*="catalogue.html"],a[href*="Livraisons/"]').count(),0,name);
      if(await p.locator('#doc-shell-navbar').count()){
        assert.match(await p.evaluate(()=>getComputedStyle(document.body).fontFamily),/Shrine Sans/,name);
      }
    }
    assert.deepEqual(failures,[]);
  }finally{await p.close();}
});

test('homepage, search, responsive navbar and native modules work at root and project subpath',async()=>{
  const p=await f.browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];const requests=[];const bad=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));p.on('response',r=>{if(r.status()>=400)bad.push(r.url());});
  try{
    for(const prefix of ['/','/EnderStyle/']){
      await p.goto(origin+prefix);
      assert.ok(await p.getByRole('heading',{level:1,name:/EnderStyle/}).isVisible());
      assert.deepEqual(await p.locator('#doc-shell-navbar .es-navbar__links a').allTextContents(),['Docs','Exemples','Icônes','Drapeaux']);
      assert.equal(await p.locator('#local-download').count(),0);
      const available=await p.locator('[data-channel="github-zip"][data-status="available"]').count();
      assert.equal(await p.locator('[data-status="planned"]').count(),4-available);
      assert.ok(await p.locator('link[rel="icon"]').count());
      assert.equal(await p.locator('.es-site-version-menu summary').count(),1);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.locator('[data-es-doc-global-open]').click();
      await p.locator('#es-doc-global-input').fill('loupe');
      await p.locator('[data-es-doc-results] a[href^="icons.html"]').first().click();
      assert.match(p.url(),/icons\.html/);
      await p.goto(origin+prefix+'examples.html');await p.getByRole('link',{name:'Ouvrir Positionnement Navbar Top'}).click();await p.locator('[data-es-demo-return]').click();assert.match(p.url(),/examples\.html/);
      requests.length=0;await p.goto(origin+prefix+'importmap-exemple.html');await p.locator('#module-dropdown[data-es-dropdown-ready]').waitFor();
      assert.equal(await p.locator('html').getAttribute('data-importmap-ready'),'true');
      assert.deepEqual(requests.filter(u=>u.includes('/Modules/')).map(u=>u.split('/').at(-1)).sort(),['Dropdown.mjs','Theme.mjs']);
      await p.setViewportSize({width:390,height:844});await p.goto(origin+prefix);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.locator('#doc-shell-navbar [data-es-navbar-toggle]').click();assert.ok(await p.locator('#doc-shell-navbar a[href="docs.html"]').first().isVisible());
      await p.setViewportSize({width:1440,height:900});
    }
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  }finally{await p.close();}
});


test('documentation navigation separates four public areas and includes real starting guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(origin+'/');await p.locator('#doc-shell-navbar a[href="docs.html"]').click();assert.match(p.url(),/docs\.html$/);assert.equal(await p.locator('main [data-doc-index-category]').count(),5);assert.ok(await p.locator('main .es-doc-local-search').evaluate(e=>e.nextElementSibling?.classList.contains('es-doc-index-grid') && e.getBoundingClientRect().bottom<=e.nextElementSibling.getBoundingClientRect().top));assert.equal(await p.locator('main [data-doc-index-category] a').count(),28);await p.locator('main a[href="installation.html"]').click();assert.match(p.url(),/installation\.html$/);
  const side=p.locator('.es-doc-sidebar');
  const start=side.locator('section').filter({has:p.getByRole('heading',{name:'Démarrage',exact:true})});
  assert.deepEqual(await start.locator('a').allTextContents(),['Installation','À propos','Variables CSS','JavaScript','Navigateurs et appareils','Accessibilité']);
  const guides=side.locator('section').filter({has:p.getByRole('heading',{name:'Guides',exact:true})});
  assert.deepEqual(await guides.locator('a').allTextContents(),['Quick start','npm','Import maps','Personnalisation SCSS']);
  assert.deepEqual(await side.locator('section > details.es-doc-nav-group > summary').allTextContents(),['Démarrage','Guides','Mise en page','Navigation','Composants']);
  assert.ok(await side.locator('.es-doc-nav-group > summary').evaluateAll(summaries=>summaries.every(summary=>getComputedStyle(summary).display==='flex' && getComputedStyle(summary).alignItems==='center' && getComputedStyle(summary,'::after').content!== 'none' && summary.querySelector('h2').getBoundingClientRect().height<summary.getBoundingClientRect().height)));
  await start.locator('summary').click();assert.equal(await start.locator('details').getAttribute('open'),null);
  assert.equal(await start.locator('a').first().isVisible(),false);assert.equal(await guides.locator('a').first().isVisible(),true);
  await start.locator('summary').click();assert.equal(await start.locator('a').first().isVisible(),true);
  assert.equal(await side.locator('a[href="icons.html"],a[href="flags.html"],a[href="examples.html"]').count(),0);
  await p.locator('#doc-shell-navbar a[href="icons.html"]').click();
  assert.deepEqual(await p.locator('.es-doc-sidebar a').allTextContents(),['Icônes EnderStyle','Marques et technologies']);
  await p.locator('#doc-shell-navbar a[href="flags.html"]').click();
  assert.deepEqual(await p.locator('.es-doc-sidebar a').allTextContents(),['Catalogue des drapeaux']);
  assert.equal(await p.locator('[data-flag-card]').count(),278);
  assert.equal(await p.locator('[data-flag-card] img').count(),556);
  await p.locator('#flag-search').fill('France');
  assert.ok(await p.locator('[data-flag-card=fr]').isVisible());
  assert.ok(!(await p.locator('[data-flag-card=de]').isVisible()));
  assert.match(await p.locator('#flag-result').textContent(),/sur 278/);
  await p.locator('#flag-search').fill('');
  assert.ok(await p.locator('[data-flag-card=de]').isVisible());
 }finally{await p.close();}
});

test('current public search index resolves new guides, icons and all 278 flags',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});try{
  await p.goto(origin+'/EnderStyle/');
  const data=await p.evaluate(()=>globalThis.EnderDocSearchIndex);assert.equal(new Set(data.map(r=>r.href)).size,pages.length);assert.equal(data.filter(r=>r.flagCode).length,278);assert.ok(!data.some(r=>['odyssey.html','navbar-edges.html','catalogue.html'].includes(r.href)));
  await p.keyboard.press('Alt+s');await p.locator('#es-doc-global-input').fill('infobulles et popovers');assert.equal(await p.locator('[data-es-doc-results] a').first().getAttribute('href'),'overlays.html');assert.equal(await p.locator('[data-es-doc-results] a[href^="catalogue.html"]').count(),0);await p.locator('[data-es-doc-results] a').first().click();assert.match(p.url(),/overlays\.html$/);
  await p.locator('[data-es-doc-global-open]').waitFor({state:'visible'});await p.keyboard.press('Alt+s');await p.locator('#es-doc-global-input').fill('France');const france=p.locator('[data-es-doc-results] a[href="flags.html#flag-fr"]');assert.ok(await france.isVisible());assert.match(await france.textContent(),/France/);await france.click();assert.match(p.url(),/flags\.html#flag-fr$/);assert.ok(await p.locator('#flag-fr').isVisible());
  await p.locator('#flag-search').fill('Allemagne');assert.equal(await p.locator('#flag-fr').isVisible(),false);await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('France');await p.locator('[data-es-doc-results] a[href="flags.html#flag-fr"]').click();assert.ok(await p.locator('#flag-fr').isVisible());
  await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('Variables CSS');const guide=p.locator('[data-es-doc-results] a[href="css-variables.html"]').first();assert.ok(await guide.isVisible());await guide.click();assert.match(p.url(),/css-variables\.html$/);
 }finally{await p.close();}
});


test('French and English share document routes, search, attribution and native import maps',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});try{
  await p.goto(origin+'/EnderStyle/docs.html');await p.locator('.es-site-language-menu summary').click();await p.locator('.es-site-language-menu a[hreflang=en]').click();await p.locator('html[lang=en]').waitFor();assert.match(p.url(),/\/en\/docs.html$/);
  await p.locator('main a[href="installation.html"]').click();await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('Tooltips and popovers');assert.equal(await p.locator('[data-es-doc-results] a').first().getAttribute('href'),'overlays.html');await p.locator('[data-es-doc-results] a').first().click();assert.equal(await p.locator('main h1').textContent(),'Tooltips and popovers');
  await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('England');await p.locator('[data-es-doc-results] a[href="flags.html#flag-gb-eng"]').click();assert.match(await p.locator('#flag-gb-eng').textContent(),/England/);
  await p.locator('main a[href="about.html#flags-provenance"]').click();assert.equal(await p.locator('#flags-provenance h2').textContent(),'Flag provenance');assert.match(await p.locator('#flags-license pre').textContent(),/Panayiotis Lipiridis/);
  await p.goto(origin+'/EnderStyle/en/importmap-exemple.html');await p.locator('html[data-importmap-ready=true]').waitFor();
  await p.setViewportSize({width:390,height:844});await p.goto(origin+'/EnderStyle/en/docs.html');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.locator('#doc-shell-navbar [data-es-navbar-toggle]').click();await p.locator('.es-site-language-menu summary').click();await p.locator('.es-site-language-menu a[hreflang=fr]').click();await p.locator('html[lang=fr]').waitFor();assert.match(p.url(),/\/EnderStyle\/docs.html$/);
 }finally{await p.close();}
});
