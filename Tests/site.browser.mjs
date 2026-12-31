
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';
import {sendMedia} from './media-response.mjs';

const root=fileURLToPath(new URL('../Site/Public/',import.meta.url));
const packageVersion=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const config=JSON.parse(await readFile(new URL('../Site/site.json',import.meta.url),'utf8'));
const guides=JSON.parse(await readFile(new URL('../Site/pages.json',import.meta.url),'utf8'));
const pages=[...config.pages,...Object.keys(guides)];
const mime={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.mjs':'application/javascript;charset=utf-8','.json':'application/json;charset=utf-8','.png':'image/png','.webm':'video/webm','.wav':'audio/wav','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8','.map':'application/json'};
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
      if(sendMedia(req,res,bytes,mime[extname(path)]))return;
      res.writeHead(200,{'Content-Type':mime[extname(path)]});
      res.end(bytes);
    }catch{if(!res.headersSent)res.writeHead(404);res.end();}
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));origin='http://127.0.0.1:'+server.address().port;
});
after(async()=>{if(server)await new Promise(ok=>server.close(ok));if(f)await f.close();});

test('each public page loads under a GitHub Pages project subpath with no broken resources',async()=>{
  const p=await f.browser.newPage({viewport:{width:1440,height:900}});
  const cdp=f.browser.browserType().name()==='chromium'?await p.context().newCDPSession(p):null;
  const namedRoles=new Set(['button','link','checkbox','radio','combobox','textbox','spinbutton','slider','switch','tab','menuitem','menuitemcheckbox','menuitemradio','treeitem','searchbox','listbox','scrollbar','dialog','alertdialog','image','meter','progressbar']);
  const failures=[],accessibilityFailures=[],metadataAborts=new Set(),verifiedMedia=new Set();p.on('pageerror',e=>failures.push(e.message));p.on('requestfailed',r=>{
    // Chromium can cancel the remaining byte range once preload=metadata is satisfied.
    if(r.resourceType()==='media'&&r.failure()?.errorText==='net::ERR_ABORTED'&&/\/Assets\/Media\/(orbit\.webm|taps\.wav)$/.test(r.url()))metadataAborts.add(r.url());
    else failures.push(r.url()+' '+r.failure()?.errorText);
  });p.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url());});
  try{
    for(const name of pages){
      const response=await p.goto(origin+'/EnderStyle/'+name,{waitUntil:'networkidle'});
      assert.equal(response.status(),200,name);
      await p.evaluate(()=>document.fonts.ready);
      if(name==='media-players.html'){
        for(const node of await p.locator('main video,main audio').all()){
          await p.waitForFunction(e=>e.readyState>=1||e.error,await node.elementHandle());
          const info=await node.evaluate(e=>({src:e.currentSrc,error:e.error?.message,duration:e.duration}));
          assert.ok(!info.error&&Number.isFinite(info.duration)&&info.duration>0,JSON.stringify(info));verifiedMedia.add(info.src);
        }
      }
      assert.ok(await p.locator('main').isVisible(),name);
      if(cdp){const {nodes}=await cdp.send('Accessibility.getFullAXTree');const unnamed=nodes.filter(n=>!n.ignored&&namedRoles.has(n.role?.value)&&!String(n.name?.value||'').trim());for(const node of unnamed){let detail='';if(node.backendDOMNodeId)try{const {node:dom}=await cdp.send('DOM.describeNode',{backendNodeId:node.backendDOMNodeId});detail=dom.nodeName+' '+JSON.stringify(dom.attributes??[]);}catch{}accessibilityFailures.push(name+' unnamed '+node.role.value+' '+detail);}}
      const references=await p.evaluate(()=>{
        const violations=[];
        for(const e of document.querySelectorAll('main label[for],main [tabindex],main [aria-labelledby],main [aria-describedby],main [aria-controls],main [aria-owns],main [aria-activedescendant],main [aria-hidden=true] :is(button,input,select,textarea,a[href],[tabindex])')){
          if(!e.getClientRects().length||e.closest('[hidden],[inert]'))continue;
          if(e.matches('label[for]')&&!document.getElementById(e.htmlFor))violations.push('label: '+e.htmlFor);
          if(e.tabIndex>0)violations.push('positive tabindex: '+e.outerHTML.slice(0,100));
          if(e.tabIndex>=0&&e.closest('[aria-hidden=true]')&&!e.matches(':disabled'))violations.push('focus inside aria-hidden: '+e.outerHTML.slice(0,100));
          for(const attr of ['aria-labelledby','aria-describedby','aria-controls','aria-owns','aria-activedescendant'])if(e.hasAttribute(attr)){for(const id of e.getAttribute(attr).trim().split(/\s+/))if(id&&!document.getElementById(id))violations.push(attr+': '+id);}
        }return violations;
      });assert.deepEqual(references,[],name+' invalid accessible references');
      assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}),name+' duplicate ID');
      assert.equal(await p.locator('a[href*="odyssey.html"],a[href*="navbar-edges.html"],a[href*="catalogue.html"],a[href*="Livraisons/"]').count(),0,name);
      if(await p.locator('#doc-shell-navbar').count()){
        assert.match(await p.evaluate(()=>getComputedStyle(document.body).fontFamily),/Shrine Sans/,name);
      }
    }
    assert.deepEqual({failures,accessibilityFailures},{failures:[],accessibilityFailures:[]});assert.ok([...metadataAborts].every(url=>verifiedMedia.has(url)),JSON.stringify([...metadataAborts]));
  }finally{await p.close();}
});

test('homepage, search, responsive navbar and native modules work at root and project subpath',async()=>{
  const p=await f.browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];const requests=[];const bad=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));p.on('response',r=>{if(r.status()>=400)bad.push(r.url());});
  try{
    for(const prefix of ['/','/EnderStyle/']){
      await p.goto(origin+prefix);
      assert.ok(await p.getByRole('heading',{level:1,name:/EnderStyle/}).isVisible());
      assert.deepEqual(await p.locator('#doc-shell-navbar .es-navbar__links a').allTextContents(),['Docs','Exemples','Icônes','Drapeaux','Configurateur']);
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


test('documentation navigation separates five public areas and includes real starting guides',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  await p.goto(origin+'/');await p.locator('#doc-shell-navbar a[href="docs.html"]').click();assert.match(p.url(),/docs\.html$/);assert.equal(await p.locator('main [data-doc-index-category]').count(),9);assert.ok(await p.locator('main .es-doc-local-search').evaluate(e=>e.nextElementSibling?.classList.contains('es-doc-index-grid') && e.getBoundingClientRect().bottom<=e.nextElementSibling.getBoundingClientRect().top));const standalone=new Set(['brands.html','construction-exemple.html','configurator.html','docs.html','examples.html','flags.html','icons.html','importmap-exemple.html','index.html','navbar-bottom.html','navbar-top.html','navbar.html']);assert.deepEqual((await p.locator('main [data-doc-index-category] a').evaluateAll(as=>as.map(a=>a.getAttribute('href')))).sort(),pages.filter(x=>!standalone.has(x)).sort());await p.locator('main a[href="installation.html"]').click();assert.match(p.url(),/installation\.html$/);
  const side=p.locator('.es-doc-sidebar');
  const start=side.locator('section').filter({has:p.getByRole('heading',{name:'Démarrage',exact:true})});
  assert.deepEqual(await start.locator('a').allTextContents(),['Installation','À propos','Variables CSS','JavaScript','Navigateurs et appareils','Accessibilité']);
  const guides=side.locator('section').filter({has:p.getByRole('heading',{name:'Guides',exact:true})});
  assert.deepEqual(await guides.locator('a').allTextContents(),['Démarrage rapide','npm','Composer','Webpack','Vite','Parcel','Import maps','Migration']);
  assert.deepEqual(await side.locator('section > details.es-doc-nav-group > summary').allTextContents(),['Démarrage', 'Guides', 'Personnalisation', 'Mise en page', 'Contenu', 'Formulaires', 'Composants', 'Assistants', 'Utilitaires']);
  assert.ok(await side.locator('.es-doc-nav-group > summary').evaluateAll(summaries=>summaries.every(summary=>getComputedStyle(summary).display==='flex' && getComputedStyle(summary).alignItems==='center' && getComputedStyle(summary,'::after').content!== 'none' && summary.querySelector('h2').getBoundingClientRect().height<summary.getBoundingClientRect().height)));
  await start.locator('summary').click();assert.equal(await start.locator('details').getAttribute('open'),null);
  assert.equal(await start.locator('a').first().isVisible(),false);assert.equal(await guides.locator('a').first().isVisible(),true);
  await start.locator('summary').click();assert.equal(await start.locator('a').first().isVisible(),true);
  assert.equal(await side.locator('a[href="icons.html"],a[href="flags.html"],a[href="examples.html"],a[href="configurator.html"]').count(),0);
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
  assert.equal(await p.locator('main h1').textContent(),'Notifications');assert.equal(await p.locator('main .doc-card').count(),14);
  await p.locator('[data-es-toast-show=example-toast]').click();assert.ok(await p.locator('#example-toast').isVisible());await p.locator('#example-toast [data-es-toast-close]').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.goto(origin+'/EnderStyle/en/forms-advanced.html');assert.equal(await p.locator('main h1').textContent(),'Forms');assert.equal(await p.locator('main .doc-card').count(),17);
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
 const expected={'tabs.html':11,'navigation.html':11,'progress.html':7,'pagination.html':24,'cards.html':16,'badges.html':10,'typography.html':7,'prose.html':1,'images.html':3,'tables.html':15,'dialogs.html':15,'helpers.html':8,'themes.html':2,'floating-labels.html':4,'chips.html':4,'password.html':3,'alerts.html':23,'notifications.html':14,'sidebar.html':7,'drawers.html':8,'scrollspy.html':3,'otp.html':6,'utilities.html':20,'composition.html':6,'meters.html':7,'timeline.html':7,'rating.html':6,'trees.html':6,'quantity.html':8,'interval.html':4,'duration.html':7,'temporal.html':8,'calendar.html':4,'tag-input.html':4,'kanban.html':4,'split-panes.html':6,'app-layouts.html':6,'filter.html':5,'stats.html':7,'bulk-selection.html':6,'empty-states.html':7,'clipboard.html':5,'validation-summary.html':5,'inline-edit.html':5,'context-menu.html':5,'keyboard.html':6,'command-palette.html':5,'reorder.html':7,'colors-picker.html':8,'transfer-lists.html':5,'text-fields.html':7,'detail-lists.html':6,'scroll-regions.html':6,'scrollbars.html':8,'image-compare.html':5};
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
   assert.ok((await p.locator('#guide-code-0').textContent()).includes('composer require galactic-shrine/ender-style:'+packageVersion));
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
   assert.match(p.url(),/migration\.html$/);assert.equal(await p.locator('main .doc-card').count(),guides['migration.html'].sections.length);assert.ok((await p.locator('main .doc-card h2').allTextContents()).some(h=>h.includes(packageVersion)));assert.doesNotMatch(await p.locator('main').textContent(),/1\.0\.0-alpha\.[012]\b/);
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
  assert.equal(await p.locator('main [data-es-tabs-ready]').count(),11);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const vertical=p.locator('#tabs-vertical [role=tablist]');assert.equal(await vertical.getAttribute('aria-orientation'),'vertical');
  await vertical.getByRole('tab').first().focus();await p.keyboard.press('ArrowDown');assert.equal(await vertical.getByRole('tab').nth(1).getAttribute('aria-selected'),'true');
  const unavailable=p.locator('#tabs-disabled [role=tab]');assert.equal(await unavailable.count(),3);
  assert.equal(await unavailable.nth(1).getAttribute('aria-disabled'),'true');assert.equal(await unavailable.nth(1).evaluate(e=>getComputedStyle(e).opacity),'0.65');
  await unavailable.first().focus();await p.keyboard.press('ArrowRight');assert.equal(await unavailable.nth(2).getAttribute('aria-selected'),'true');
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
  await p.goto(origin+'/EnderStyle/drawers.html');assert.equal(await p.locator('dialog.es-drawer').count(),9);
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
  assert.equal(await p.locator('main .doc-card').count(),17);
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

test('public scrollspy examples remain independent and usable across all four locales',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{
  for(const lang of ['','en/','es/','pt/']){
   await p.goto(origin+'/EnderStyle/'+lang+'scrollspy.html');assert.equal(await p.locator('main [data-doc-preview]').count(),3);
   const first=p.locator('#scrollspy-horizontal nav'),second=p.locator('#scrollspy-side nav'),third=p.locator('#scrollspy-underline nav');
   assert.equal(await first.locator('[aria-current]').getAttribute('href'),'#spy-horizontal-1');
   await p.locator('#spy-horizontal-region').evaluate(e=>e.scrollTop=e.scrollHeight);await p.waitForFunction(()=>document.querySelector('#scrollspy-horizontal nav [aria-current]')?.getAttribute('href')==='#spy-horizontal-4');
   assert.equal(await second.locator('[aria-current]').getAttribute('href'),'#spy-side-1');assert.equal(await third.locator('[aria-current]').getAttribute('href'),'#spy-underline-1');
   await p.setViewportSize({width:320,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.setViewportSize({width:1440,height:950});
  }
 }finally{await p.close();}
});

test('native one-time code fields preserve zeroes, validate formats, and fit in segmented variants',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/otp.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);
  const field=p.locator('#otp-segmented input'),short=p.locator('#otp-short input'),long=p.locator('#otp-long input');
  assert.equal(await field.getAttribute('autocomplete'),'one-time-code');assert.ok(await field.evaluate(e=>e.labels.length===1));assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}));assert.equal(await field.getAttribute('inputmode'),'numeric');
  await field.fill('012345');assert.equal(await field.inputValue(),'012345');assert.ok(await field.evaluate(e=>e.validity.valid));
  await field.fill('01234');assert.equal(await field.evaluate(e=>e.validity.valid),false);
  await field.fill('0123A4');assert.equal(await field.evaluate(e=>e.validity.valid),false);
  await short.fill('0012');assert.ok(await short.evaluate(e=>e.validity.valid));
  await long.fill('AB12CD34');assert.ok(await long.evaluate(e=>e.validity.valid));assert.ok(await long.evaluate(e=>e.scrollLeft<=1));await long.fill('ab12CD34');assert.equal(await long.evaluate(e=>e.validity.valid),false);
  assert.ok(await p.locator('#otp-disabled input').isDisabled());assert.equal(await p.locator('#otp-error input').getAttribute('aria-invalid'),'true');
  assert.ok(await field.evaluate(e=>getComputedStyle(e).backgroundImage.startsWith('repeating-linear-gradient')));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'otp.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/otp.html');const input=native.locator('#otp-segmented input');await input.fill('007123');assert.equal(await input.inputValue(),'007123');assert.ok(await native.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await native.close();}
});

