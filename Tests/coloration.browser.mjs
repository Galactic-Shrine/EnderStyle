import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('composable coloration keeps independent zones, themed bodies, and tinted glass',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
 const url=f.url.replace('index.html','coloration-fixture.html');
 await p.route('**/Demo/coloration-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><main class="es-surface"><article class="es-card es-tone--primary es-tone--outline" id="card"><header class="es-card__header es-tone--primary es-tone--filled" id="header">Header</header><div class="es-card__body" id="body">Body</div><footer class="es-card__footer es-tone--danger es-tone--soft" id="footer">Footer</footer></article><button class="es-button es-tone--primary es-tone--glass" id="glass">Glass</button><button class="es-button es-style--3d es-tone--danger es-tone--glass" id="red">Red</button><div data-es-palette="secondary" id="scope"><button class="es-button" id="scoped">Scoped</button></div><div class="es-table-scroll"><table class="es-table es-table--pin-start es-table--sticky-header"><thead class="es-tone--primary es-tone--filled"><tr><th id="head">Head</th></tr></thead><tbody><tr class="es-tone--secondary es-tone--soft"><td id="cell">Cell</td></tr></tbody></table></div></main>`}));
 await p.goto(url);
 for(const theme of ['light','dark','ender']){
 const x=await p.evaluate(theme=>{const html=document.documentElement;html.dataset.esTheme=theme;const tokens=getComputedStyle(html);const sample=document.createElement('span');document.body.append(sample);const rgb=n=>{sample.style.color=tokens.getPropertyValue('--Es-Theme-'+n).trim();return getComputedStyle(sample).color;};const result=Object.fromEntries(['card','header','body','footer','glass','red','scoped','head','cell'].map(id=>{const s=getComputedStyle(document.getElementById(id));return [id,{bg:s.backgroundColor,color:s.color,border:s.borderTopColor,blur:s.backdropFilter,shadow:s.boxShadow}];}));return {tokens:Object.fromEntries(['Primary','On-Primary','Primary-Surface','Secondary','Secondary-Surface','Danger','Danger-Surface','Panel','Text'].map(n=>[n,rgb(n)])),result};},theme);
 const t=x.tokens,v=x.result;assert.equal(v.card.bg,t.Panel,theme);assert.equal(v.card.border,t.Primary);assert.equal(v.header.bg,t.Primary);assert.equal(v.header.color,t['On-Primary']);assert.equal(v.body.bg,'rgba(0, 0, 0, 0)');assert.equal(v.body.color,t.Text);assert.equal(v.footer.bg,t['Danger-Surface']);assert.equal(v.footer.color,t.Danger);assert.equal(v.head.bg,t.Primary);assert.equal(v.cell.bg,t['Secondary-Surface']);assert.equal(v.scoped.bg,t.Secondary);
 assert.equal(await p.locator('#header').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),await p.locator('#card').evaluate(el=>getComputedStyle(el).borderTopLeftRadius));assert.notEqual(v.glass.bg,v.red.bg);assert.match(v.glass.blur,/blur/);assert.match(v.red.blur,/blur/);assert.match(v.red.shadow,/inset/);assert.equal(v.glass.color,t.Text);
 await p.locator('#body').evaluate(e=>e.classList.add('es-tone--secondary','es-tone--soft'));assert.equal(await p.locator('#body').evaluate(e=>getComputedStyle(e).backgroundColor),t['Secondary-Surface']);await p.locator('#body').evaluate(e=>e.classList.remove('es-tone--secondary','es-tone--soft'));
 }
 await p.locator('#glass').evaluate(e=>e.classList.replace('es-tone--primary','es-tone--danger'));assert.equal(await p.locator('#glass').evaluate(e=>getComputedStyle(e).backdropFilter),'blur(10px)');
 await p.emulateMedia({forcedColors:'active'});assert.equal(await p.locator('#glass').evaluate(e=>getComputedStyle(e).backdropFilter),'none');
 }finally{await p.close();}
});

