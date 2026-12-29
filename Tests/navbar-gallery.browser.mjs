import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,openDemoTheme,closeDemoTheme} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('twenty-five examples have exact selectable HTML, unique panels, accessible tone contrast and geometry',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  const check=await p.evaluate(()=>{
   const previews=[...document.querySelectorAll('[data-gallery-preview]')];
   function lum(v){const c=v.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
   return previews.map(preview=>{
    const nav=preview.querySelector('nav'),slug=preview.dataset.galleryPreview;
    const source=document.getElementById('code-'+slug).value;
    const parsed=new DOMParser().parseFromString(source,'text/html').querySelector('nav');
    const style=getComputedStyle(nav),link=nav.querySelector('.es-navbar__link:not([aria-current])');
    const colors=getComputedStyle(link);const colored=nav.hasAttribute('data-es-navbar-tone');
    const l=colored?lum(colors.color):0,b=colored?lum(style.backgroundColor):0;
    return {slug,height:nav.getBoundingClientRect().height,markup:parsed.className===nav.className&&parsed.querySelector('[aria-controls]').getAttribute('aria-controls')===nav.querySelector('[aria-controls]').getAttribute('aria-controls')&&parsed.querySelectorAll('a,button,input,summary').length===nav.querySelectorAll('a,button,input,summary').length,contrast:colored?(Math.max(l,b)+.05)/(Math.min(l,b)+.05):10};
   });
  });
  assert.equal(check.length,25);
  for(const x of check){assert.ok(x.markup,x.slug);assert.ok(x.contrast>=4.5,x.slug+': '+x.contrast);if(x.slug!=='double-level')assert.ok(x.height>=50&&x.height<=55,x.slug+': '+x.height);}
  const centered=await p.locator('#center-brand nav').evaluate(nav=>{const a=nav.getBoundingClientRect(),b=nav.querySelector('.es-navbar__brand').getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2);});assert.ok(centered<2);
  assert.equal(await p.locator('#double-level .es-navbar__subnav').isVisible(),true);
  await p.locator('#search-account .es-dropdown summary').click();assert.equal(await p.locator('#search-account .es-dropdown__panel').isVisible(),true);
  await p.locator('#simple .gallery-code summary').click();assert.ok((await p.locator('#code-simple').inputValue()).includes('panel-simple'));assert.equal(await p.locator('#highlight-simple code').textContent(),await p.locator('#code-simple').inputValue());assert.ok(await p.locator('#highlight-simple .es-syntax-tag').count()>0);
  const ids=await p.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(ids.length,new Set(ids).size);
 }finally{await p.close();}
});
test('global and scoped themes remain independent and navbars work on narrow screens',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:780}});
 try{await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  await openDemoTheme(p);await p.getByRole('group',{name:'Thème de la page'}).getByRole('button',{name:'Clair'}).click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'light');assert.equal(await p.locator('#theme-ender-example').getAttribute('data-es-theme'),'ender');await closeDemoTheme(p);
  await p.getByRole('group',{name:'Thème local'}).getByRole('button',{name:'Sombre'}).click();assert.equal(await p.locator('#theme-ender-example').getAttribute('data-es-theme'),'dark');assert.equal(await p.locator('html').getAttribute('data-es-theme'),'light');
  for(const slug of ['center-brand','glass','double-level','gold','ender']){
   const n=p.locator('#'+slug+' nav').first(),toggle=n.locator('[data-es-navbar-toggle]');
   await toggle.click();await n.locator('.es-navbar__panel').waitFor({state:'visible'});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+slug);await toggle.click();
  }
  await p.locator('#simple .gallery-code summary').click();assert.ok(await p.locator('#highlight-simple').isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('copy control passes exact displayed source to browser clipboard',async()=>{
 const p=await f.browser.newPage({viewport:{width:1200,height:800}});
 try{await p.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{globalThis.__esClipboard=text;},readText:async()=>globalThis.__esClipboard}});});await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  await p.locator('#simple .gallery-code summary').click();const code=await p.locator('#code-simple').inputValue();
  await p.locator('#simple button[data-copy-code]').click();await p.locator('#simple [role=status]').waitFor({state:'visible'});
  await p.waitForFunction(()=>document.querySelector('#simple [role=status]').textContent==='Code copié.');
  assert.equal((await p.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r\n','\n'),code);
 }finally{await p.close();}
});
test('text only, logo only and combined brand remain inside the navbar with accessible names',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  assert.equal(await p.locator('#simple .es-navbar__brand img').count(),0);
  assert.equal(await p.locator('#simple .es-navbar__brand').textContent(),'EnderStyle');
  for(const slug of ['logo-only','logo-text']){
   const nav=p.locator('#'+slug+' nav'),brand=nav.locator('.es-navbar__brand'),img=brand.locator('img');
   await img.evaluate(e=>e.decode());assert.ok(await img.evaluate(e=>e.naturalWidth>0));
   assert.equal(await brand.evaluate(e=>e.closest('nav')!==null),true);
   assert.equal(await brand.getAttribute('href'),'#'+slug);
   assert.equal(await nav.getByRole('link',{name:'Ender',exact:true}).count(),1);
   const a=await nav.boundingBox(),b=await img.boundingBox();assert.ok(a.height>=50&&a.height<=54);
   assert.ok(b.y>=a.y && b.y+b.height<=a.y+a.height);assert.ok(b.height<=44);
   const distortion=await img.evaluate(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width/r.height-e.naturalWidth/e.naturalHeight);});assert.ok(distortion<.05);
  }
  await p.setViewportSize({width:320,height:780});for(const slug of ['logo-only','logo-text']){const nav=p.locator('#'+slug+' nav');await nav.locator('[data-es-navbar-toggle]').waitFor({state:'visible'});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await nav.locator('.es-navbar__brand').isVisible(),true);}
 }finally{await p.close();}
});
test('gallery preserves source textbox in native no-JS mode',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:375,height:800}});
 try{await p.goto(f.url.replace('index.html','navbar-variantes.html'));await p.locator('#simple .gallery-code summary').click();assert.equal(await p.locator('#code-simple').isVisible(),true);assert.equal(await p.locator('#highlight-simple').isVisible(),false);assert.ok((await p.locator('#code-simple').inputValue()).includes('<nav class="es-navbar'));}finally{await p.close();}
});