test('composition helpers and extended utilities preserve native layout and responsive behavior',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 const css=(e,property)=>getComputedStyle(e)[property];
 try{
  await p.goto(origin+'/EnderStyle/composition.html');
  assert.equal(await p.locator('main [data-doc-preview]').count(),6);
  assert.equal(await p.locator('#stack-vertical').evaluate(css,'flexDirection'),'column');
  assert.equal(await p.locator('#stack-horizontal').evaluate(css,'flexDirection'),'row');
  assert.equal(await p.locator('#stack-responsive').evaluate(css,'flexDirection'),'column');
  assert.equal(await p.locator('#stack-responsive').evaluate(css,'gap'),'8px');
  assert.equal(await p.locator('#stack-custom').evaluate(css,'gap'),'24px');
  assert.ok(await p.locator('#cluster-example').evaluate(e=>{const b=[...e.children].map(c=>c.getBoundingClientRect());return b.some(x=>x.top>b[0].top);}));
  assert.ok(await p.locator('#center-example').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.firstElementChild.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<1;}));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:900});
  assert.equal(await p.locator('#stack-responsive').evaluate(css,'flexDirection'),'row');
  await p.goto(origin+'/EnderStyle/utilities.html');
  assert.equal(await p.locator('#utility-self .es-self-center').evaluate(css,'alignSelf'),'center');
  assert.equal(await p.locator('#utility-grow input').evaluate(css,'flexGrow'),'1');
  assert.ok(await p.locator('#utility-width > :last-child').evaluate(e=>Math.abs(e.getBoundingClientRect().width/e.parentElement.getBoundingClientRect().width-.5)<.01));
  assert.equal(await p.locator('#utility-position > :first-child').evaluate(css,'position'),'absolute');
  assert.ok(await p.locator('#utility-position').evaluate(e=>{e.style.direction='rtl';const a=e.getBoundingClientRect(),b=e.firstElementChild.getBoundingClientRect();return b.left-a.left<15;}));
  assert.ok(await p.locator('#utility-overflow').evaluate(e=>e.scrollHeight>e.clientHeight));
  assert.equal(await p.locator('#utility-radii .es-rounded-circle').evaluate(css,'borderRadius'),'50%');
  await p.setViewportSize({width:320,height:900});
  assert.ok(await p.locator('#utility-width > :last-child').evaluate(e=>Math.abs(e.getBoundingClientRect().width/e.parentElement.getBoundingClientRect().width-1)<.01));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'composition.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
});

test('native meters apply the browser thresholds without JavaScript and keep accessible labels',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  await p.goto(origin+'/EnderStyle/meters.html');
  assert.equal(await p.locator('main [data-doc-preview]').count(),7);
  const fields=p.locator('main meter');
  assert.equal(await fields.count(),7);
  assert.ok(await fields.evaluateAll(es=>es.every(e=>e instanceof HTMLMeterElement&&e.labels.length===1&&e.value>=e.min&&e.value<=e.max)));
  const good=p.getByRole('meter',{name:'Charge faible'});
  assert.equal(await good.evaluate(e=>e.optimum),0);
  assert.equal(await good.evaluate(e=>e.low),30);
  assert.equal(await good.evaluate(e=>e.high),75);
  const original=await good.screenshot();
  // Same scalar value and dimensions, only native threshold interpretation changes.
  await good.evaluate(e=>e.optimum=100);
  const changed=await good.screenshot();assert.notDeepEqual(original,changed);
  const sm=p.locator('#meter-value-compact'),lg=p.locator('#meter-value-middle');
  assert.ok((await sm.boundingBox()).height<(await lg.boundingBox()).height);
  assert.equal(await p.locator('#meter-value-square').evaluate(e=>getComputedStyle(e).borderRadius),'0px');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'meters.html');assert.equal(await p.locator('main meter').count(),7);}
 }finally{await p.close();}
});

test('native timelines retain order, semantic labels and responsive rails',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 const axis=(e)=>{const a=e.querySelector('.es-timeline__marker').getBoundingClientRect(),b=e.querySelector('.es-timeline__content').getBoundingClientRect();return {marker:a.x+a.width/2,content:b.x+b.width/2,markerY:a.y,contentY:b.y};};
 try{
  await p.goto(origin+'/EnderStyle/timeline.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);
  assert.equal(await p.locator('main ol.es-timeline').count(),7);
  assert.ok(await p.locator('main ol.es-timeline:not(.es-timeline--branched)').evaluateAll(lists=>lists.every(list=>list.children.length===3&&[...list.querySelectorAll('time')].map(e=>e.dateTime).join(',')==='2026-03-01,2026-03-18,2026-04-04')));
  const first=p.locator('#timeline-list-basic > li').first(),end=p.locator('#timeline-list-end > li').first();
  const a=await first.evaluate(axis),b=await end.evaluate(axis);assert.ok(a.marker<a.content);assert.ok(b.marker>b.content);
  assert.ok(await p.locator('#timeline-list-basic > li').last().evaluate(e=>getComputedStyle(e,'::before').content==='none'));
  assert.equal(await p.locator('#timeline-list-branched .es-timeline__branch').count(),2);
  assert.equal(await p.locator('#timeline-list-branched .es-timeline__branch-item').count(),4);
  const horizontal=p.locator('#timeline-list-horizontal > li').first();
  assert.ok(await horizontal.evaluate(e=>getComputedStyle(e).gridTemplateAreas.includes('marker content')));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:900});
  const alternates=await p.locator('#timeline-list-alternating > li').evaluateAll(es=>es.map(e=>{const a=e.querySelector('.es-timeline__marker').getBoundingClientRect(),b=e.querySelector('.es-timeline__content').getBoundingClientRect();return b.x+b.width/2<a.x+a.width/2;}));
  assert.deepEqual(alternates,[true,false,true]);
  const branches=await p.locator('#timeline-list-branched > li').evaluateAll(items=>items.slice(0,2).map(item=>{const b=item.querySelector('.es-timeline__branch').getBoundingClientRect(),m=item.querySelector('.es-timeline__marker').getBoundingClientRect();return b.x+b.width/2>m.x+m.width/2;}));
  assert.deepEqual(branches,[true,false]);
  const h=await horizontal.evaluate(axis);assert.ok(h.contentY>h.markerY);assert.ok(await horizontal.evaluate(e=>getComputedStyle(e.parentElement).gridAutoFlow==='column'));
  assert.ok(await first.evaluate(e=>{e.parentElement.style.direction='rtl';const a=e.querySelector('.es-timeline__marker').getBoundingClientRect(),b=e.querySelector('.es-timeline__content').getBoundingClientRect();return a.x>b.x;}));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'timeline.html');assert.equal(await p.locator('main ol.es-timeline').count(),7);}
 }finally{await p.close();}
});

test('native rating supports mouse, keyboard, disabled and read-only states without JavaScript',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 const filled=async loc=>loc.locator('svg').evaluateAll(es=>es.map(e=>getComputedStyle(e).fill!=='none'));
 try{
  await p.goto(origin+'/EnderStyle/rating.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);
  const basic=p.locator('#rating-basic'),preset=p.locator('#rating-preset');assert.ok(await p.locator('#rating-compact label').evaluateAll(es=>es.every(e=>e.getBoundingClientRect().width>=24&&e.getBoundingClientRect().height>=24)));
  assert.equal(await basic.getByRole('radio').count(),5);
  assert.deepEqual(await filled(basic),[false,false,false,false,false]);
  assert.deepEqual(await filled(preset),[true,true,true,false,false]);
  await basic.locator('label').nth(1).click();await p.mouse.move(1,1);
  assert.equal(await basic.getByRole('radio',{name:'2 sur 5',exact:true}).isChecked(),true);
  assert.deepEqual(await filled(basic),[true,true,false,false,false]);
  await basic.getByRole('radio',{name:'2 sur 5',exact:true}).focus();
  await p.keyboard.press('ArrowRight');assert.equal(await basic.getByRole('radio',{name:'3 sur 5',exact:true}).isChecked(),true);
  assert.deepEqual(await filled(basic),[true,true,true,false,false]);
  assert.ok(await basic.locator('label').nth(2).evaluate(e=>getComputedStyle(e).outlineStyle==='solid'));
  const disabled=p.locator('#rating-disabled');assert.ok(await disabled.locator('input').evaluateAll(es=>es.every(e=>e.matches(':disabled'))));
  assert.deepEqual(await filled(disabled),[true,true,true,false,false]);
  assert.equal(await p.getByRole('img',{name:'Note : 4 sur 5'}).count(),1);
  assert.equal(await p.locator('#rating-readonly input').count(),0);
  assert.deepEqual(await filled(p.locator('#rating-readonly')),[true,true,true,true,false]);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'rating.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
});

test('native disclosure trees preserve keyboard navigation, links and leaf choices without JavaScript',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  await p.goto(origin+'/EnderStyle/trees.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);
  const basic=p.locator('#tree-list-basic');const tests=basic.locator('summary').filter({hasText:'Tests'});assert.ok(await basic.getByText('test.mjs',{exact:true}).isHidden());
  await tests.focus();assert.ok(await tests.evaluate(e=>document.activeElement===e));await p.keyboard.press('Enter');assert.ok(await basic.getByText('test.mjs',{exact:true}).isVisible());
  await p.keyboard.press('Space');assert.ok(await basic.getByText('test.mjs',{exact:true}).isHidden());
  const nav=p.locator('#tree-list-navigation');const current=nav.locator('[aria-current=page]');assert.equal(await current.innerText(),'README.md');
  await nav.getByRole('link',{name:'index.html'}).click();const target=await nav.getByRole('link',{name:'index.html'}).getAttribute('href');assert.ok(p.url().endsWith(target));
  const checked=p.locator('#tree-list-choices').getByRole('checkbox',{name:'README.md'});assert.ok(await checked.isChecked());await checked.uncheck();assert.equal(await checked.isChecked(),false);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'trees.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
});
test('quantity demos preserve native numeric validation and no-script fallback',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/quantity.html');assert.equal(await p.locator('main [data-doc-preview]').count(),8);assert.ok(await p.locator('#quantity-group-basic').evaluate(e=>e.getBoundingClientRect().width<e.parentElement.getBoundingClientRect().width));assert.ok(await p.locator('#quantity-group-full').evaluate(e=>Math.abs(e.getBoundingClientRect().width-e.parentElement.getBoundingClientRect().width)<1));
  const decimal=p.locator('#quantity-group-decimal'),input=decimal.locator('input');
  await decimal.getByRole('button',{name:'Augmenter'}).click();assert.equal(await input.inputValue(),'2');
  await decimal.getByRole('button',{name:'Diminuer'}).click();assert.equal(await input.inputValue(),'1.5');
  assert.equal(await p.locator('#quantity-group-limit [data-es-quantity-step=up]').getAttribute('aria-disabled'),'true');
  assert.ok(await p.locator('#quantity-group-disabled button').first().isDisabled());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'quantity.html');assert.equal(await p.locator('main [data-doc-preview]').count(),8);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/quantity.html');const input=native.locator('#quantity-value-basic');
  assert.ok(await native.locator('#quantity-group-basic button').first().isHidden());await input.fill('5');assert.ok(await input.evaluate(e=>e.validity.valid));await input.fill('20');assert.ok(await input.evaluate(e=>e.validity.rangeOverflow));
 }finally{await native.close();}
});

