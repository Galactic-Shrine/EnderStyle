import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture,openDemoTheme,closeDemoTheme} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('Ender theme uses distinct violet/silver tokens and accessible contrast',async()=>{
 const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','navbar.html'));await openDemoTheme(p);await p.getByRole('button',{name:'Ender',exact:true}).click();
  assert.equal(await p.locator('html').getAttribute('data-es-theme'),'ender');
  const metrics=await p.evaluate(()=>{
   const c=getComputedStyle(document.documentElement);
   const v=n=>c.getPropertyValue('--Es-Theme-'+n).trim();
   const l=h=>{const s=h.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*s[0]+.7152*s[1]+.0722*s[2];};
   const contrast=(a,b)=>(Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);
   return {accent:v('Accent'),text:contrast(v('Text'),v('Panel')),muted:contrast(v('Muted'),v('Panel')),action:contrast(v('Accent'),v('On-Accent')),scheme:c.colorScheme};
  });
  assert.equal(metrics.accent,'#c58bff');assert.equal(metrics.scheme,'dark');assert.ok(metrics.text>=4.5&&metrics.muted>=4.5&&metrics.action>=4.5);
 }finally{await p.close();}
});
