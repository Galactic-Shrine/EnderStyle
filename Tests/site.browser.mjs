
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
      const available=await p.locator('[data-channel][data-status="available"]').count();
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
  await p.goto(origin+'/');await p.locator('#doc-shell-navbar a[href="docs.html"]').click();assert.match(p.url(),/docs\.html$/);assert.equal(await p.locator('main [data-doc-index-category]').count(),9);assert.ok(await p.locator('main .es-doc-local-search').evaluate(e=>e.nextElementSibling?.classList.contains('es-doc-index-grid') && e.getBoundingClientRect().bottom<=e.nextElementSibling.getBoundingClientRect().top));assert.equal(await p.locator('main [data-doc-index-category] a').count(),48);await p.locator('main a[href="installation.html"]').click();assert.match(p.url(),/installation\.html$/);
  const side=p.locator('.es-doc-sidebar');
  const start=side.locator('section').filter({has:p.getByRole('heading',{name:'Démarrage',exact:true})});
  assert.deepEqual(await start.locator('a').allTextContents(),['Installation','À propos','Variables CSS','JavaScript','Navigateurs et appareils','Accessibilité']);
  const guides=side.locator('section').filter({has:p.getByRole('heading',{name:'Guides',exact:true})});
  assert.deepEqual(await guides.locator('a').allTextContents(),['Quick start','npm','Composer','Webpack','Import maps','Migration']);
  assert.deepEqual(await side.locator('section > details.es-doc-nav-group > summary').allTextContents(),['Démarrage', 'Guides', 'Personnalisation', 'Mise en page', 'Contenu', 'Formulaires', 'Composants', 'Assistants', 'Utilitaires']);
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
  const data=await p.evaluate(()=>globalThis.EnderDocSearchIndex);assert.equal(new Set(data.map(r=>r.href)).size,pages.length);assert.equal(data.filter(r=>r.flagCode).length,278);assert.ok(!data.some(r=>['odyssey.html','navbar-edges.html','catalogue.html','controls.html','interactions.html','components.html'].includes(r.href)));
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

test('advanced components are linked, searchable and interactive in both languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900}});try{
  await p.goto(origin+'/EnderStyle/docs.html');await p.locator('main a[href="notifications.html"]').click();
  assert.equal(await p.locator('main h1').textContent(),'Notifications');assert.equal(await p.locator('main .doc-card').count(),10);
  await p.locator('[data-es-toast-show=example-toast]').click();assert.ok(await p.locator('#example-toast').isVisible());await p.locator('#example-toast [data-es-toast-close]').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(origin+'/EnderStyle/en/forms-advanced.html');assert.equal(await p.locator('main h1').textContent(),'Forms');assert.equal(await p.locator('main .doc-card').count(),10);
  const en=await p.evaluate(()=>globalThis.EnderDocSearchIndex);assert.ok(en.some(r=>r.href==='forms-advanced.html'&&r.title==='Forms' && en.some(x=>x.href==='accordions.html')));
 }finally{await p.close();}
});

test('former advanced controls are present in their thematic public pages',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900}});try{
  await p.goto(origin+'/EnderStyle/buttons.html');
  for(const id of ['joined','vertical','toolbar']){assert.equal(await p.locator('#'+id+' .doc-preview').count(),1);}
  await p.goto(origin+'/EnderStyle/forms-advanced.html');
  for(const id of ['segmented','input-groups','preferences','native-validation']){assert.equal(await p.locator('#'+id+' .doc-preview').count(),1);}
  await p.locator('#volume').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('#volume-value').textContent(),'55%');
  assert.equal(await p.locator('.es-doc-sidebar a[href="controls.html"]').count(),0);
 }finally{await p.close();}
});