test('duration widgets calculate correctly and preserve native fallback across four locales',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/duration.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);
  const a=p.locator('#duration-group-hours-minutes'),total=a.locator('output');assert.equal(await total.innerText(),'1650');
  await a.locator('input[data-es-duration-unit=hours]').fill('2');assert.equal(await total.innerText(),'150');
  assert.equal(await p.locator('#duration-group-precise output').innerText(),'342');
  assert.equal(await p.locator('#duration-group-fraction output').innerText(),'150');
  assert.equal(await p.locator('#duration-group-days output').innerText(),'51,5');
  assert.equal(await p.locator('#duration-group-disabled output').innerText(),'—');
  await a.locator('input[data-es-duration-unit=minutes]').fill('60');assert.equal(await total.innerText(),'—');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'duration.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);assert.equal(await p.locator('#duration-group-hours-minutes output').innerText(),'1650');}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/duration.html');const group=native.locator('#duration-group-hours-minutes');
  assert.ok(await group.locator('[data-es-duration-result]').isHidden());const hours=group.locator('input[data-es-duration-unit=hours]');await hours.fill('30');assert.ok(await hours.evaluate(e=>e.validity.valid));
 }finally{await native.close();}
});
test('native temporal controls keep values, date bounds, seconds and responsive field grouping',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  await p.goto(origin+'/EnderStyle/temporal.html');assert.equal(await p.locator('main [data-doc-preview]').count(),8);assert.ok(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}));
  assert.equal(await p.locator('#temporal-value-date').inputValue(),'2027-01-15');
  assert.equal(await p.locator('#temporal-value-seconds').inputValue(),'09:15:42');
  assert.equal(await p.locator('#temporal-value-seconds').getAttribute('step'),'1');
  assert.equal(await p.locator('#temporal-value-datetime').inputValue(),'2027-01-15T14:30');
  const bound=p.locator('#temporal-value-constraints');await bound.fill('2027-02-01');assert.ok(await bound.evaluate(e=>e.validity.rangeOverflow));
  await bound.fill('2027-01-01');assert.ok(await bound.evaluate(e=>e.validity.valid));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:900});assert.ok(await p.locator('#temporal-fields-group').evaluate(e=>e.children[0].getBoundingClientRect().top===e.children[1].getBoundingClientRect().top));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'temporal.html');assert.equal(await p.locator('main [data-doc-preview]').count(),8);}
 }finally{await p.close();}
});

test('split pane demos support keyboard, bounds and responsive fallback',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/split-panes.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);
  const a=p.locator('#split-group-horizontal [role=separator]');await a.focus();await p.keyboard.press('ArrowRight');assert.equal(await a.getAttribute('aria-valuenow'),'55');
  const limit=p.locator('#split-group-limits [role=separator]');await limit.focus();await p.keyboard.press('End');assert.equal(await limit.getAttribute('aria-valuenow'),'70');
  assert.ok(await p.locator('#split-group-adaptive [role=separator]').isHidden());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:900});assert.ok(await p.locator('#split-group-adaptive [role=separator]').isVisible());
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'split-panes.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/split-panes.html');assert.ok(await native.locator('#split-group-horizontal [data-es-split-handle]').isHidden());assert.ok(await native.locator('#split-first-horizontal').isVisible());assert.ok(await native.locator('#split-second-horizontal').isVisible());}
 finally{await native.close();}
});
test('application layouts use named grid regions, preserve mobile reading order and do not overflow',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  await p.goto(origin+'/EnderStyle/app-layouts.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);
  const both=p.locator('#app-shell-both');assert.ok(await both.evaluate(e=>e.querySelector('nav').getBoundingClientRect().bottom<=e.querySelector('.es-app-shell__main').getBoundingClientRect().top));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1440,height:900});
  assert.ok(await both.evaluate(e=>{const n=e.querySelector('nav').getBoundingClientRect(),m=e.querySelector('.es-app-shell__main').getBoundingClientRect(),a=e.querySelector('aside').getBoundingClientRect();return n.right<=m.left&&m.right<=a.left;}));
  assert.ok(await p.locator('#app-shell-end').evaluate(e=>e.querySelector('nav').getBoundingClientRect().left>=e.querySelector('.es-app-shell__main').getBoundingClientRect().right));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'app-layouts.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
});

test('local filters match accent-insensitive tokens, reset independently and preserve native content',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/filter.html');
  const list=p.locator('#demo-filter-list'),table=p.locator('#demo-filter-table'),reset=p.locator('#demo-filter-reset'),custom=p.locator('#demo-filter-custom');
  const query=list.locator('input'),count=list.locator('output');
  assert.equal(await count.textContent(),'3');
  await query.fill('developpement EQUIPE');assert.equal(await count.textContent(),'1');
  assert.equal(await list.locator('[data-es-filter-item]:visible').textContent(),'Équipe de développement');
  assert.equal(await table.locator('output').textContent(),'3');
  await query.fill('absent');assert.equal(await count.textContent(),'0');assert.ok(await list.locator('[data-es-filter-empty]').isVisible());
  await reset.locator('input').fill('typographie');assert.equal(await reset.locator('output').textContent(),'1');
  await reset.locator('[data-es-filter-reset]').click();assert.equal(await reset.locator('output').textContent(),'3');
  assert.ok(await reset.locator('input').evaluate(e=>e===document.activeElement));
  await custom.locator('input').fill('servidor');assert.equal(await custom.locator('[data-es-filter-item]:visible').textContent(),'Atlas');
  await table.locator('input').fill('disponible');assert.equal(await table.locator('tbody tr:visible').count(),2);
  await table.getByRole('button',{name:'Nom'}).click();await table.getByRole('button',{name:'Nom'}).click();assert.equal(await table.locator('tbody tr:visible').first().locator('td').first().textContent(),'Vega');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Native hidden elements must remain hidden; dynamically added/removed items can be refreshed.
  const result=await p.evaluate(async()=>{
   const root=document.createElement('div');root.dataset.esFilter='';
   root.innerHTML='<form><div data-es-filter-controls hidden><input data-es-filter-query value="alpha"></div><button type="reset">Reset</button></form><span data-es-filter-item hidden>alpha secret</span><span data-es-filter-item>alpha</span><span data-es-filter-item>beta</span><output data-es-filter-count></output><p data-es-filter-empty hidden>Empty</p>';
   document.body.append(root);const dispose=EnderStyle.filter.init(root);
   const item=document.createElement('span');item.dataset.esFilterItem='';item.textContent='alpha extra';root.append(item);dispose.refresh();
   const count=root.querySelector('output').textContent;const hidden=root.querySelector('[data-es-filter-item]').hidden;
   const input=root.querySelector('input');input.value='beta';input.dispatchEvent(new Event('input',{bubbles:true}));root.querySelector('form').reset();await new Promise(r=>setTimeout(r,20));const formReset=input.value==='alpha'&&root.querySelector('output').textContent==='2';
   item.remove();dispose.refresh();const removedRestored=!item.hasAttribute('data-es-filter-excluded');
   dispose();const restored=root.querySelector('[data-es-filter-controls]').hidden&&root.querySelector('[data-es-filter-item]').hidden&&!root.querySelector('[data-es-filter-excluded]');
   root.remove();return {count,hidden,formReset,removedRestored,restored};
  });assert.deepEqual(result,{count:'2',hidden:true,formReset:true,removedRestored:true,restored:true});
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'filter.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/filter.html');assert.ok(await native.locator('#demo-filter-list [data-es-filter-controls]').isHidden());assert.equal(await native.locator('#demo-filter-list [data-es-filter-item]:visible').count(),3);}
 finally{await native.close();}
});
test('stat cards use native description lists and remain compact on mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/stats.html');assert.equal(await p.locator('main dl.es-stat').count(),7);
  const sizes=await p.locator('main dl.es-stat').evaluateAll(elements=>elements.map(e=>({width:e.clientWidth,scroll:e.scrollWidth,size:parseFloat(getComputedStyle(e.querySelector('.es-stat__value')).fontSize),height:e.getBoundingClientRect().height,semantic:e.querySelector('dt')!==null&&e.querySelector('dd')!==null})));
  assert.ok(sizes.every(x=>x.scroll<=x.width&&x.semantic));assert.ok(sizes[1].size<sizes[0].size&&sizes[1].height<sizes[0].height);
  assert.ok(await p.locator('#stat-chart svg').getAttribute('aria-hidden')==='true');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'stats.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);}
 }finally{await p.close();}
});