test('colored structural zones conform to frame corners without clipping focus or controls',async()=>{
 const p=await f.browser.newPage({viewport:{width:920,height:900}});try{
 const url=f.url.replace('index.html','tone-edges-fixture.html');
 await p.route('**/Demo/tone-edges-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><main class="es-surface">
 <div class="es-toast es-tone--danger es-tone--outline" id="toast" style="width:340px;max-width:100%;border-radius:18px"><div class="es-toast__body es-tone--danger es-tone--soft" id="toast-body"><strong class="es-toast__title">Information</strong><span>Saved</span></div><button class="es-toast__close" aria-label="Close">×</button></div>
 <button class="es-button es-tone--primary es-tone--outline" id="outline-button">Outline</button><button class="es-button es-tone--primary es-tone--text" id="text-button">Text</button>
 <ul class="es-list es-tone--secondary es-tone--outline" id="list" style="border-radius:18px"><li class="es-list__item es-tone--success es-tone--soft" id="first">Success</li><li class="es-list__item es-tone--info es-tone--glass" id="last"><button class="es-list__action" id="action">Info</button></li></ul>
 <ul class="es-list es-list--horizontal" id="horizontal" style="border-radius:18px"><li class="es-list__item es-tone--success es-tone--soft" id="h-first">One</li><li class="es-list__item es-tone--info es-tone--glass" id="h-last">Two</li></ul>
 <div class="es-accordion es-accordion--joined"><details class="es-disclosure" id="disclosure" open><summary class="es-tone--primary es-tone--soft" id="summary">Settings</summary><div class="es-disclosure__body es-tone--secondary es-tone--glass" id="disclosure-body">Content</div></details><details class="es-disclosure" id="disclosure-last" open><summary class="es-tone--primary es-tone--soft">More</summary><div class="es-disclosure__body es-tone--secondary es-tone--glass" id="disclosure-last-body">Content</div></details></div>
 <article class="es-card es-card--horizontal" id="card" style="max-width:640px;border-radius:18px"><div class="es-card__media es-tone--primary es-tone--filled">Media</div><div class="es-card__content" id="card-content"><header class="es-card__header es-tone--danger es-tone--soft" id="card-header">Header</header><div class="es-card__body es-tone--secondary es-tone--glass" id="card-body">Content</div></div></article>
 <dialog class="es-dialog" open id="dialog"><header class="es-dialog__header es-tone--primary es-tone--filled" id="dialog-head">Header</header><div class="es-dialog__body es-tone--secondary es-tone--soft" id="dialog-body">Content</div></dialog>
 </main>`}));await p.goto(url);
 const corners=id=>p.locator('#'+id).evaluate(e=>{const c=getComputedStyle(e);return [c.borderStartStartRadius,c.borderStartEndRadius,c.borderEndStartRadius,c.borderEndEndRadius]});
 for(const direction of ['ltr','rtl']){
 await p.locator('html').evaluate((e,d)=>e.dir=d,direction);
 for(const theme of ['light','dark','ender']){
 await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);
 const toast=await p.locator('#toast').evaluate(e=>{const b=e.querySelector('.es-toast__body'),r=e.getBoundingClientRect(),q=b.getBoundingClientRect(),c=getComputedStyle(e),v=getComputedStyle(b);return {left:q.left-r.left,right:r.right-q.right,top:q.top-r.top,bottom:r.bottom-q.bottom,borderLeft:parseFloat(c.borderLeftWidth),borderRight:parseFloat(c.borderRightWidth),borderTop:parseFloat(c.borderTopWidth),borderBottom:parseFloat(c.borderBottomWidth),padding:parseFloat(v.paddingBlockStart),overflow:c.overflow};});
 for(const [a,b] of [['left','borderLeft'],['right','borderRight'],['top','borderTop'],['bottom','borderBottom']])assert.ok(Math.abs(toast[a]-toast[b])<1.1,JSON.stringify(toast));assert.ok(toast.padding>10);assert.equal(toast.overflow,'visible');assert.deepEqual(await corners('toast-body'),await corners('toast'));
 const frame=await p.locator('#list').evaluate(e=>{const a=getComputedStyle(e),b=getComputedStyle(e,'::after');return [a.borderColor,b.borderColor,a.borderRadius,b.borderRadius,b.pointerEvents,b.inset];});assert.equal(frame[0],frame[1]);assert.equal(frame[2],frame[3]);assert.equal(frame[4],'none');assert.equal(frame[5],'-1px');
 assert.equal(await p.locator('#outline-button').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await p.locator('#text-button').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await p.locator('#text-button').evaluate(e=>getComputedStyle(e).borderTopColor),'rgba(0, 0, 0, 0)');
 assert.deepEqual(await corners('first'),['18px','18px','0px','0px']);assert.deepEqual(await corners('last'),['0px','0px','18px','18px']);assert.deepEqual(await corners('action'),await corners('last'));
 assert.deepEqual(await corners('h-first'),['18px','0px','18px','0px']);assert.deepEqual(await corners('h-last'),['0px','18px','0px','18px']);
 const d=await corners('disclosure'),dl=await corners('disclosure-last');assert.deepEqual(await corners('summary'),[d[0],d[1],'0px','0px']);assert.deepEqual(await corners('disclosure-body'),['0px','0px',d[2],d[3]]);assert.deepEqual(await corners('disclosure-last-body'),['0px','0px',dl[2],dl[3]]);
 assert.deepEqual(await corners('card-header'),['0px','18px','0px','0px']);assert.deepEqual(await corners('card-body'),['0px','0px','0px','18px']);const dia=await corners('dialog');assert.deepEqual(await corners('dialog-head'),[dia[0],dia[1],'0px','0px']);assert.deepEqual(await corners('dialog-body'),['0px','0px',dia[2],dia[3]]);
 }
 }
 await p.locator('#dialog').evaluate(e=>e.remove());await p.locator('#toast button').focus();assert.equal(await p.locator('#toast button').evaluate(e=>document.activeElement===e),true);
 await p.setViewportSize({width:320,height:900});await p.locator('#toast').evaluate(e=>e.style.width='100%');assert.deepEqual(await corners('card-header'),['0px','0px','0px','0px']);assert.deepEqual(await corners('card-body'),['0px','0px','18px','18px']);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