test('separated component pages expose their demos, including all pagination variants',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
 const expected={'tabs.html':9,'navigation.html':10,'progress.html':6,'pagination.html':21,'cards.html':9,'badges.html':9,'typography.html':7,'prose.html':1,'images.html':3,'tables.html':4,'dialogs.html':1,'helpers.html':1,'themes.html':2,'floating-labels.html':4,'chips.html':4,'password.html':3,'alerts.html':23,'notifications.html':10,'sidebar.html':7,'drawers.html':6};
 for(const [name,count] of Object.entries(expected)){
  await p.goto(origin+'/EnderStyle/'+name);assert.equal(await p.locator('main .doc-card').count(),count);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await p.goto(origin+'/EnderStyle/pagination.html');assert.equal(await p.locator('main .es-pagination--joined').count(),3);assert.ok(await p.locator('#pagination-arrows a span').evaluateAll(elements=>elements.every(e=>getComputedStyle(e).borderTopWidth==='0px')));assert.equal(await p.locator('main .es-pagination__ellipsis').count(),6);assert.equal(await p.locator('main .es-pagination--ghost [aria-current=page]').count(),3);
 for(const [id,arrows,words,numbered] of [["pagination-standard-arrows",2,false,true],["pagination-standard-icon-text",2,true,true],["pagination",0,true,true],["pagination-compact-arrows",2,false,true],["pagination-compact-icon-text",2,true,true],["pagination-compact",0,true,true],["pagination-arrows",2,false,false],["pagination-simple-icon-text",2,true,false],["pagination-simple-text",0,true,false],["pagination-joined-arrows",2,false,true],["pagination-joined-icon-text",2,true,true],["pagination-joined",0,true,true],["pagination-pill",2,false,true],["pagination-pill-icon-text",2,true,true],["pagination-pill-text",0,true,true],["pagination-ghost",2,false,true],["pagination-ghost-icon-text",2,true,true],["pagination-ghost-text",0,true,true],["pagination-long-arrows",2,false,true],["pagination-long-icon-text",2,true,true],["pagination-long",0,true,true]]){const nav=p.locator('#'+id+' .doc-preview nav');const items=nav.locator('li');assert.equal(await nav.locator('li > :is(a,span) > span[aria-hidden=true]').count(),arrows);assert.equal(await items.first().textContent().then(t=>t.includes('Précédent')),words);assert.equal(await items.last().textContent().then(t=>t.includes('Suivant')),words);assert.equal(await nav.locator('[aria-current=page]').count(),numbered?1:0);assert.ok(await nav.locator('li > :is(a,span) > span[aria-hidden=true]').evaluateAll(elements=>elements.every(e=>getComputedStyle(e).borderTopWidth==='0px')));if(id.startsWith('pagination-pill'))assert.ok(await nav.locator('a').first().evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>20));}
 await p.goto(origin+'/EnderStyle/alerts.html');assert.ok(await p.locator('#dismissible-alert').isVisible());assert.equal(await p.locator('#alerts .es-alert').count(),1);
 await p.goto(origin+'/EnderStyle/forms-advanced.html');assert.equal(await p.locator('#profile-email').count(),1);assert.equal(await p.locator('#email').count(),1);
 }finally{await p.close();}
});


test('typographic sizes are scalable, configurable and responsive',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(origin+'/EnderStyle/typography.html');
  const sizes=await p.locator('#type-sizes .doc-preview .es-flex > div').evaluateAll(elements=>elements.map(e=>parseFloat(getComputedStyle(e).fontSize)));
  assert.deepEqual(sizes,[9,11,13,15,17,19,22,28,36,44]);
  const responsive=p.locator('#type-responsive-sizes .doc-preview p');
  const mobile=await responsive.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
  await p.setViewportSize({width:800,height:900});
  const tablet=await responsive.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));assert.ok(tablet>mobile);
  await p.setViewportSize({width:1280,height:900});
  assert.ok(await responsive.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))>tablet);
  await p.locator('#type-sizes .doc-preview').evaluate(e=>e.style.setProperty('--Es-Font-Size-xxl','2rem'));
  assert.equal(await p.locator('#type-sizes .es-text-xxl').evaluate(e=>getComputedStyle(e).fontSize),'32px');
 }finally{await p.close();}
});