test('bulk selection preserves native choices, disabled items, sorting and filtering',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/bulk-selection.html');
  const basic=p.locator('#demo-bulk-basic'),master=basic.locator('[data-es-bulk-all]'),items=basic.locator('[data-es-bulk-item]');
  assert.equal(await basic.locator('[data-es-bulk-count]').textContent(),'0');
  await items.first().check();assert.equal(await master.evaluate(e=>e.indeterminate),true);
  await master.focus();await p.keyboard.press('Space');assert.equal(await items.evaluateAll(es=>es.every(e=>e.checked)),true);
  await basic.locator('[data-es-bulk-clear]').click();assert.equal(await basic.locator('[data-es-bulk-count]').textContent(),'0');
  assert.equal(await master.evaluate(e=>e===document.activeElement),true);
  const disabled=p.locator('#demo-bulk-disabled');await disabled.locator('[data-es-bulk-all]').check();
  assert.equal(await disabled.locator('[data-es-bulk-item]:checked').count(),2);assert.equal(await disabled.locator('[data-es-bulk-item]:disabled').isChecked(),false);
  const table=p.locator('#demo-bulk-table');await table.locator('[value=atlas]').check();await table.getByRole('button',{name:'Nom'}).click();await table.getByRole('button',{name:'Nom'}).click();
  assert.equal(await table.locator('tbody tr').first().locator('[data-es-bulk-item]').getAttribute('value'),'vega');assert.ok(await table.locator('[value=atlas]').isChecked());
  const filter=p.locator('#demo-bulk-filter');
  await filter.locator('input[type=search]').fill('maintenance');await filter.locator('[data-es-bulk-all]').check();
  assert.equal(await filter.locator('[data-es-bulk-count]').textContent(),'1');
  await filter.locator('input[type=search]').fill('disponible');await p.waitForFunction(()=>document.querySelector('#demo-bulk-filter [data-es-bulk-visible-count]').textContent==='0');
  await filter.locator('[data-es-bulk-all]').check();assert.equal(await filter.locator('[data-es-bulk-count]').textContent(),'3');assert.equal(await filter.locator('[data-es-bulk-visible-count]').textContent(),'2');
  await filter.locator('[data-es-bulk-all]').uncheck();assert.equal(await filter.locator('[data-es-bulk-count]').textContent(),'1');assert.ok(await filter.locator('[value=orion]').isChecked());
  await filter.locator('input[type=search]').fill('nonexistent');await p.waitForFunction(()=>document.querySelector('#demo-bulk-filter [data-es-bulk-all]').disabled);await filter.locator('[data-es-bulk-clear]').click();assert.equal(await filter.locator('[data-es-bulk-count]').textContent(),'0');assert.ok(await filter.locator('input[type=search]').evaluate(e=>e===document.activeElement));
  const all=p.locator('#demo-bulk-all');await all.locator('input[type=search]').fill('Atlas');await all.locator('[data-es-bulk-all]').check();assert.equal(await all.locator('[data-es-bulk-count]').textContent(),'3');
  const form=p.locator('#demo-bulk-form');await form.locator('[data-es-bulk-all]').check();
  assert.deepEqual(await form.locator('form').evaluate(e=>new FormData(e).getAll('items')),['atlas','orion','vega']);
  await form.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('#demo-bulk-form [data-es-bulk-count]').textContent==='1');
  assert.deepEqual(await form.locator('form').evaluate(e=>new FormData(e).getAll('items')),['atlas']);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // API action buttons are only enabled/disabled, and dynamic content stays scoped.
  const api=await p.evaluate(async()=>{
    const root=document.createElement('div');root.dataset.esBulk='';root.innerHTML='<div data-es-bulk-controls hidden><input type="checkbox" data-es-bulk-all><button type="button" data-es-bulk-action>A</button><button type="button" data-es-bulk-action disabled>B</button><output data-es-bulk-count></output></div><input type="checkbox" data-es-bulk-item>';
    document.body.append(root);const dispose=EnderStyle.bulkselect.init(root);const [a,b]=root.querySelectorAll('button'),c=root.querySelector('[data-es-bulk-item]');const initial=a.disabled&&b.disabled;
    c.click();const enabled=!a.disabled&&b.disabled;
    const d=document.createElement('input');d.type='checkbox';d.dataset.esBulkItem='';d.checked=true;root.append(d);await new Promise(r=>setTimeout(r,20));
    const dynamic=root.querySelector('output').textContent==='2';dispose();const restored=root.querySelector('[data-es-bulk-controls]').hidden&&!a.disabled&&b.disabled&&c.checked;root.remove();return {initial,enabled,dynamic,restored};
  });assert.deepEqual(api,{initial:true,enabled:true,dynamic:true,restored:true});
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'bulk-selection.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/bulk-selection.html');assert.ok(await native.locator('#demo-bulk-basic [data-es-bulk-controls]').isHidden());await native.locator('#demo-bulk-basic [data-es-bulk-item]').first().check();assert.ok(await native.locator('#demo-bulk-basic [data-es-bulk-item]').first().isChecked());}
 finally{await native.close();}
});
test('empty states have clear titles, native links and mobile layouts without JS',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/empty-states.html');const states=p.locator('main .es-empty-state');assert.equal(await states.count(),7);
  assert.ok(await states.evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth&&document.getElementById(e.getAttribute('aria-labelledby'))&&e.querySelector('.es-empty-state__description'))));
  assert.ok(await p.locator('#empty-horizontal .es-empty-state').evaluate(e=>e.querySelector('.es-empty-state__icon').getBoundingClientRect().right<=e.querySelector('h3').getBoundingClientRect().left));
  assert.ok(await p.locator('#empty-action a').getAttribute('href')==='docs.html');
  await p.locator('#empty-action a').click();assert.match(p.url(),/docs\.html$/);
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'empty-states.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);}
 }finally{await p.close();}
});

test('sticky table headings and logical edge columns work with native scrolling and sorting',async()=>{
 const p=await f.browser.newPage({viewport:{width:1280,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/tables.html');
  const head=p.locator('#demo-table-sticky-head');const top=await head.evaluate(e=>{e.scrollTop=100;const b=e.getBoundingClientRect(),h=e.querySelector('thead').getBoundingClientRect();return {delta:h.top-b.top,scroll:e.scrollTop};});
  assert.ok(top.scroll>0&&Math.abs(top.delta)<=3);
  const start=p.locator('#demo-table-pin-start');const a=await start.evaluate(e=>{e.style.inlineSize='22rem';e.scrollLeft=150;const b=e.getBoundingClientRect(),c=e.querySelector('tbody tr th').getBoundingClientRect();return {delta:c.left-b.left,scroll:e.scrollLeft};});
  assert.ok(a.scroll>0&&Math.abs(a.delta)<=3);
  const end=p.locator('#demo-table-pin-end');const z=await end.evaluate(e=>{e.style.inlineSize='22rem';e.scrollLeft=30;const b=e.getBoundingClientRect(),c=e.querySelector('tbody tr td:last-child').getBoundingClientRect();return {delta:b.right-c.right,scroll:e.scrollLeft};});
  assert.ok(z.scroll>0&&Math.abs(z.delta)<=3);
  const both=p.locator('#demo-table-pin-both');const wide=await both.evaluate(e=>{e.style.inlineSize='34rem';e.scrollTop=80;e.scrollLeft=100;const b=e.getBoundingClientRect(),h=e.querySelector('thead').getBoundingClientRect(),first=e.querySelector('tbody tr th').getBoundingClientRect(),last=e.querySelector('tbody tr td:last-child').getBoundingClientRect();return {top:h.top-b.top,left:first.left-b.left,right:b.right-last.right};});
  assert.ok(Object.values(wide).every(v=>Math.abs(v)<=3));await both.evaluate(e=>e.style.inlineSize='20rem');
  assert.equal(await both.locator('tbody tr td:last-child').first().evaluate(e=>getComputedStyle(e).position),'static');
  assert.equal(await both.locator('tbody tr th').first().evaluate(e=>getComputedStyle(e).position),'sticky');
  const footer=p.locator('#demo-table-sticky-footer');const foot=await footer.evaluate(e=>{e.scrollTop=80;const b=e.getBoundingClientRect(),f=e.querySelector('tfoot').getBoundingClientRect();return b.bottom-f.bottom;});assert.ok(Math.abs(foot)<=3);
  const rtl=p.locator('#demo-table-pin-rtl');const rtlValue=await rtl.evaluate(e=>{e.style.inlineSize='22rem';e.scrollLeft=-150;const b=e.getBoundingClientRect(),c=e.querySelector('tbody tr th').getBoundingClientRect();return {delta:b.right-c.right,scroll:e.scrollLeft};});assert.ok(rtlValue.scroll<0&&Math.abs(rtlValue.delta)<=3);
  await head.getByRole('button',{name:'Projet'}).click();assert.equal(await head.locator('tbody tr th').first().textContent(),'Altair');
  await p.setViewportSize({width:320,height:900});await p.goto(origin+'/EnderStyle/tables.html');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/','it/','ja/','de/']){await p.goto(origin+'/EnderStyle/'+lang+'tables.html');assert.equal(await p.locator('main [data-doc-preview]').count(),15);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:900}});
 try{await native.goto(origin+'/EnderStyle/tables.html');assert.equal(await native.locator('#demo-table-sticky-head thead').evaluate(e=>getComputedStyle(e).position),'sticky');assert.equal(await native.locator('#demo-table-pin-start tbody tr th').first().evaluate(e=>getComputedStyle(e).position),'sticky');}
 finally{await native.close();}
});
test('clipboard module writes only explicit text, preserves multiline values and falls back without reading the clipboard',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 // Mock the browser API inside this page only: never change the user's system clipboard.
 await p.addInitScript(()=>{
   window.clipboardWrites=[];window.rejectClipboard=false;
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{if(window.rejectClipboard)throw Error('Denied');window.clipboardWrites.push(text);},readText:()=>{throw Error('Must never read clipboard');}}});
 });
 try{
  await p.goto(origin+'/EnderStyle/clipboard.html');assert.deepEqual(await p.evaluate(()=>window.clipboardWrites),[]);
  const plain=p.locator('#demo-copy-plain');await plain.getByRole('button',{name:'Copier'}).focus();await p.keyboard.press('Enter');
  await p.waitForFunction(()=>window.clipboardWrites.length===1);assert.equal(await plain.locator('[data-es-copy-status]').textContent(),'Copié.');
  const code=p.locator('#demo-copy-code');await code.getByRole('button',{name:'Copier le code'}).click();
  assert.equal(await p.evaluate(()=>window.clipboardWrites.at(-1)),await code.locator('[data-es-copy-source]').textContent());
  const input=p.locator('#demo-copy-input');await input.locator('input').fill('ES-modifié');await input.getByRole('button').click();assert.equal(await p.evaluate(()=>window.clipboardWrites.at(-1)),'ES-modifié');
  const area=p.locator('#demo-copy-textarea');await area.locator('textarea').fill('A\nB & C');await area.getByRole('button').click();assert.equal(await p.evaluate(()=>window.clipboardWrites.at(-1)),'A\nB & C');
  await p.evaluate(()=>window.rejectClipboard=true);await input.getByRole('button').click();await p.waitForFunction(()=>document.querySelector('#demo-copy-input').dataset.esCopyState==='fallback');assert.ok(await input.locator('input').evaluate(e=>e===document.activeElement&&e.selectionEnd-e.selectionStart===e.value.length));
  await code.getByRole('button',{name:'Copier le code'}).click();await p.waitForFunction(()=>document.querySelector('#demo-copy-code').dataset.esCopyState==='fallback');
  assert.equal(await p.evaluate(()=>getSelection().toString()),await code.locator('[data-es-copy-source]').textContent());
  assert.equal(await p.evaluate(()=>window.clipboardWrites.length),4);
  const safe=await p.evaluate(()=>{
   const root=document.createElement('div');root.dataset.esCopy='';root.innerHTML='<input type="password" value="dummy" data-es-copy-source><button type="button" data-es-copy-button hidden>Copy</button><span data-es-copy-status></span>';
   document.body.append(root);const dispose=EnderStyle.clipboard.init(root);const hidden=root.querySelector('button').hidden;dispose();root.remove();return hidden;
  });assert.ok(safe);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'clipboard.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/clipboard.html');assert.ok(await native.locator('#demo-copy-plain [data-es-copy-button]').isHidden());assert.ok(await native.locator('#demo-copy-plain [data-es-copy-source]').isVisible());}
 finally{await native.close();}
});

