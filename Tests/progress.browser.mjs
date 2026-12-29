import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

test('native progress preserves determinate and indeterminate state, and reduced motion',async()=>{
 const page=await f.browser.newPage({reducedMotion:'reduce',viewport:{width:375,height:900}});
 try{
  await page.goto(f.url.replace('index.html','interactions.html'));
  const progress=page.getByRole('progressbar',{name:'Téléchargement : 65 %'});
  assert.equal(await progress.evaluate(el=>el.value/el.max),.65);
  await progress.evaluate(el=>{el.value=80;});assert.equal(await progress.evaluate(el=>el.position),.8);
  const pending=page.getByRole('progressbar',{name:'Analyse en cours'});
  assert.equal(await pending.evaluate(el=>el.position),-1);
  assert.equal(await pending.evaluate(el=>el.matches(':indeterminate')),true);
  assert.equal(await pending.evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.equal(await page.locator('.es-spinner').evaluate(el=>getComputedStyle(el).animationName),'none');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await page.close();}
});
test('pagination exposes current page, disabled non-link and wraps on a narrow screen',async()=>{
 const page=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  await page.goto(f.url.replace('index.html','interactions.html'));
  const nav=page.getByRole('navigation',{name:'Pages des résultats'});
  assert.equal(await nav.getByRole('link',{name:'Page 1'}).getAttribute('aria-current'),'page');
  assert.equal(await nav.getByRole('link',{name:'Précédent'}).count(),0);
  assert.equal(await nav.getByText('Précédent').getAttribute('aria-disabled'),'true');
  await nav.getByRole('link',{name:'Page 2'}).focus();
  assert.ok(await nav.getByRole('link',{name:'Page 2'}).evaluate(el=>getComputedStyle(el).outlineStyle!=='none'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await page.close();}
});
test('indeterminate progress stripes tile continuously and move one complete tile',async()=>{
 const page=await f.browser.newPage({viewport:{width:375,height:900}});
 try{
  await page.goto(f.url.replace('index.html','interactions.html'));
  const pending=page.getByRole('progressbar',{name:'Analyse en cours'});
  const data=await pending.evaluate(el=>{const style=getComputedStyle(el),animation=el.getAnimations()[0];const frames=animation.effect.getKeyframes();return {size:style.backgroundSize,pattern:style.backgroundImage,last:frames.at(-1).backgroundPositionX};});
  const [horizontal,vertical]=data.size.split(' ');assert.equal(horizontal,vertical);assert.ok(data.pattern.includes('linear-gradient(45deg'));assert.equal(data.last,horizontal);
 }finally{await page.close();}
});