test('floating labels preserve native input focus, values and semantics',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(origin+'/EnderStyle/floating-labels.html');
  const input=p.getByLabel('Nom complet'),label=p.locator('label[for=floating-name]');
  const size=()=>label.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
  const resting=await size();await input.focus();await p.waitForTimeout(200);assert.ok(await size()<resting);
  await input.fill('Ender');await p.locator('#floating-email').focus();await p.waitForTimeout(200);assert.ok(await size()<resting);
  await input.fill('');await p.locator('#floating-email').focus();await p.waitForTimeout(200);assert.equal(await size(),resting);
  assert.ok(await p.getByLabel('Champ désactivé').isDisabled());assert.equal(await p.getByRole('combobox',{name:'Langue'}).inputValue(),'Français');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('public chips and password pages expose accessible native interactions',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(origin+'/EnderStyle/chips.html');
  await p.getByRole('checkbox',{name:'SCSS'}).check();assert.ok(await p.getByRole('checkbox',{name:'SCSS'}).isChecked());
  const remove=p.getByRole('button',{name:'Retirer JavaScript'});await remove.focus();await p.keyboard.press('Enter');assert.equal(await remove.count(),0);assert.equal(await p.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Retirer SCSS');
  await p.goto(origin+'/EnderStyle/password.html');const input=p.locator('#pwd-toggle');await input.fill('Sample123!');await p.locator('#password-toggle [data-es-password-toggle]').click();assert.equal(await input.getAttribute('type'),'text');assert.equal(await input.inputValue(),'Sample123!');await p.locator('#password-toggle [data-es-password-toggle]').click();assert.equal(await input.getAttribute('type'),'password');
  const strength=p.locator('#pwd-strength');await strength.fill('abc');const weak=await p.locator('#password-strength meter').evaluate(e=>e.value);await strength.fill('Longer example text 123!');assert.ok(await p.locator('#password-strength meter').evaluate(e=>e.value)>weak);
  const reset=p.locator('#pwd-reset');await reset.fill('Example123!');await p.locator('#password-reset [data-es-password-toggle]').click();await p.locator('#password-reset [type=reset]').click();assert.equal(await reset.getAttribute('type'),'password');assert.equal(await reset.inputValue(),'');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('Composer guide is localized and links to the correct package installation',async()=>{
 const p=await f.browser.newPage();try{
  for(const lang of ['','en/','es/','pt/']){
   await p.goto(origin+'/EnderStyle/'+lang+'docs.html');await p.locator('main a[href="composer.html"]').click();
   assert.match(p.url(),/composer\.html$/);assert.equal(await p.locator('main h1').textContent(),'Composer');
   assert.match(await p.locator('#guide-code-0').textContent(),/composer require galactic-shrine\/ender-style:1\.0\.0-alpha\.2/);
   assert.match(await p.locator('#guide-code-3').textContent(),/enderstyle\/Css\/EnderStyle.min.css/);
  }
 }finally{await p.close();}
});

test('Webpack and migration guides are accessible in all four languages',async()=>{
 const p=await f.browser.newPage();try{
  for(const lang of ['','en/','es/','pt/']){
   await p.goto(origin+'/EnderStyle/'+lang+'docs.html');await p.locator('main a[href="webpack.html"]').click();
   assert.match(await p.locator('#guide-code-1').textContent(),/Dropdown\.mjs/);
   assert.match(await p.locator('#guide-code-2').textContent(),/css\/global/);
   await p.locator('.es-doc-sidebar a[href="migration.html"]').click();
   assert.match(p.url(),/migration\.html$/);assert.equal(await p.locator('main .doc-card').count(),4);
  }
 }finally{await p.close();}
});

test('progression styles keep native values and respect reduced motion',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});try{
  await p.goto(origin+'/EnderStyle/progress.html');
  assert.equal(await p.locator('#progress-color-success').evaluate(e=>e.position),1);
  const height=id=>p.locator('#'+id).evaluate(e=>e.getBoundingClientRect().height);
  assert.ok(await height('progress-size-sm')<await height('progress-size-md'));assert.ok(await height('progress-size-md')<await height('progress-size-lg'));
  assert.equal(await p.locator('#progress-shape-square').evaluate(e=>getComputedStyle(e).borderRadius),'0px');
  assert.notEqual(await p.locator('#progress-color-info').evaluate(e=>getComputedStyle(e).color),await p.locator('#progress-color-danger').evaluate(e=>getComputedStyle(e).color));
  const pending=p.locator('#progress-waiting');assert.equal(await pending.evaluate(e=>e.position),-1);assert.equal(await pending.evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('public navigation and tab variants remain usable on mobile and desktop',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(origin+'/EnderStyle/navigation.html');
  assert.equal(await p.locator('main .es-nav').count(),10);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(origin+'/EnderStyle/tabs.html');
  assert.equal(await p.locator('main [data-es-tabs-ready]').count(),9);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const vertical=p.locator('#tabs-vertical [role=tablist]');assert.equal(await vertical.getAttribute('aria-orientation'),'vertical');
  await vertical.getByRole('tab').first().focus();await p.keyboard.press('ArrowDown');assert.equal(await vertical.getByRole('tab').nth(1).getAttribute('aria-selected'),'true');
  await p.setViewportSize({width:1280,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('alerts have distinct contextual appearances and restore focus when dismissed',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(origin+'/EnderStyle/alerts.html');assert.equal(await p.locator('[id^=alerts-filled] .es-alert').count(),4);assert.equal(await p.locator('[id^=alerts-outline] .es-alert').count(),4);assert.ok(await p.locator('main .doc-card').evaluateAll(cards=>cards.every(c=>c.querySelectorAll('.doc-preview .es-alert').length===1)));
  const variants=['#alerts .es-alert','#alerts-outline .es-alert','#alerts-filled .es-alert'];const backgrounds=[];
  for(const selector of variants)backgrounds.push(await p.locator(selector).first().evaluate(e=>getComputedStyle(e).backgroundColor));
  assert.equal(new Set(backgrounds).size,3);
  assert.ok(await p.locator('main .es-alert').evaluateAll(elements=>elements.every(e=>{const s=getComputedStyle(e);return ['Top','Right','Bottom','Left'].every(side=>s['border'+side+'Width']==='1px');})));
  const close=p.getByRole('button',{name:'Fermer l’alerte'});await close.click();assert.equal(await p.locator('#alert-close-example').isVisible(),false);assert.equal(await p.evaluate(()=>document.activeElement.id),'alert-close-show');await p.locator('#alert-close-show').click();assert.ok(await p.locator('#alert-close-example').isVisible());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(origin+'/EnderStyle/notifications.html');assert.equal(await p.locator('main .es-alert').count(),0);
 }finally{await p.close();}
});

test('public sidebar and sliding drawer recipes are separate and work on narrow screens',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(origin+'/EnderStyle/sidebar.html');assert.equal(await p.locator('dialog.es-drawer').count(),0);assert.equal(await p.locator('main .doc-card').count(),7);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(origin+'/EnderStyle/drawers.html');assert.equal(await p.locator('dialog.es-drawer').count(),7);
  const open=p.locator('[data-es-drawer-open=drawer-demo-left]');await open.click();assert.ok(await p.locator('#drawer-demo-left').evaluate(e=>e.open));await p.keyboard.press('Escape');assert.equal(await p.locator('#drawer-demo-left').evaluate(e=>e.open),false);assert.ok(await open.evaluate(e=>document.activeElement===e));
 }finally{await p.close();}
});

test('form dropdown needs no unrelated external action button',async()=>{
 const p=await f.browser.newPage({viewport:{width:1280,height:900}});try{
  await p.goto(origin+'/EnderStyle/dropdown.html');assert.equal(await p.locator('main #outside').count(),0);
  const menu=p.locator('#dropdown-end details.es-dropdown');await menu.locator('summary').click();assert.ok(await menu.evaluate(e=>e.open));
  await p.locator('main h1').click();assert.equal(await menu.evaluate(e=>e.open),false);
 }finally{await p.close();}
});

test('dropdown combines top and bottom directions with left and right alignment',async()=>{
 const p=await f.browser.newPage({viewport:{width:1600,height:1000}});try{
  await p.goto(origin+'/EnderStyle/dropdown.html');
  assert.equal(await p.locator('main .doc-card').count(),11);
  for(const [direction,horizontal] of [['above','left'],['above','right'],['below','left'],['below','right']]){
   const menu=p.locator('#dropdown-'+direction+'-'+horizontal+' details.es-dropdown');
   await menu.evaluate(e=>e.scrollIntoView({block:'center'}));await menu.locator('summary').click();
   await p.waitForFunction(([dir,side])=>document.querySelector('#dropdown-'+dir+'-'+side+' details').dataset.esDropdownPlacement===dir,[direction,horizontal]);
   const bounds=await menu.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector('.es-dropdown__panel').getBoundingClientRect();return {left:a.left,right:a.right,top:a.top,bottom:a.bottom,pLeft:b.left,pRight:b.right,pTop:b.top,pBottom:b.bottom};});
   assert.ok(direction==='above'?bounds.pBottom<=bounds.top:bounds.pTop>=bounds.bottom);
   assert.ok(horizontal==='left'?Math.abs(bounds.pRight-bounds.left)<2:Math.abs(bounds.pLeft-bounds.right)<2);
   await p.keyboard.press('Escape');
  }
  await p.setViewportSize({width:320,height:900});
  const mobile=p.locator('#dropdown-below-right details.es-dropdown');
  await mobile.evaluate(e=>e.scrollIntoView({block:'center'}));await mobile.locator('summary').click();
  await p.waitForFunction(()=>document.querySelector('#dropdown-below-right details').dataset.esDropdownPlacement==='below');
  assert.ok(await mobile.locator('.es-dropdown__panel').evaluate(e=>{const b=e.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1;}));
 }finally{await p.close();}
});

test('shared website navbar maintains transparent controls even when active or hovered',async()=>{
 const p=await f.browser.newPage({viewport:{width:1600,height:950}});try{
  await p.goto(origin+'/EnderStyle/docs.html');
  const nav=p.locator('#doc-shell-navbar');
  const bg=e=>e.evaluate(el=>getComputedStyle(el).backgroundColor);
  const links=nav.locator('.es-navbar__links .es-navbar__link');
  for(const name of ['Clair','Sombre','Ender','Système']){
   await nav.locator('#doc-theme-menu').getByRole('button',{name}).click();
   assert.equal(await bg(nav.locator('#doc-theme-menu [aria-pressed=true]')),'rgba(0, 0, 0, 0)');
   for(const link of await links.all()){await link.hover();assert.equal(await bg(link),'rgba(0, 0, 0, 0)');}
   const lang=nav.locator('.es-site-language-menu summary');await lang.hover();assert.equal(await bg(lang),'rgba(0, 0, 0, 0)');
   const search=nav.locator('[data-es-doc-global-open]');await search.hover();assert.equal(await bg(search),'rgba(0, 0, 0, 0)');
   assert.match(await nav.evaluate(e=>getComputedStyle(e).backdropFilter),/blur\(10px\)/);
  }
  await p.setViewportSize({width:320,height:900});const toggle=nav.locator('[data-es-navbar-toggle]');await toggle.click();assert.equal(await bg(toggle),'rgba(0, 0, 0, 0)');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('expanded CSS grid supports six tiers, auto-fit, independent gutters, nested grids and containers',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{
  await p.goto(origin+'/EnderStyle/grid.html');
  assert.equal(await p.locator('main [data-doc-preview]').count(),16);
  for(const [width,cols,span] of [[320,1,12],[576,2,6],[768,3,4],[1024,3,3],[1280,4,2],[1536,4,6]]){
   await p.setViewportSize({width,height:950});
   assert.equal(await p.locator('#grid-row-responsive .es-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),cols);
   assert.equal(await p.locator('#grid-tiers .es-grid > div').first().evaluate(el=>getComputedStyle(el).gridColumnStart),'span '+span);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
  }
  await p.setViewportSize({width:1800,height:950});
  const auto=p.locator('#grid-auto .es-grid');
  await auto.evaluate(el=>el.style.inlineSize='26rem');
  const rows=()=>auto.evaluate(el=>new Set([...el.children].map(c=>c.getBoundingClientRect().top)).size);
  assert.equal(await rows(),3);
  await auto.evaluate(el=>el.style.inlineSize='13rem');assert.equal(await rows(),6);
  assert.deepEqual(await p.locator('#grid-axis-gap .es-grid').evaluate(el=>[getComputedStyle(el).columnGap,getComputedStyle(el).rowGap]),['4px','24px']);
  assert.equal(await p.locator('#grid-responsive-gap .es-grid').evaluate(el=>getComputedStyle(el).gap),'16px');
  assert.equal(await p.locator('#grid-full .es-grid > div').first().evaluate(el=>getComputedStyle(el).gridColumnEnd),'-1');
  assert.equal(await p.locator('#grid-nested .es-grid .es-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2);
  assert.equal(await p.locator('#grid-container-adaptive .es-container-adaptive').evaluate(el=>getComputedStyle(el).maxInlineSize),'1472px');
  assert.equal(await p.locator('#grid-container-fluid .es-container-fluid').evaluate(el=>getComputedStyle(el).paddingInlineStart),'16px');
 }finally{await p.close();}
});