test('validation summaries preserve native constraints, focus links, radio groups and reset',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/validation-summary.html');
  const basic=p.locator('#demo-validation-basic'),box=basic.locator('[data-es-validation-summary]');
  assert.ok(await box.isHidden());await basic.getByRole('button',{name:'Valider'}).click();await box.waitFor();
  assert.equal(await box.locator('li').count(),2);assert.ok(await box.evaluate(e=>document.activeElement===e));
  assert.equal(await basic.locator('[aria-invalid=true]').count(),2);
  await box.getByRole('button').first().click();assert.ok(await basic.locator('input').first().evaluate(e=>e===document.activeElement));
  await basic.locator('input').first().fill('Atlas');assert.equal(await box.locator('li').count(),1);
  await basic.locator('input').last().fill('Paris');assert.ok(await box.isHidden());assert.equal(await basic.locator('[aria-invalid=true]').count(),0);
  await basic.getByRole('button',{name:'Valider'}).click();assert.match(await basic.locator('[data-doc-validation-status]').textContent(),/Validation réussie/);
  const format=p.locator('#demo-validation-format');await format.getByRole('button',{name:'Valider'}).click();await format.locator('[data-es-validation-summary]').waitFor();assert.equal(await format.locator('[data-es-validation-list] li').count(),2);
  const choice=p.locator('#demo-validation-choice');await choice.getByRole('button',{name:'Valider'}).click();await choice.locator('[data-es-validation-summary]').waitFor();assert.equal(await choice.locator('[data-es-validation-list] li').count(),2);assert.match(await choice.locator('[data-es-validation-list] li').last().textContent(),/^Catégorie :/);
  await choice.locator('input[type=radio]').first().check();assert.equal(await choice.locator('[data-es-validation-list] li').count(),1);
  const disabled=p.locator('#demo-validation-disabled');await disabled.getByRole('button',{name:'Valider'}).click();await disabled.locator('[data-es-validation-summary]').waitFor();assert.equal(await disabled.locator('[data-es-validation-list] li').count(),1);
  const reset=p.locator('#demo-validation-reset');await reset.getByRole('button',{name:'Valider'}).click();await reset.locator('[data-es-validation-summary]').waitFor();await reset.getByRole('button',{name:'Réinitialiser'}).click();assert.ok(await reset.locator('[data-es-validation-summary]').isHidden());assert.equal(await reset.locator('[aria-invalid=true]').count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Custom validity remains native, and disposal restores authored state.
  const api=await p.evaluate(async()=>{
    const form=document.createElement('form');form.dataset.esValidation='';form.innerHTML='<section data-es-validation-summary hidden><ul data-es-validation-list><li>Original</li></ul></section><input aria-label="Custom" aria-invalid="false" required value="filled"><button type="submit">Submit</button>';
    document.body.append(form);const input=form.querySelector('input'),dispose=EnderStyle.validationsummary.init(form);input.setCustomValidity('Custom error');const nativeBlocked=!form.checkValidity();await new Promise(r=>setTimeout(r,20));
    const message=form.querySelector('ul').textContent.includes('Custom error')&&input.getAttribute('aria-invalid')==='true';
    dispose();const restored=form.querySelector('section').hidden&&form.querySelector('ul').textContent==='Original'&&input.getAttribute('aria-invalid')==='false';form.remove();return {nativeBlocked,message,restored};
  });assert.deepEqual(api,{nativeBlocked:true,message:true,restored:true});
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'validation-summary.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/validation-summary.html');assert.ok(await native.locator('#demo-validation-basic [data-es-validation-summary]').isHidden());assert.ok(await native.locator('#demo-validation-basic input:invalid').count()===2);}
 finally{await native.close();}
});
test('inline editor commits or cancels native values, keeps constraints, and falls back without JS',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(origin+'/EnderStyle/inline-edit.html');
  const text=p.locator('#demo-inline-text'),input=text.locator('input');
  assert.ok(await input.isHidden());await text.getByRole('button',{name:'Modifier'}).click();assert.ok(await input.evaluate(e=>e===document.activeElement));
  await input.fill('Vega');await p.keyboard.press('Escape');assert.equal(await text.locator('[data-es-edit-value]').textContent(),'Atlas');assert.equal(await input.inputValue(),'Atlas');
  await text.getByRole('button',{name:'Modifier'}).click();await text.evaluate(e=>{e.addEventListener('es:inlineedit-change',event=>e.dataset.received=event.detail.value);});
  await input.fill('Nova');await p.keyboard.press('Enter');assert.equal(await text.locator('[data-es-edit-value]').textContent(),'Nova');assert.equal(await text.getAttribute('data-received'),'Nova');assert.ok(await text.getByRole('button',{name:'Modifier'}).evaluate(e=>e===document.activeElement));
  const number=p.locator('#demo-inline-number');await number.getByRole('button',{name:'Modifier'}).click();await number.locator('input').fill('12');await number.getByRole('button',{name:'Appliquer'}).click();assert.ok(await number.locator('input').isVisible());assert.ok(await number.locator('input:invalid').count());await number.locator('input').fill('5');await number.getByRole('button',{name:'Appliquer'}).click();assert.equal(await number.locator('[data-es-edit-value]').textContent(),'5');
  const select=p.locator('#demo-inline-select');await select.getByRole('button',{name:'Modifier'}).click();await select.locator('select').selectOption('pending');await select.getByRole('button',{name:'Appliquer'}).click();assert.equal(await select.locator('[data-es-edit-value]').textContent(),'En attente');assert.equal(await select.locator('select').inputValue(),'pending');
  const note=p.locator('#demo-inline-note');await note.getByRole('button',{name:'Modifier'}).click();await note.locator('textarea').fill('A');await p.keyboard.press('End');await p.keyboard.press('Enter');await p.keyboard.type('B');assert.equal(await note.locator('textarea').inputValue(),'A\nB');await note.getByRole('button',{name:'Appliquer'}).click();assert.equal(await note.locator('[data-es-edit-value]').textContent(),'A\nB');
  const required=p.locator('#demo-inline-required');assert.ok(await required.locator('input').isVisible());await required.getByRole('button',{name:'Annuler'}).click();assert.ok(await required.locator('input').isVisible());await required.locator('input').fill('REF');await required.getByRole('button',{name:'Appliquer'}).click();assert.ok(await required.locator('input').isHidden());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'inline-edit.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/inline-edit.html');assert.ok(await native.locator('#demo-inline-text input').isVisible());assert.ok(await native.locator('#demo-inline-text [data-es-edit-start]').isHidden());}
 finally{await native.close();}
});

test('context menus support pointer, keyboard, native fallback and safe viewport placement',async()=>{
 const p=await f.browser.newPage({viewport:{width:1280,height:850}});
 try{
  await p.goto(origin+'/EnderStyle/context-menu.html');
  const basic=p.locator('#demo-context-basic'),area=basic.locator('[data-es-context-area]'),panel=basic.locator('[data-es-context-panel]');
  await area.click({button:'right'});assert.ok(await panel.isVisible());assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Ouvrir');
  await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Renommer');
  await p.keyboard.press('End');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Dupliquer');
  await p.keyboard.press('Escape');assert.ok(await panel.isHidden());assert.ok(await area.evaluate(e=>document.activeElement===e));
  await p.keyboard.press('Shift+F10');assert.ok(await panel.isVisible());
  await panel.getByRole('button',{name:'Ouvrir'}).click();assert.ok(await panel.isHidden());assert.equal(await basic.locator('[data-doc-context-result]').textContent(),'Ouvrir');assert.ok(await area.evaluate(e=>document.activeElement===e));
  await basic.locator('summary').click();assert.ok(await panel.isVisible());await area.click();assert.ok(await panel.isHidden());await basic.locator('summary').click();await p.mouse.click(10,10);assert.ok(await panel.isHidden());
  const compact=p.locator('#demo-context-disabled');await compact.locator('summary').click();await p.evaluate(()=>document.dispatchEvent(new Event('scroll')));assert.ok(await compact.locator('[data-es-context-panel]').isVisible());await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Propriétés');await p.keyboard.press('Escape');
  const native=p.locator('#demo-context-native input');await native.scrollIntoViewIfNeeded();
  assert.equal(await native.evaluate(e=>e.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))),true);
  assert.ok(await p.locator('#demo-context-native [data-es-context-panel]').isHidden());
  await p.setViewportSize({width:320,height:680});await area.scrollIntoViewIfNeeded();await area.click({button:'right'});
  const bounds=await panel.boundingBox();assert.ok(bounds.x>=7&&bounds.x+bounds.width<=313&&bounds.y>=7&&bounds.y+bounds.height<=673,JSON.stringify(bounds));await p.keyboard.press('Escape');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'context-menu.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{await native.goto(origin+'/EnderStyle/context-menu.html');const basic=native.locator('#demo-context-basic');await basic.locator('summary').click();assert.ok(await basic.getByRole('button',{name:'Ouvrir'}).isVisible());}
 finally{await native.close();}
});
test('keyboard hints are semantic and fit compact viewports',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{await p.goto(origin+'/EnderStyle/keyboard.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);assert.ok(await p.locator('main [data-doc-preview] kbd.es-key').count()>=16);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await p.locator('#keys-legend dl').count(),1);}
 finally{await p.close();}
});

test('command palette filters local actions and keeps native controls and keyboard focus',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/command-palette.html');
  const basic=p.locator('#demo-command-basic'),opener=basic.locator('[data-es-command-open]'),dialog=basic.locator('dialog'),query=basic.locator('[data-es-command-query]');
  await opener.click();assert.ok(await dialog.isVisible());assert.ok(await query.evaluate(e=>document.activeElement===e));
  await query.fill('creer fichier');assert.equal(await basic.locator('[data-es-command-count]').textContent(),'1');
  await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Créer un document');await p.keyboard.press('Enter');
  assert.ok(await dialog.isHidden());assert.equal(await basic.locator('[data-doc-command-result]').textContent(),'Créer un document');await opener.evaluate(e=>new Promise(r=>requestAnimationFrame(()=>r())));assert.ok(await opener.evaluate(e=>document.activeElement===e));
  await opener.click();assert.equal(await query.inputValue(),'');await query.fill('aucun test');assert.ok(await basic.locator('[data-es-command-empty]').isVisible());await p.keyboard.press('Enter');assert.ok(await dialog.isVisible());await p.keyboard.press('Escape');assert.ok(await dialog.isHidden());
  const grouped=p.locator('#demo-command-groups');await grouped.locator('[data-es-command-open]').click();await grouped.locator('input').fill('theme');assert.equal(await grouped.locator('[data-es-command-group]:visible').count(),1);await p.keyboard.press('Escape');
  const compact=p.locator('#demo-command-disabled');await compact.locator('[data-es-command-open]').click();await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Lire');await p.keyboard.press('ArrowDown');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Détails');await p.keyboard.press('Escape');await p.waitForFunction(()=>document.activeElement===document.querySelector('#demo-command-disabled [data-es-command-open]'));await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
  const shortcut=p.locator('#demo-command-shortcut [data-es-command-open]');await compact.locator('[data-es-command-open]').click();await p.evaluate(()=>{const dialog=document.querySelector('#demo-command-disabled dialog');dialog.close();document.querySelector('#demo-command-shortcut [data-es-command-open]').focus();});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.ok(await shortcut.evaluate(e=>document.activeElement===e));await p.keyboard.press('Alt+k');assert.ok(await p.locator('#demo-command-shortcut dialog').isVisible());await p.keyboard.press('Escape');await p.locator('#demo-command-basic [data-es-command-open]').focus();await p.keyboard.press('Alt+k');assert.equal(await p.locator('dialog[open]').count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'command-palette.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/command-palette.html');const links=native.locator('#demo-command-links');await links.locator('summary').click();assert.ok(await links.getByRole('link',{name:'Actions filtrables'}).isVisible());assert.ok(await links.locator('[data-es-command-open]').isHidden());}
 finally{await native.close();}
});
test('reorder lists move native nodes, keep focus, fixed boundaries and field values',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/reorder.html');
  const basic=p.locator('#demo-reorder-basic'),order=async root=>root.locator('[data-es-reorder-item]').evaluateAll(es=>es.map(e=>e.dataset.esReorderItem));
  assert.deepEqual(await order(basic),['a','b','c']);assert.ok(await basic.locator('[data-es-reorder-item=a] [data-es-reorder-up]').isDisabled());
  await basic.evaluate(e=>e.addEventListener('es:reorder-change',event=>e.dataset.order=event.detail.order.join(',')));
  await basic.locator('[data-es-reorder-item=b] [data-es-reorder-up]').click();assert.deepEqual(await order(basic),['b','a','c']);assert.equal(await basic.getAttribute('data-order'),'b,a,c');assert.match(await basic.locator('[data-es-reorder-status]').textContent(),/Conception : position 1/);assert.ok(await basic.locator('[data-es-reorder-item=b] [data-es-reorder-down]').evaluate(e=>e===document.activeElement));
  await p.keyboard.press('Alt+ArrowDown');assert.deepEqual(await order(basic),['a','b','c']);
  const locked=p.locator('#demo-reorder-locked');assert.ok(await locked.locator('[data-es-reorder-item=b] [data-es-reorder-up]').isDisabled());assert.ok(await locked.locator('[data-es-reorder-item=a] [data-es-reorder-down]').isDisabled());assert.ok(await locked.locator('[data-es-reorder-item=c] [data-es-reorder-up]').isDisabled());await locked.locator('[data-es-reorder-item=d] [data-es-reorder-up]').click();assert.deepEqual(await order(locked),['a','b','d','c']);
  const fields=p.locator('#demo-reorder-fields'),input=fields.locator('[data-es-reorder-item=a] input');await input.fill('Valeur modifiée');await p.keyboard.press('Alt+ArrowDown');assert.deepEqual(await order(fields),['a','b']);await fields.locator('[data-es-reorder-item=a] [data-es-reorder-down]').click();assert.deepEqual(await order(fields),['b','a']);assert.equal(await input.inputValue(),'Valeur modifiée');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'reorder.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/reorder.html');assert.ok(await native.locator('#demo-reorder-basic [data-es-reorder-item=a]').isVisible());assert.ok(await native.locator('#demo-reorder-basic [data-es-reorder-up]').first().isHidden());}
 finally{await native.close();}
});

