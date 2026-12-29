import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {compileString} from 'sass';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';

let f,css;
const tones=['accent','success','warning','danger','info'];
const toneBadge=(kind,mode='')=>`<span class="es-badge es-badge--${kind} ${mode? 'es-badge--'+mode:''}">${kind}</span>`;
const markup=`<div id="base"><span class="es-badge">Draft</span>${tones.map(x=>toneBadge(x)).join('')}</div>
<div id="outline">${tones.map(x=>toneBadge(x,'outline')).join('')}</div>
<div id="filled">${tones.map(x=>toneBadge(x,'filled')).join('')}</div>
<div id="sizes"><span class="es-badge es-badge--sm">Small</span><span class="es-badge">Default</span><span class="es-badge es-badge--lg">Large</span></div>
<div id="shapes"><span class="es-badge es-badge--pill">Pill</span><span class="es-badge es-badge--rounded">Rounded</span><span class="es-badge es-badge--square">Square</span></div>
<button class="es-button es-button--secondary" type="button" aria-label="Messages: 8 unread">Messages <span class="es-badge es-badge--count es-badge--info" aria-hidden="true">8</span></button>
<button id="notification" class="es-button es-button--secondary es-badge-anchor" type="button" aria-label="Notifications: 12 unread"><svg class="es-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor"/></svg><span class="es-badge es-badge--danger es-badge--filled es-badge--count es-badge--overlay" aria-hidden="true">12</span></button>`;
before(async()=>{
 f=await fixture();
 css=compileString('@use "Theme/Tokens"; @use "Components/Button"; @use "Components/Feedback"; @use "Components/BadgeVariants"; @use "Components/Icon";',{loadPaths:[fileURLToPath(new URL('../Src/Scss/',import.meta.url))]}).css;
});
after(async()=>{if(f)await f.close();});
async function page(options={}){
 const p=await f.browser.newPage(options);
 await p.setContent(`<!doctype html><html lang="en" data-es-theme="ender"><style>${css}body{margin:1rem}</style><body class="es-surface">${markup}</body></html>`);
 return p;
}
test('badge styles preserve the original neutral and state appearance and expose size/shape choices',async()=>{
 const p=await page({viewport:{width:320,height:900}});try{
  const neutral=p.locator('#base .es-badge').first();
  assert.equal(await neutral.evaluate(e=>getComputedStyle(e).fontSize),'12.8px');
  assert.equal(await neutral.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 11, 25)');
  const success=p.locator('#base .es-badge--success');
  assert.equal(await success.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(32, 61, 44)');
  assert.equal(await success.evaluate(e=>getComputedStyle(e).color),'rgb(163, 228, 188)');
  const sizes=await p.locator('#sizes .es-badge').evaluateAll(elements=>elements.map(e=>parseFloat(getComputedStyle(e).fontSize)));
  assert.ok(sizes[0]<sizes[1]&&sizes[1]<sizes[2]);
  const radii=await p.locator('#shapes .es-badge').evaluateAll(elements=>elements.map(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)));
  assert.ok(radii[0]>radii[1]&&radii[1]>radii[2]&&radii[2]===0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('outline and filled semantic badges meet WCAG AA text contrast across themes',async()=>{
 const p=await page();try{
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((html,theme)=>html.setAttribute('data-es-theme',theme),theme);
   const contrast=await p.locator('#outline .es-badge,#filled .es-badge').evaluateAll(elements=>{
    const luminance=color=>{
     const channels=color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
     return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
    };
    return elements.map(e=>{
     const style=getComputedStyle(e),outlined=e.classList.contains('es-badge--outline');
     const backdrop=outlined?getComputedStyle(document.body).backgroundColor:style.backgroundColor;
     const fg=luminance(style.color),bg=luminance(backdrop);
     return {mode:outlined?'outline':'filled',tone:e.textContent,ratio:(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05),border:style.borderTopWidth};
    });
   });
   for(const c of contrast){
    assert.ok(c.ratio>=4.5,`${theme} ${c.mode} ${c.tone} contrast ${c.ratio}`);
    if(c.mode==='outline')assert.equal(c.border,'1px');
   }
  }
 }finally{await p.close();}
});
test('contextual counts leave controls keyboard accessible and overlay respects writing direction',async()=>{
 const p=await page({javaScriptEnabled:false,viewport:{width:360,height:900}});try{
  assert.equal(await p.getByRole('button',{name:'Messages: 8 unread'}).count(),1);
  const control=p.getByRole('button',{name:'Notifications: 12 unread'});
  await control.focus();assert.equal(await control.evaluate(e=>document.activeElement===e),true);
  const badge=control.locator('.es-badge--overlay');
  assert.equal(await badge.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
  const before=await control.evaluate(e=>{const b=e.getBoundingClientRect(),a=e.querySelector('.es-badge--overlay').getBoundingClientRect();return a.right>b.right;});
  assert.equal(before,true);
  await control.evaluate(e=>e.dir='rtl');
  const after=await control.evaluate(e=>{const b=e.getBoundingClientRect(),a=e.querySelector('.es-badge--overlay').getBoundingClientRect();return a.left<b.left;});
  assert.equal(after,true);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
