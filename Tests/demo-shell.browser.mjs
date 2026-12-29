import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,openDemoTheme,closeDemoTheme} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('all documentation pages use the approved shared shell and navigation links',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 const pages=['index','grid','catalogue','components','controls','dropdown','flags','icons','interactions','navbar-variantes','navigation','odyssey','sidebar','syntax','utilities','construction','positionnement','examples','brands','spoilers'];
 try{for(const slug of pages){
   await p.goto(f.url.replace('index.html',slug+'.html'));
   const main=p.locator('body.es-demo-page');assert.equal(await main.count(),1,slug);
   assert.match(await main.evaluate(e=>getComputedStyle(e).backgroundImage),/linear-gradient/,slug);
   const nav=p.locator(slug==='navbar'?'#main-navbar':slug==='navbar-edges'?'#edge-top-nav':'#doc-shell-navbar');
   assert.equal(await nav.count(),1,slug);assert.equal(await nav.getByRole('link',{name:'Catalogue',exact:true}).isVisible(),true,slug);assert.equal(await nav.getByRole('link',{name:'Syntaxe',exact:true}).isVisible(),true,slug);
   assert.ok(await nav.locator('img').first().evaluate(async e=>{await e.decode();return e.naturalWidth>0;}),slug);
   assert.equal(await p.locator('.es-demo-footer').count(),1,slug);
   assert.equal(await p.locator('[data-es-theme-switcher]:not([data-es-theme-target])').count(),1,slug);assert.equal(await nav.locator('#doc-theme-menu [data-es-theme-control]').count(),4,slug);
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

test('theme icons in navbar support all four options and keyboard, including mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780},colorScheme:'dark'});
 try{await p.goto(f.url.replace('index.html','catalogue.html'));const theme=await openDemoTheme(p);
  for(const [name,value] of [['Clair','light'],['Ender','ender'],['Système','auto'],['Sombre','dark']]){
   const b=theme.getByRole('button',{name,exact:true});await b.click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),value);assert.equal(await b.getAttribute('aria-pressed'),'true');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await theme.getByRole('button',{name:'Clair'}).focus();await p.keyboard.press('Enter');assert.equal(await p.locator('html').getAttribute('data-es-theme'),'light');assert.equal(await theme.locator('button[aria-pressed=true]').count(),1);assert.equal(await theme.locator('svg').count(),4);assert.equal(await theme.locator('img').count(),0);
  await closeDemoTheme(p);await p.setViewportSize({width:1024,height:780});await p.goto(f.url.replace('index.html','navbar.html'));assert.ok((await p.locator('#main-navbar').boundingBox()).height<=54);await openDemoTheme(p);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('demo theme persists across reload and navigation on HTTP and local file pages',async()=>{
 for(const source of [f.url.replace('index.html','catalogue.html'),new URL('../Demo/catalogue.html',import.meta.url).href]){
  const p=await f.browser.newPage({viewport:{width:1440,height:950},colorScheme:'dark'});
  try{await p.goto(source);await p.locator('#doc-theme-menu').getByRole('button',{name:'Ender'}).click();await p.reload();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'ender');
   await p.locator('#doc-shell-navbar').getByRole('link',{name:'Navbars',exact:true}).click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'ender');
   await p.getByRole('group',{name:'Thème local'}).getByRole('button',{name:'Clair'}).click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'ender');
   await p.locator('#doc-theme-menu').getByRole('button',{name:'Système'}).click();await p.reload();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'auto');assert.equal(await p.locator('#doc-theme-menu button[aria-pressed=true]').getAttribute('data-es-theme-control'),'auto');
   await p.emulateMedia({colorScheme:'light'});assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'light');
  }finally{await p.close();}
 }
});

test('theme icon strokes contrast against the navbar surface in all themes',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url.replace('index.html','catalogue.html'));
 for(const name of ['Clair','Sombre','Ender','Système']){await p.locator('#doc-theme-menu').getByRole('button',{name}).click();const ratios=await p.evaluate(()=>{
  function l(rgb){return rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
  const probe=document.createElement('span');probe.style.color='var(--Es-Theme-Panel)';document.body.append(probe);const panel=getComputedStyle(probe).color;probe.remove();return [...document.querySelectorAll('#doc-theme-menu button:has(svg)')].map(b=>{const s=getComputedStyle(b),x=l(s.color),y=l(b.getAttribute('aria-pressed')==='true'?s.backgroundColor:panel);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);});
 });assert.ok(ratios.every(x=>x>=3),name+' '+ratios);} }finally{await p.close();}
});
test('shared site navbar has the example 17 silhouette, fixed top and matching corners',async()=>{const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{for(const slug of ['index','catalogue','navbar-variantes','examples']){await p.goto(f.url.replace('index.html',slug+'.html'));const n=p.locator('#doc-shell-navbar');const g=await n.evaluate(e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return {position:s.position,x:b.x,y:b.y,w:b.width,h:b.height,radius:[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius]}});assert.equal(g.position,'fixed',slug);assert.ok(g.x>=15&&g.y<1&&g.w<1440,slug);assert.deepEqual(g.radius,['0px','0px','13.6px','13.6px']);assert.ok(g.h>=50&&g.h<=54);assert.match(await n.evaluate(e=>getComputedStyle(e).backdropFilter),/blur\(10px\)/);assert.match(await n.evaluate(e=>getComputedStyle(e).backgroundColor),/0\.5/);assert.equal(await n.evaluate(e=>getComputedStyle(e).borderTopColor),'rgba(0, 0, 0, 0)');assert.notEqual(await n.evaluate(e=>getComputedStyle(e).borderBottomColor),'rgba(0, 0, 0, 0)');await p.evaluate(()=>scrollTo(0,200));assert.ok((await n.boundingBox()).y<1);}}finally{await p.close();}});