test('native color fields synchronize valid hex and swatches, preserve invalid input and reset',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/colors-picker.html');const hexRoot=p.locator('#demo-color-hex'),hex=hexRoot.locator('[data-es-color-hex]'),picker=hexRoot.locator('[data-es-color-input]');
  await hex.fill('#112233');assert.equal(await picker.inputValue(),'#112233');assert.equal(await hexRoot.locator('[data-es-color-output]').textContent(),'#112233');
  await hex.fill('#invalid');assert.equal(await picker.inputValue(),'#112233');assert.equal(await hex.getAttribute('aria-invalid'),'true');assert.equal(await hex.evaluate(e=>e.validity.valid),false);
  await picker.evaluate(e=>{e.value='#abcdef';e.dispatchEvent(new Event('input',{bubbles:true}));});assert.equal(await hex.inputValue(),'#ABCDEF');assert.equal(await hex.evaluate(e=>e.validity.valid),true);
  assert.deepEqual(await hexRoot.evaluate(e=>[...new FormData(e)]),[['color','#abcdef']]);
  const swatches=p.locator('#demo-color-swatches');await swatches.locator('button[data-es-color-value="#27834f"]').click();assert.equal(await swatches.locator('[data-es-color-input]').inputValue(),'#27834f');assert.equal(await swatches.locator('button[data-es-color-value="#27834f"]').getAttribute('aria-pressed'),'true');
  const disabled=p.locator('#demo-color-disabled');assert.ok(await disabled.locator('[data-es-color-hex]').isDisabled());assert.ok(await disabled.locator('[data-es-color-value]').first().isDisabled());
  const reset=p.locator('#demo-color-reset');await reset.locator('[data-es-color-hex]').fill('#223344');await reset.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('#demo-color-reset [data-es-color-hex]').value==='#E5C074');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'colors-picker.html');assert.equal(await p.locator('main [data-doc-preview]').count(),8);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/colors-picker.html');assert.ok(await native.locator('#demo-color-hex input[type=color]').isVisible());assert.ok(await native.locator('#demo-color-hex input[type=text]').isHidden());assert.ok(await native.locator('#demo-color-rgba input[type=range]').isVisible());assert.deepEqual(await native.locator('#demo-color-rgba').evaluate(e=>[...new FormData(e)]),[['color','#2767b1'],['opacity','50']]);}finally{await native.close();}
});
test('transfer lists submit only the native selection, preserve disabled choices and validation',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/transfer-lists.html');
  const basic=p.locator('#demo-transfer-basic'),left=basic.locator('[data-es-transfer-available]'),right=basic.locator('[data-es-transfer-selected]'),data=async root=>root.evaluate(e=>new FormData(e).getAll('choices'));
  assert.deepEqual(await data(basic),['b']);await left.selectOption({label:'Atlas'});await basic.locator('[data-es-transfer-add]').click();assert.deepEqual(await data(basic),['a','b']);
  await right.selectOption({label:'Orion'});await basic.locator('[data-es-transfer-remove]').click();assert.deepEqual(await data(basic),['a']);
  const all=p.locator('#demo-transfer-all');await all.locator('[data-es-transfer-add-all]').click();assert.deepEqual(await data(all),['a','b','c','d']);await all.locator('[data-es-transfer-remove-all]').click();assert.deepEqual(await data(all),[]);
  const locked=p.locator('#demo-transfer-locked');await locked.locator('[data-es-transfer-add-all]').click();assert.deepEqual(await data(locked),['a','b']);assert.ok(await locked.locator('[data-es-transfer-available] option:disabled').count()===1);await locked.locator('[data-es-transfer-remove-all]').click();assert.deepEqual(await data(locked),[]);assert.ok(await locked.locator('[data-es-transfer-selected] option:disabled').count()===1);
  const required=p.locator('#demo-transfer-required');await required.locator('[data-es-transfer-remove-all]').click();assert.equal(await required.evaluate(e=>e.checkValidity()),false);assert.ok(await required.locator('[data-es-transfer-error]').isVisible());await required.locator('[data-es-transfer-add-all]').click();assert.equal(await required.evaluate(e=>e.checkValidity()),true);assert.ok(await required.locator('[data-es-transfer-error]').isHidden());await required.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('#demo-transfer-required [data-es-transfer-count]').textContent==='1');assert.deepEqual(await data(required),['b']);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'transfer-lists.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/transfer-lists.html');assert.ok(await native.locator('#demo-transfer-basic select[data-es-transfer-source]').isVisible());assert.ok(await native.locator('#demo-transfer-basic [data-es-transfer-panel]').isHidden());}finally{await native.close();}
});

test('text counters follow native maxlength units and adaptive textareas reset and stay bounded',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/text-fields.html');
  const basic=p.locator('#demo-text-count'),field=basic.locator('[data-es-text-input]'),count=basic.locator('[data-es-text-count]');
  await field.fill('A😀');assert.equal(await count.textContent(),'3');assert.match(await field.getAttribute('aria-describedby'),/text-count-counter/);assert.deepEqual(await basic.evaluate(e=>[...new FormData(e)]),[['message','A😀']]);
  const remaining=p.locator('#demo-text-remaining'),summary=remaining.locator('[data-es-text-input]');await summary.fill('123456789012345');assert.equal(await remaining.getAttribute('data-es-text-limit'),'near');assert.equal(await remaining.locator('[data-es-text-count]').textContent(),'5');await summary.fill('12345678901234567890');assert.equal(await remaining.getAttribute('data-es-text-limit'),'full');assert.equal(await remaining.locator('[data-es-text-count]').textContent(),'0');await summary.evaluate(e=>{e.value='x'.repeat(22);e.dispatchEvent(new Event('input',{bubbles:true}));});assert.equal(await remaining.getAttribute('data-es-text-limit'),'over');assert.equal(await remaining.locator('[data-es-text-count]').textContent(),'-2');
  const adaptive=p.locator('#demo-text-adaptive textarea'),start=(await adaptive.boundingBox()).height;await adaptive.fill('Ligne 1\nLigne 2\nLigne 3\nLigne 4\nLigne 5\nLigne 6');assert.ok((await adaptive.boundingBox()).height>start);
  const prefilled=p.locator('#demo-text-prefilled textarea');await prefilled.fill('Ligne\n'.repeat(100));const bound=await prefilled.evaluate(e=>({height:e.getBoundingClientRect().height,max:parseFloat(getComputedStyle(e).maxHeight),scroll:e.scrollHeight,client:e.clientHeight}));assert.ok(bound.height<=bound.max+1&&bound.scroll>bound.client,JSON.stringify(bound));await prefilled.fill('Court');assert.ok((await prefilled.boundingBox()).height<bound.height);
  const reset=p.locator('#demo-text-reset');await reset.locator('textarea').fill('Nouveau texte');await reset.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('#demo-text-reset [data-es-text-count]').textContent==='14');assert.equal(await reset.locator('textarea').inputValue(),'Texte initial.');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'text-fields.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);}
 }finally{await p.close();}
 const fallback=await f.browser.newPage({viewport:{width:390,height:780}});
 try{
  await fallback.addInitScript(()=>{const original=CSS.supports.bind(CSS);CSS.supports=(...args)=>args[0]==='field-sizing'?false:original(...args);});
  await fallback.goto(origin+'/EnderStyle/text-fields.html');await fallback.addStyleTag({content:'.es-text-field--adaptive textarea{field-sizing:fixed!important}'});
  const textarea=fallback.locator('#demo-text-prefilled textarea');await textarea.fill('Court');const start=(await textarea.boundingBox()).height;await textarea.fill('Ligne\n'.repeat(60));const end=(await textarea.boundingBox()).height;assert.ok(end>start);assert.ok(await textarea.evaluate(e=>e.scrollHeight>e.clientHeight));await textarea.fill('Court');assert.ok((await textarea.boundingBox()).height<end);
 }finally{await fallback.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/text-fields.html');assert.ok(await native.locator('#demo-text-count input').isVisible());assert.ok(await native.locator('#demo-text-count [data-es-text-counter]').isHidden());assert.equal(await native.locator('#demo-text-count input').getAttribute('maxlength'),'30');assert.equal(await native.locator('#demo-text-count input').getAttribute('aria-describedby'),'text-count-constraint');}
 finally{await native.close();}
});
test('description lists retain native term/value pairs and adapt within narrow containers',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/detail-lists.html');assert.equal(await p.locator('main [data-doc-preview] dl.es-detail-list').count(),6);
  assert.equal(await p.locator('#demo-detail-basic dt').count(),3);assert.equal(await p.locator('#demo-detail-basic dd').count(),3);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const row=p.locator('#demo-detail-basic .es-detail-list__row').first();assert.equal(await row.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
  await p.setViewportSize({width:1920,height:950});assert.equal(await row.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
  await p.locator('#demo-detail-basic').evaluate(e=>e.style.width='200px');assert.equal(await row.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),1);
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'detail-lists.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
});

