import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('native import map loads only two modules, interactive and no bundle',async()=>{
 const p=await f.browser.newPage({viewport:{width:900,height:700}});const requests=[],errors=[];p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errors.push(e.message));
 try{await p.goto(f.url.replace('index.html','importmap-exemple.html?from=installation.html'));await p.locator('html[data-importmap-ready=true]').waitFor();assert.ok(await p.evaluate(()=>HTMLScriptElement.supports('importmap')));assert.deepEqual(requests.filter(u=>u.includes('/Modules/')).map(u=>u.split('/').at(-1)).sort(),['Dropdown.mjs','Theme.mjs']);assert.ok(!requests.some(u=>/\/Dist\/Js\/EnderStyle[^/]*\.js$/.test(u)));
 await p.getByRole('button',{name:'Clair'}).click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'light');await p.locator('#module-dropdown summary').click();assert.equal(await p.locator('#module-dropdown').getAttribute('open'),'');await p.keyboard.press('Escape');assert.equal(await p.locator('#module-dropdown').getAttribute('open'),null);assert.deepEqual(errors,[]);assert.equal(await p.locator('a:not([href^="#"])').count(),1);await p.getByRole('link',{name:/Retour à EnderStyle/}).click();assert.ok(p.url().endsWith('installation.html'));
 }finally{await p.close();}
});
test('aggregate import map exports all independent components and is interoperable with direct modules',async()=>{
 const p=await f.browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{await p.route('**/Demo/module-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><head><script type="importmap">{"imports":{"enderstyle":"../Dist/Js/Modules/EnderStyle.mjs","enderstyle/":"../Dist/Js/Modules/"}}</script><script type="module">import * as es from 'enderstyle';import Dropdown from 'enderstyle/Dropdown.mjs';window.moduleKeys=Object.keys(es).sort();window.same=Dropdown===es.Dropdown&&Object.isFrozen(es.Theme);</script></head><body></body></html>`}));await p.goto(f.url.replace('index.html','module-fixture.html'));await p.waitForFunction(()=>window.same===true);assert.deepEqual(await p.evaluate(()=>window.moduleKeys),['Accordion','BulkSelect','Carousel','Chip','Clipboard','ColorPicker','CommandPalette','Conditional','ContextMenu','DateRange','Dialog','Drawer','Dropdown','Dropzone','Duration','FileField','Filter','ImageCompare','InlineEdit','Lightbox','Navbar','Navigation','Overlay','Password','Quantity','Range','Reorder','Repeater','ScrollRegion','ScrollSpy','SearchField','SelectSearch','SplitPane','Spoiler','Status','Stepper','Syntax','Table','Tabs','TextField','Theme','Toast','TransferList','ValidationSummary']);assert.deepEqual(errors,[]);
 }finally{await p.close();}
});
test('installation guide exposes both formats and remains usable on disk',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:800}});try{await p.goto(new URL('../Demo/installation.html',import.meta.url).href);assert.ok(await p.locator('#code-importmap').textContent().then(s=>s.includes('type="importmap"')));assert.ok((await p.locator('#code-classic').textContent()).includes('EnderStyle.min.js'));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await p.locator('.es-doc-sidebar [aria-current=page]').count(),1);}finally{await p.close();}
});
