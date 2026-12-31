import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('native list actions retain keyboard focus, active and disabled semantics',async()=>{
 const p=await f.browser.newPage({viewport:{width:390,height:900},javaScriptEnabled:false});try{await p.goto(f.url.replace('index.html','lists.html'));const preview=p.locator('[data-doc-preview="action-list"]');const active=preview.getByRole('link',{name:/Tableau de bord/});assert.equal(await active.getAttribute('aria-current'),'page');await active.focus();await p.keyboard.press('Tab');assert.equal(await p.locator(':focus').textContent(),'Configuration');assert.ok(await preview.getByRole('button',{name:'Option indisponible'}).isDisabled());assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}
});
test('avatar sizing, local logo, overlap and profile rows are responsive',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});try{await p.goto(f.url.replace('index.html','lists.html'));const preview=p.locator('[data-doc-preview="avatar-sizes"]');let dims=[];for(const e of await preview.locator('.es-avatar').all()){const b=await e.boundingBox();assert.ok(Math.abs(b.width-b.height)<.1);dims.push(b.width);}assert.ok(dims.every((x,i)=>i===0||x>dims[i-1]));assert.ok(await preview.locator('img').evaluate(async e=>{await e.decode();return e.naturalWidth>0}));const g=p.locator('[data-doc-preview="avatar-group"] .es-avatar');assert.equal(await g.count(),4);const a=await g.nth(0).boundingBox(),b=await g.nth(1).boundingBox();assert.ok(b.x<a.x+a.width);for(const width of [768,390,320]){await p.setViewportSize({width,height:900});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const row=p.locator('[data-doc-preview="profile-list"] .es-list__row').first();assert.ok((await row.boundingBox()).width<=width);}}finally{await p.close();}
});
test('list/avatars gallery has matching source and contrast in each theme',async()=>{
 const p=await f.browser.newPage({viewport:{width:1440,height:900}});try{await p.goto(f.url.replace('index.html','lists.html'));assert.equal(await p.locator('[data-doc-preview]').count(),12);for(const e of await p.locator('[data-doc-preview]').all()){const key=await e.getAttribute('data-doc-preview');const source=await p.locator('#source-'+key).textContent();assert.equal(await e.innerHTML(),await p.evaluate(text=>{const template=document.createElement('template');template.innerHTML=text;return template.innerHTML;},source));}
 for(const theme of ['light','dark','ender']){const ratio=await p.evaluate(t=>{document.documentElement.setAttribute('data-es-theme',t);function lum(c){return c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}return [...document.querySelectorAll('[data-doc-preview="avatar-sizes"] .es-avatar[role=img], [data-doc-preview="action-list"] [aria-current]')].map(e=>{const s=getComputedStyle(e),a=lum(s.color),b=lum(s.backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);});},theme);assert.ok(ratio.every(r=>r>=4.5),theme+' '+ratio);}}finally{await p.close();}
});

test('octagonal avatar clips both initial and photo variants to eight vertices',async()=>{const p=await f.browser.newPage({viewport:{width:390,height:900},javaScriptEnabled:false});try{await p.goto(f.url.replace('index.html','lists.html'));const avatars=p.locator('[data-doc-preview="avatar-octagon"] .es-avatar');assert.equal(await avatars.count(),3);for(const avatar of await avatars.all()){const polygon=await avatar.evaluate(e=>getComputedStyle(e).clipPath);assert.match(polygon,/^polygon\(/);assert.equal(polygon.split(',').length,8);const b=await avatar.boundingBox();assert.ok(Math.abs(b.width-b.height)<.1);}assert.ok(await avatars.nth(1).locator('img').evaluate(e=>e.complete&&getComputedStyle(e).objectFit==='cover'&&e.naturalWidth>0));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}});

test('hexagonal avatar matches the six-sided Ender orientation with initials and images',async()=>{const p=await f.browser.newPage({viewport:{width:390,height:900},javaScriptEnabled:false});try{await p.goto(f.url.replace('index.html','lists.html'));const avatars=p.locator('[data-doc-preview="avatar-hexagon"] .es-avatar');assert.equal(await avatars.count(),3);for(const avatar of await avatars.all()){const polygon=await avatar.evaluate(e=>getComputedStyle(e).clipPath);assert.match(polygon,/^polygon\(50% 0(?:%|px)/);assert.equal(polygon.split(',').length,6);const b=await avatar.boundingBox();assert.ok(Math.abs(b.width-b.height)<.1);}assert.ok(await avatars.nth(1).locator('img').evaluate(e=>e.complete&&e.naturalWidth>0&&getComputedStyle(e).objectFit==='cover'));}finally{await p.close();}});

test('additional avatar shapes use the shared polygon geometry',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 try{
  await p.goto(f.url.replace('index.html','lists.html'));
  for(const [shape,vertices] of [['diamond',4],['pentagon',5],['shield',7]]){
   const avatars=p.locator('#avatar-shapes .es-avatar--'+shape);
   assert.equal(await avatars.count(),2);
   for(const avatar of await avatars.all()){
    const clip=await avatar.evaluate(e=>getComputedStyle(e).clipPath);
    assert.match(clip,/^polygon/);assert.equal(clip.split(',').length,vertices);
   }
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