test('native scroll regions expose logical boundaries, vertical controls, RTL and no-JS scrolling',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
 try{
  await p.goto(origin+'/EnderStyle/scroll-regions.html');
  const basic=p.locator('#demo-scroll-inline'),viewport=basic.locator('[data-es-scroll-viewport]'),next=basic.locator('[data-es-scroll-next]'),prev=basic.locator('[data-es-scroll-prev]');
  assert.equal(await prev.getAttribute('aria-disabled'),'true');assert.equal(await next.getAttribute('aria-disabled'),'false');assert.ok(await viewport.evaluate(e=>e.scrollWidth>e.clientWidth));
  await next.click();await p.waitForFunction(()=>document.querySelector('#demo-scroll-inline [data-es-scroll-viewport]').scrollLeft>0);await p.waitForFunction(()=>document.querySelector('#demo-scroll-inline [data-es-scroll-prev]').getAttribute('aria-disabled')==='false');
  await viewport.evaluate(e=>e.scrollLeft=e.scrollWidth);await p.waitForFunction(()=>document.querySelector('#demo-scroll-inline').hasAttribute('data-es-scroll-end'));assert.equal(await next.getAttribute('aria-disabled'),'true');
  await next.evaluate(e=>e.click());assert.equal(await next.getAttribute('aria-disabled'),'true');
  const vertical=p.locator('#demo-scroll-block'),vport=vertical.locator('[data-es-scroll-viewport]');assert.ok(await vport.evaluate(e=>e.scrollHeight>e.clientHeight));await vertical.locator('[data-es-scroll-next]').click();await p.waitForFunction(()=>document.querySelector('#demo-scroll-block [data-es-scroll-viewport]').scrollTop>0);
  const rtl=p.locator('#demo-scroll-rtl'),rport=rtl.locator('[data-es-scroll-viewport]');await rtl.locator('[data-es-scroll-next]').click();await p.waitForFunction(()=>document.querySelector('#demo-scroll-rtl [data-es-scroll-viewport]').scrollLeft<0);assert.ok(await rport.evaluate(e=>e.scrollLeft<0));
  const compact=p.locator('#demo-scroll-compact');await compact.locator('[data-es-scroll-next]').click();assert.ok(await compact.locator('[data-es-scroll-viewport]').evaluate(e=>e.scrollLeft>0));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'scroll-regions.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/scroll-regions.html');const viewport=native.locator('#demo-scroll-inline [data-es-scroll-viewport]');await viewport.focus();await native.keyboard.press('ArrowRight');assert.ok(await viewport.evaluate(e=>e.scrollWidth>e.clientWidth));assert.ok(await native.locator('#demo-scroll-inline [data-es-scroll-controls]').isHidden());}finally{await native.close();}
});
test('native image comparison updates reveal without replacing media, includes vertical and RTL fallback',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/image-compare.html');const basic=p.locator('#demo-compare-basic'),range=basic.locator('input[type=range]'),stage=basic.locator('[data-es-compare-stage]');
  assert.equal(await stage.evaluate(e=>e.style.getPropertyValue('--es-compare-position')),'50%');assert.equal(await basic.locator('[data-es-compare-layer] svg[role=img]').count(),2);
  await range.focus();await p.keyboard.press('End');assert.equal(await stage.evaluate(e=>e.style.getPropertyValue('--es-compare-position')),'100%');await p.keyboard.press('Home');assert.equal(await stage.evaluate(e=>e.style.getPropertyValue('--es-compare-position')),'0%');
  const vertical=p.locator('#demo-compare-vertical');await vertical.locator('input').fill('40');assert.equal(await vertical.locator('[data-es-compare-output]').textContent(),'40');assert.match(await vertical.locator('[data-es-compare-layer]').first().evaluate(e=>getComputedStyle(e).clipPath),/60%/);
  const reset=p.locator('#demo-compare-start');await reset.locator('input').fill('90');await reset.getByRole('button',{name:'Réinitialiser'}).click();assert.equal(await reset.locator('input').inputValue(),'25');assert.equal(await reset.locator('[data-es-compare-output]').textContent(),'25');
  const rtl=p.locator('#demo-compare-rtl');await rtl.locator('input').fill('30');assert.match(await rtl.locator('[data-es-compare-layer]').first().evaluate(e=>getComputedStyle(e).clipPath),/70%/);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'image-compare.html');assert.equal(await p.locator('main [data-doc-preview]').count(),5);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/image-compare.html');const b=native.locator('#demo-compare-basic');assert.ok(await b.locator('[data-es-compare-controls]').isHidden());assert.equal(await b.locator('[data-es-compare-layer]:visible').count(),2);assert.equal(await b.locator('[data-es-compare-layer]').first().evaluate(e=>getComputedStyle(e).clipPath),'none');}finally{await native.close();}
});
test('native image galleries open accessible dialogs, navigate and preserve native links',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/lightbox.html');
  const g=p.locator('#demo-lightbox-basic'),links=g.locator('[data-es-lightbox-link]'),dialog=g.locator('dialog'),prev=g.locator('[data-es-lightbox-prev]'),next=g.locator('[data-es-lightbox-next]');
  for(const [selector,ratio] of [['#demo-lightbox-basic',16/9],['#demo-lightbox-square',1]])assert.ok(await p.locator(selector+' [data-es-lightbox-link] img').first().evaluate((e,ratio)=>Math.abs(e.clientWidth/e.clientHeight-ratio)<.03,ratio),selector);
  await links.first().focus();await p.keyboard.press('Enter');assert.ok(await dialog.isVisible());assert.match(await g.locator('[data-es-lightbox-image]').getAttribute('src'),/crepuscule.svg$/);assert.equal(await prev.getAttribute('aria-disabled'),'true');assert.equal(await g.locator('[data-es-lightbox-status]').textContent(),'1 / 3');
  await p.keyboard.press('ArrowRight');assert.equal(await g.locator('[data-es-lightbox-status]').textContent(),'2 / 3');await p.keyboard.press('End');assert.equal(await next.getAttribute('aria-disabled'),'true');assert.equal(await g.locator('[data-es-lightbox-status]').textContent(),'3 / 3');
  await p.keyboard.press('Escape');await p.waitForFunction(()=>document.activeElement===document.querySelector('#demo-lightbox-basic [data-es-lightbox-link]'));assert.ok(await dialog.isHidden());
  const loop=p.locator('#demo-lightbox-loop');await loop.locator('[data-es-lightbox-link]').last().click();await loop.locator('[data-es-lightbox-next]').click();assert.equal(await loop.locator('[data-es-lightbox-status]').textContent(),'1 / 3');await p.keyboard.press('Escape');
  const single=p.locator('#demo-lightbox-single');await single.locator('[data-es-lightbox-link]').click();assert.ok(await single.locator('[data-es-lightbox-prev]').isHidden());await single.getByRole('button',{name:'Fermer'}).click();assert.ok(await single.locator('dialog').isHidden());
  const rtl=p.locator('#demo-lightbox-backdrop');await rtl.locator('[data-es-lightbox-link]').first().click();await p.keyboard.press('ArrowLeft');assert.equal(await rtl.locator('[data-es-lightbox-status]').textContent(),'2 / 3');await p.mouse.click(1,1);await rtl.locator('dialog').waitFor({state:'hidden'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'lightbox.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);await p.locator('#demo-lightbox-basic [data-es-lightbox-link]').first().click();assert.ok(await p.locator('#demo-lightbox-basic [data-es-lightbox-image]').evaluate(e=>e.complete&&e.naturalWidth>0)||await p.waitForFunction(()=>document.querySelector('#demo-lightbox-basic [data-es-lightbox-image]').naturalWidth>0));}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/lightbox.html');await native.locator('#demo-lightbox-basic [data-es-lightbox-link]').first().click();assert.match(native.url(),/lightbox-crepuscule.svg$/);}finally{await native.close();}
});
test('native anchor helpers preserve URL fragments, focus and reduced motion without JavaScript',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'});
 try{
  await p.goto(origin+'/EnderStyle/anchor-navigation.html');const demo=p.locator('#demo-anchor-basic');
  await demo.getByRole('link',{name:/Aller à la fin/}).click();assert.match(p.url(),/#anchor-basic-end$/);assert.equal(await p.evaluate(()=>document.activeElement.id),'anchor-basic-end');assert.ok(await demo.evaluate(e=>e.scrollTop>0));
  await demo.getByRole('link',{name:/Retour en haut/}).click();assert.match(p.url(),/#anchor-basic-start$/);assert.equal(await p.evaluate(()=>document.activeElement.id),'anchor-basic-start');
  assert.equal(await p.locator('#demo-anchor-smooth').evaluate(e=>getComputedStyle(e).scrollBehavior),'auto');
  assert.equal(await p.locator('#anchor-target-start').evaluate(e=>getComputedStyle(e).scrollMarginBlockStart),'16px');assert.equal(await p.locator('#demo-anchor-offset').evaluate(e=>getComputedStyle(e).scrollPaddingBlockStart),'16px');
  assert.equal(await p.locator('#demo-anchor-sticky .es-anchor-back--sticky').evaluate(e=>getComputedStyle(e).position),'sticky');
  const skip=p.locator('#demo-anchor-skip .es-sr-only-focusable');await skip.focus();assert.ok(await skip.isVisible());await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'anchor-skip-end');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'anchor-navigation.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/anchor-navigation.html');await native.locator('#demo-anchor-basic a').first().click();assert.match(native.url(),/#anchor-basic-end$/);assert.equal(await native.evaluate(()=>document.activeElement.id),'anchor-basic-end');}finally{await native.close();}
});
test('native repeatable field groups preserve form values, unique labels and row limits',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/repeat-fields.html');
  const g=p.locator('#demo-repeat-contacts'),rows=g.locator('[data-es-repeat-list] > [data-es-repeat-row]'),add=g.locator('[data-es-repeat-add]');
  assert.equal(await rows.count(),1);assert.equal(await rows.first().locator('[data-es-repeat-remove]').getAttribute('aria-disabled'),'true');
  await rows.first().locator('input[type=text]').fill('Kizuna');await add.click();assert.equal(await rows.count(),2);assert.equal(await rows.nth(1).locator('input[type=text]').evaluate(e=>e===document.activeElement),true);
  await rows.nth(1).locator('input[type=text]').fill('Nova');await rows.nth(1).locator('input[type=email]').fill('nova@example.org');
  assert.equal(await rows.first().locator('input[type=text]').inputValue(),'Kizuna');
  assert.deepEqual(await g.evaluate(e=>[...new FormData(e)].map(([k,v])=>[k,v])),[['contacts[0][name]','Kizuna'],['contacts[0][email]','atlas@example.org'],['contacts[1][name]','Nova'],['contacts[1][email]','nova@example.org']]);
  await rows.first().locator('[data-es-repeat-remove]').click();assert.equal(await rows.count(),1);assert.equal(await rows.first().locator('input[type=text]').inputValue(),'Nova');assert.equal(await rows.first().locator('input[type=text]').evaluate(e=>e===document.activeElement),true);
  await add.click();assert.equal(await rows.last().locator('input[type=text]').getAttribute('id'),'contacts-2-name');
  assert.ok(await g.evaluate(e=>[...e.querySelectorAll('label[for]')].every(l=>l.control?.id===l.htmlFor)));
  await g.getByRole('button',{name:'Réinitialiser les valeurs'}).click();assert.equal(await rows.count(),2);assert.equal(await rows.first().locator('input[type=text]').inputValue(),'');
  const limits=p.locator('#demo-repeat-limits');await limits.locator('[data-es-repeat-add]').click();assert.equal(await limits.locator('[data-es-repeat-list] > *').count(),3);assert.equal(await limits.locator('[data-es-repeat-add]').getAttribute('aria-disabled'),'true');await limits.locator('[data-es-repeat-add]').evaluate(e=>e.click());assert.equal(await limits.locator('[data-es-repeat-list] > *').count(),3);
  const empty=p.locator('#demo-repeat-empty');await empty.locator('[data-es-repeat-add]').click();await empty.locator('[data-es-repeat-remove]').click();assert.equal(await empty.locator('[data-es-repeat-list] > *').count(),0);assert.equal(await empty.locator('[data-es-repeat-add]').evaluate(e=>e===document.activeElement),true);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await p.evaluate(()=>{let ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size;}));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'repeat-fields.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/repeat-fields.html');const g=native.locator('#demo-repeat-contacts');assert.ok(await g.locator('input[type=text]').first().isVisible());assert.ok(await g.locator('[data-es-repeat-add]').isHidden());}finally{await native.close();}
});
test('native search fields clear only the value, emit events, keep focus and respect native form state',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/search-fields.html');const basic=p.locator('#demo-search-basic'),input=basic.locator('input'),clear=basic.locator('[data-es-search-clear]');
  await basic.evaluate(e=>{e.dataset.events='';for(const ev of ['input','change','submit','enderstyle:search-clear'])e.addEventListener(ev,()=>e.dataset.events+=ev+',');});
  assert.ok(await clear.isVisible());await clear.click();assert.equal(await input.inputValue(),'');assert.equal(await basic.getAttribute('data-events'),'input,change,enderstyle:search-clear,');assert.ok(await clear.isHidden());assert.equal(await input.evaluate(e=>e===document.activeElement),true);
  await input.fill('test');assert.ok(await clear.isVisible());await input.evaluate(e=>{e.readOnly=true;});await clear.waitFor({state:'hidden'});await input.evaluate(e=>{e.readOnly=false;});await clear.waitFor({state:'visible'});
  const submit=p.locator('#demo-search-submit');await submit.evaluate(e=>e.addEventListener('submit',ev=>{ev.preventDefault();e.dataset.submitted='1';}));await submit.locator('[data-es-search-clear]').click();assert.equal(await submit.getAttribute('data-submitted'),null);await submit.getByRole('button',{name:'Rechercher'}).click();assert.equal(await submit.getAttribute('data-submitted'),'1');
  const compact=p.locator('#demo-search-compact');await compact.locator('[data-es-search-clear]').click();await compact.getByRole('button',{name:'Réinitialiser'}).click();await compact.locator('[data-es-search-clear]').waitFor({state:'visible'});assert.equal(await compact.locator('input').inputValue(),'Vega');
  const disabled=p.locator('#demo-search-disabled');assert.ok(await disabled.locator('input').isDisabled());assert.ok(await disabled.locator('[data-es-search-clear]').isHidden());await disabled.locator('fieldset').evaluate(e=>e.disabled=false);await disabled.locator('[data-es-search-clear]').waitFor({state:'visible'});
  await p.setViewportSize({width:1280,height:950});assert.ok(await compact.evaluate(e=>e.clientWidth<=18*parseFloat(getComputedStyle(document.documentElement).fontSize)+1));await p.setViewportSize({width:320,height:780});
  const rtl=p.locator('#demo-search-rtl');assert.ok(await rtl.locator('[data-es-search-clear]').evaluate(e=>e.getBoundingClientRect().left-e.parentElement.getBoundingClientRect().left<10));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'search-fields.html');assert.equal(await p.locator('main [data-doc-preview]').count(),7);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/search-fields.html');const b=native.locator('#demo-search-basic');assert.ok(await b.locator('input[type=search]').isVisible());assert.ok(await b.locator('[data-es-search-clear]').isHidden());}finally{await native.close();}
});
test('conditional native fields participate in validation and form data only when active',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/conditional-fields.html');
  const g=p.locator('#demo-condition-select'),select=g.locator('select'),email=g.locator('#contact-email-input'),phone=g.locator('#contact-phone-input');
  assert.ok(await email.isVisible());assert.ok(await phone.isHidden());assert.ok(await phone.isDisabled());assert.equal(await phone.getAttribute('required'),null);assert.ok(await email.evaluate(e=>e.required));assert.equal(await g.evaluate(e=>e.checkValidity()),false);
  await email.fill('atlas@example.org');assert.equal(await g.evaluate(e=>e.checkValidity()),true);
  assert.deepEqual(await g.evaluate(e=>[...new FormData(e)]),[['choice','email'],['contact-email','atlas@example.org']]);
  await select.selectOption('phone');assert.ok(await email.isHidden());assert.ok(await email.isDisabled());assert.ok(await phone.isVisible());assert.ok(await phone.evaluate(e=>e.required));await phone.fill('000000');assert.deepEqual(await g.evaluate(e=>[...new FormData(e)]),[['choice','phone'],['contact-phone','000000']]);
  await select.selectOption('email');assert.equal(await email.inputValue(),'atlas@example.org');await g.getByRole('button',{name:'Réinitialiser'}).click();await email.waitFor({state:'visible'});assert.equal(await email.inputValue(),'');
  const checkbox=p.locator('#demo-condition-checkbox');await checkbox.getByRole('checkbox',{name:'Alertes'}).check();assert.equal(await checkbox.locator('fieldset:visible').count(),2);await checkbox.getByRole('checkbox',{name:'Actualités'}).uncheck();assert.equal(await checkbox.locator('fieldset:visible').count(),1);
  const empty=p.locator('#demo-condition-empty');assert.ok(await empty.locator('[data-es-condition-empty]').isVisible());await empty.locator('select').selectOption('fr');assert.ok(await empty.locator('[data-es-condition-empty]').isHidden());
  const any=p.locator('#demo-condition-any');await any.locator('select').selectOption('team');assert.ok(await any.locator('#plan-paid-input').isVisible());assert.ok(await any.locator('#plan-basic-input').isHidden());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'conditional-fields.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/conditional-fields.html');const g=native.locator('#demo-condition-select');assert.equal(await g.locator('fieldset:visible').count(),2);assert.equal(await g.locator('input:enabled').count(),2);}finally{await native.close();}
});
test('native file fields show metadata, remove files without reading and preserve native file selection',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{
  await p.goto(origin+'/EnderStyle/file-fields.html');
  const g=p.locator('#demo-file-remove'),input=g.locator('input[type=file]'),list=g.locator('[data-es-file-list]');
  const files=[{name:'atlas.txt',mimeType:'text/plain',buffer:Buffer.from('abc')},{name:'<b>long-name</b>.txt',mimeType:'text/plain',buffer:Buffer.from('12345')}];
  // Browser File names cannot contain slashes, so use an HTML-looking name without path separators.
  files[1].name='<img src=x>.txt';
  await input.setInputFiles(files);assert.equal(await list.locator('li').count(),2);assert.equal(await list.locator('.es-file-field__name').nth(1).textContent(),files[1].name);assert.equal(await list.locator('img').count(),0);assert.ok(await list.locator('.es-file-field__size').first().textContent());
  await list.locator('[data-es-file-remove]').first().click();assert.equal(await list.locator('li').count(),1);assert.deepEqual(await input.evaluate(e=>[...e.files].map(f=>f.name)),[files[1].name]);assert.deepEqual(await g.evaluate(e=>[...new FormData(e)].map(([k,f])=>[k,f.name])),[['files',files[1].name]]);
  await g.getByRole('button',{name:'Tout effacer'}).click();assert.ok(await list.isHidden());assert.equal(await input.evaluate(e=>e.files.length),0);assert.equal(await input.evaluate(e=>e===document.activeElement),true);
  await input.setInputFiles(files);await g.getByRole('button',{name:'Réinitialiser'}).click();await list.waitFor({state:'hidden'});assert.equal(await input.evaluate(e=>e.files.length),0);
  const single=p.locator('#demo-file-single');await single.locator('input').setInputFiles(files[0]);assert.equal(await single.locator('li').count(),1);assert.equal(await single.locator('[data-es-file-remove]').count(),0);
  const compact=p.locator('#demo-file-compact');await compact.locator('input').setInputFiles({name:'very-long-'+ 'x'.repeat(100)+'.txt',mimeType:'text/plain',buffer:Buffer.from('a')});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await compact.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.equal(await p.locator('#demo-file-accept input').getAttribute('accept'),'.png,.svg,image/jpeg');assert.ok(await p.locator('#demo-file-disabled input').isDisabled());
  for(const lang of ['en/','es/','pt/']){await p.goto(origin+'/EnderStyle/'+lang+'file-fields.html');assert.equal(await p.locator('main [data-doc-preview]').count(),6);}
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:780}});
 try{await native.goto(origin+'/EnderStyle/file-fields.html');const g=native.locator('#demo-file-single');assert.ok(await g.locator('input[type=file]').isVisible());assert.ok(await g.locator('[data-es-file-list]').isHidden());}finally{await native.close();}
});

