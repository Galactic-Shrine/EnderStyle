import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('homepage presents the framework, local downloads, documentation and planned channels without false public URLs',async()=>{
 const p=await f.browser.newPage();try{for(const width of [320,375,768,1024,1440]){await p.setViewportSize({width,height:900});await p.goto(f.url);assert.ok(await p.getByRole('heading',{level:1,name:/EnderStyle/}).isVisible());assert.ok(await p.getByRole('link',{name:'Télécharger EnderStyle',exact:true}).isVisible());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);}
 await p.getByRole('link',{name:'Télécharger EnderStyle',exact:true}).click();assert.ok(p.url().endsWith('#telechargements'));
 assert.equal(await p.locator('[data-channel]').count(),4);assert.equal(await p.locator('[data-channel][data-status=planned]').count(),4);assert.equal(await p.locator('[data-channel=github-zip] a').getAttribute('href'),'https://github.com/Galactic-Shrine/EnderStyle/releases');
 assert.ok(await p.locator('#local-download').getAttribute('download')!==null);assert.ok(await p.locator('a[href="grid.html"]').isVisible());
 await p.getByRole('link',{name:'Documentation',exact:true}).click();assert.ok(p.url().endsWith('installation.html'));await p.locator('#doc-shell-navbar .es-navbar__brand').click();assert.ok(p.url().endsWith('index.html'));
 }finally{await p.close();}
});
test('local ZIP downloads valid bytes with matching checksum in HTTP; raw file URL works as well',async()=>{
 const p=await f.browser.newPage({acceptDownloads:true});try{await p.goto(f.url);const zip=p.locator('#local-download');const href=new URL(await zip.getAttribute('href'),p.url()).href;
 const response=await p.request.get(href);assert.equal(response.status(),200);const bytes=await response.body();assert.equal(bytes.subarray(0,4).toString('hex'),'504b0304');const sha=await(await p.request.get(href+'.sha256')).text();assert.equal(createHash('sha256').update(bytes).digest('hex'),sha.split(/\s+/)[0]);
 for(const source of [f.url,new URL('../Demo/index.html',import.meta.url).href]){await p.goto(source);const promise=p.waitForEvent('download');await p.locator('#local-download').click();const file=await promise;assert.equal(await file.failure(),null);assert.equal(createHash('sha256').update(await readFile(await file.path())).digest('hex'),sha.split(/\s+/)[0]);}
 }finally{await p.close();}
});
test('quickstart code is inert, colorized and copyable',async()=>{
 const p=await f.browser.newPage({viewport:{width:375,height:900}});try{await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{globalThis.__copy=text;}}}));await p.goto(f.url);const code=p.locator('#home-quickstart');assert.ok(await code.locator('.es-syntax-tag').count()>0);assert.equal(await code.locator('script,link').count(),0);await p.locator('[data-doc-copy=home-quickstart]').click();await p.waitForFunction(()=>globalThis.__copy!==undefined);assert.equal(await p.evaluate(()=>globalThis.__copy),await code.textContent());}finally{await p.close();}
});

test('homepage halo scrolls away while the diagonal theme and navbar stay fixed',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:950}});try{await p.goto(f.url);for(const theme of ['Clair','Sombre','Ender','Système']){await p.locator('#doc-theme-menu').getByRole('button',{name:theme}).click();const style=await p.locator('body').evaluate(e=>({layers:getComputedStyle(e).backgroundImage,attachment:getComputedStyle(e).backgroundAttachment}));assert.match(style.layers,/radial-gradient/);assert.match(style.layers,/linear-gradient/);assert.equal(style.attachment,'scroll, fixed');}await p.evaluate(()=>scrollTo(0,800));assert.ok(await p.evaluate(()=>scrollY>500));assert.equal((await p.locator('#doc-shell-navbar').boundingBox()).y,0);}finally{await p.close();}
});
