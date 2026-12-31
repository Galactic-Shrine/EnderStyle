import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
async function contrast(node){return node.evaluate(e=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const rgba=value=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);const [r,g,b,a]=ctx.getImageData(0,0,1,1).data;return [r,g,b,a/255];};
 const over=(f,b)=>{const a=f[3]+b[3]*(1-f[3]);if(!a)return [0,0,0,0];return [0,1,2].map(i=>(f[i]*f[3]+b[i]*b[3]*(1-f[3]))/a).concat(a);};
 let bg=[0,0,0,0];for(let a=e;a;a=a.parentElement){bg=over(bg,rgba(getComputedStyle(a).backgroundColor));if(bg[3]>=.999)break;}
 const fg=over(rgba(getComputedStyle(e).color),bg),lum=v=>v.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);return {ratio:(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05),fg,bg};
 });}
test('native dropdown summary with button styling keeps readable foreground in each theme',async()=>{
 const p=await f.browser.newPage({reducedMotion:'reduce'});try{
  await p.goto(f.url.replace('index.html','importmap-exemple.html'));const summary=p.locator('#module-dropdown summary');
  for(const theme of ['light','dark','ender']){
   await p.evaluate(t=>document.documentElement.dataset.esTheme=t,theme);await p.mouse.move(0,0);const normal=await contrast(summary);assert.ok(normal.ratio>=4.5,theme+' '+JSON.stringify(normal));
   await summary.hover();const hovered=await contrast(summary);assert.ok(hovered.ratio>=4.5,theme+' hover '+JSON.stringify(hovered));
   await summary.click();await p.mouse.move(0,0);assert.ok((await contrast(summary)).ratio>=4.5);await p.keyboard.press('Escape');
  }
 }finally{await p.close();}
});
test('light syntax comments remain readable against the actual code surface',async()=>{
 const p=await f.browser.newPage({reducedMotion:'reduce'});try{await p.goto(f.url.replace('index.html','syntax.html'));await p.evaluate(()=>document.documentElement.dataset.esTheme='light');const comments=p.locator('#html-code .es-syntax-comment');assert.ok(await comments.count()>0);for(const node of await comments.all()){const value=await contrast(node);assert.ok(value.ratio>=4.5,JSON.stringify(value));}}finally{await p.close();}
});
test('historical construction palette remains violet on black but has readable text and numerals',async()=>{
 const p=await f.browser.newPage();try{for(const width of [320,1440]){await p.setViewportSize({width,height:900});await p.goto(f.url.replace('index.html','construction-exemple.html'));
  for(const node of await p.locator('main p,main .es-demo-return a,footer').all()){const v=await contrast(node);assert.ok(v.ratio>=4.5,JSON.stringify(v));}
  for(const node of await p.locator('.countdown-amount').all()){const v=await contrast(node);assert.ok(v.ratio>=3,JSON.stringify(v));assert.ok(v.fg[2]>v.fg[0]&&v.fg[0]>v.fg[1]);}
 }}finally{await p.close();}
});