test('transparent navbar variants preserve foreground-only active state and field-like modal search',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{
  await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  for(const theme of ['light','dark','ender']){
   await p.evaluate(t=>document.documentElement.setAttribute('data-es-theme',t),theme);
   for(const slug of ['clear-glass','clear-opaque','clear-rounded']){
    const n=p.locator('#'+slug+' nav'), active=n.locator('.es-navbar__link[aria-current]'), other=n.locator('.es-navbar__link:not([aria-current])').first(),trigger=n.locator('.es-navbar__search-trigger');
    const bg=e=>e.evaluate(el=>getComputedStyle(el).backgroundColor);
    assert.equal(await bg(active),'rgba(0, 0, 0, 0)');
    assert.notEqual(await active.evaluate(el=>getComputedStyle(el).color),await other.evaluate(el=>getComputedStyle(el).color));
    await other.hover();assert.equal(await bg(other),'rgba(0, 0, 0, 0)');
    assert.equal(await bg(trigger),'rgba(0, 0, 0, 0)');
    await trigger.click();const modal=n.locator('dialog');assert.ok(await modal.isVisible());assert.ok(await modal.locator('input').evaluate(el=>el===document.activeElement));await p.keyboard.press('Escape');assert.ok(!(await modal.isVisible()));
   }
  }
  await p.setViewportSize({width:320,height:780});
  for(const slug of ['clear-glass','clear-opaque','clear-rounded']){
   const n=p.locator('#'+slug+' nav');await n.locator('[data-es-navbar-toggle]').click();assert.ok(await n.locator('.es-navbar__search-trigger').isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await n.locator('[data-es-navbar-toggle]').click();
  }
 }finally{await p.close();}
});

test('six centered search variants offer optional scoped Alt S shortcuts without overlap',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});
 try{
  await p.goto(f.url.replace('index.html','navbar-variantes.html'));
  for(const slug of ['clear-glass','clear-opaque','clear-rounded','clear-glass-key','clear-opaque-key','clear-rounded-key']){
   const n=p.locator('#'+slug+' nav'),trigger=n.locator('.es-navbar__search-trigger');
   const bounds=await n.evaluate(nav=>{const box=nav.getBoundingClientRect(),search=nav.querySelector('.es-navbar__search-trigger').getBoundingClientRect(),links=nav.querySelector('.es-navbar__links').getBoundingClientRect(),actions=nav.querySelector('.es-navbar__actions').getBoundingClientRect();return {delta:Math.abs((box.left+box.right-search.left-search.right)/2),gap1:search.left-links.right,gap2:actions.left-search.right};});
   assert.ok(bounds.delta<1.5&&bounds.gap1>=0&&bounds.gap2>=0,slug+' '+JSON.stringify(bounds));
   assert.equal(await trigger.locator('kbd').count(),slug.endsWith('-key')?1:0);
   if(slug.endsWith('-key')){
    assert.equal(await trigger.locator('kbd').textContent(),'Alt S');
    await trigger.focus();await p.keyboard.press('Alt+s');await n.locator('dialog').waitFor({state:'visible'});assert.equal(await p.locator('dialog[open]').count(),1);await p.keyboard.press('Escape');await n.locator('dialog').waitFor({state:'hidden'});
   }
  }
  await p.setViewportSize({width:320,height:780});
  for(const slug of ['clear-glass-key','clear-opaque-key','clear-rounded-key']){
    const n=p.locator('#'+slug+' nav');await n.locator('[data-es-navbar-toggle]').click();assert.ok(await n.locator('.es-navbar__search-shortcut').isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await n.locator('[data-es-navbar-toggle]').click();
  }
 }finally{await p.close();}
});