test('new logical positioning utility demos and Sass scales are available in all four locales',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  for(const lang of ['','en/','es/','pt/']){
   await p.goto(origin+'/EnderStyle/'+lang+'utilities.html');
   assert.equal(await p.locator('main .doc-card').count(),20);
   for(const id of ['util-inset-responsive','util-inset-axis','util-grid-align','util-grid-content','util-order','util-stacking']){
    const card=p.locator('#'+id);assert.equal(await card.count(),1);assert.equal(await card.locator('[data-doc-preview]').count(),1);
   }
   assert.equal(await p.locator('#utility-grid-content').evaluate(e=>getComputedStyle(e).alignContent),'space-between');
   assert.equal(await p.locator('#utility-stacking').evaluate(e=>getComputedStyle(e).isolation),'isolate');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.goto(origin+'/EnderStyle/'+lang+'scss-guide.html');
   const body=await p.locator('main').textContent();for(const option of ['config-utility-insets','config-utility-z-indices','config-utility-orders','config-avatar-overlap','config-dialog-width'])assert.ok(body.includes(option),option+' absent of '+lang);
  }
 }finally{await p.close();}
});

test('Sass variable names are searchable in each locale and link to their exact guide section',async()=>{
 const p=await f.browser.newPage({viewport:{width:1280,height:800}});
 try{
  for(const lang of ['','en/','es/','pt/']){
   await p.goto(origin+'/EnderStyle/'+lang+'docs.html');
   await p.locator('[data-es-doc-global-open]').click();await p.locator('#es-doc-global-input').fill('$config-context-panel-radius');
   const result=p.locator('[data-es-doc-results] a').first();assert.ok(await result.isVisible());
   const target=await result.getAttribute('href');assert.match(target,/^scss-guide\.html#[a-zA-Z0-9_-]+$/);
   await result.click();assert.match(p.url(),/scss-guide\.html#/);
   const id=target.split('#')[1];
   assert.ok(await p.locator('#'+id).evaluate(h=>h.closest('section.doc-card')?.textContent.includes('$config-context-panel-radius')));
  }
 }finally{await p.close();}
});

test('public accessibility examples expose forced-color current state and native progress in every locale',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},forcedColors:'active',reducedMotion:'reduce'});
 try{for(const lang of ['','en/','es/','pt/','it/','ja/','de/']){
  await p.goto(origin+'/EnderStyle/'+lang+'helpers.html');
  assert.equal(await p.locator('main .doc-card').count(),8);
  const current=p.locator('#accessibility-current [aria-current=page]'),other=p.locator('#accessibility-current a').last();
  assert.notEqual(await current.evaluate(e=>getComputedStyle(e).backgroundColor),await other.evaluate(e=>getComputedStyle(e).backgroundColor));
  const progress=p.locator('#accessibility-progress-value');assert.equal(await progress.evaluate(e=>getComputedStyle(e).appearance),'auto');
  assert.equal(await progress.evaluate(e=>e.value),60);assert.equal(await p.locator('#accessibility-loading .es-spinner').evaluate(e=>getComputedStyle(e).animationName),'none');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }}finally{await p.close();}
});


test('native media players keep original controls, load local files and fit all themes and languages',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});
 try{
  for(const lang of ['','en/','es/','pt/','it/','ja/','de/']){
   await p.goto(origin+'/EnderStyle/'+lang+'media-players.html');
   assert.equal(await p.locator('main [data-doc-preview]').count(),3);
   const media=p.locator('main video,main audio');assert.equal(await media.count(),3);
   for(const node of await media.all()){
    await node.evaluate(e=>{e.muted=true;});
    await p.waitForFunction(e=>e.readyState>=1||e.error,await node.elementHandle());
    const state=await node.evaluate(e=>({paused:e.paused,controls:e.controls,autoplay:e.autoplay,error:e.error?.message,src:e.currentSrc,description:document.getElementById(e.getAttribute('aria-describedby'))?.textContent}));
    assert.ok(state.paused&&state.controls&&!state.autoplay&&!state.error&&state.description,JSON.stringify(state));
    assert.match(state.src,/\/EnderStyle\/Assets\/Media\/(orbit\.webm|taps\.wav)$/);
    const id=await node.evaluate(e=>e.closest('[data-doc-preview]').dataset.docPreview);
    const snippet=await p.locator('#source-'+id).textContent();assert.ok(snippet.includes(await node.getAttribute('aria-label'))&&snippet.includes(state.description));
   }
  }
  for(const theme of ['light','dark','ender']){
   await p.evaluate(t=>document.documentElement.dataset.esTheme=t,theme);
   await p.setViewportSize({width:320,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.ok(await p.locator('main video,main audio').evaluateAll(nodes=>nodes.every(e=>{const b=e.getBoundingClientRect(),c=e.closest('figure').getBoundingClientRect();return b.width>0&&b.left>=c.left-1&&b.right<=c.right+1;})));
  }
  await p.setViewportSize({width:1440,height:900});
  const video=p.locator('#native-video video');const audio=p.locator('#native-audio audio');
  for(const node of [video,audio]){
   await node.evaluate(async e=>{e.muted=true;await e.play();});
   await p.waitForFunction(e=>e.currentTime>.15,await node.elementHandle());
   await node.evaluate(e=>e.pause());assert.ok(await node.evaluate(e=>e.paused));
   await node.evaluate(e=>{e.currentTime=.8;});await p.waitForFunction(e=>!e.seeking&&Math.abs(e.currentTime-.8)<.2,await node.elementHandle(),{timeout:5000});
  }
  assert.ok(await video.evaluate(e=>e.videoWidth===640&&e.videoHeight===360));
 }finally{await p.close();}
 const native=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:900}});
 try{await native.goto(origin+'/EnderStyle/media-players.html');assert.equal(await native.locator('main video[controls],main audio[controls]').count(),3);assert.ok(await native.locator('#native-video figcaption').isVisible());}finally{await native.close();}
});
