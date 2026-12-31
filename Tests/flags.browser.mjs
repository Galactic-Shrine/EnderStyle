import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('all sixteen additional flag SVGs load with correct dimensions and labels',async()=>{
 const page=await f.browser.newPage({viewport:{width:375,height:900}});
 try{
  await page.goto(f.url.replace('index.html','flags.html'));
  const flags=await page.locator('.es-flag').evaluateAll(async elements=>{
   const results=[];
   for(const element of elements){
    const value=getComputedStyle(element).backgroundImage;
    const url=value.slice(5,-2);
    const img=new Image();img.src=url;await img.decode();
    results.push({url,w:img.naturalWidth,h:img.naturalHeight,hidden:element.getAttribute('aria-hidden'),square:element.classList.contains('es-flag--square')});
   } return results;
  });
  assert.equal(flags.length,16);
  for(const flag of flags){assert.equal(flag.hidden,'true');assert.ok(flag.w>0&&flag.h>0);assert.ok(Math.abs(flag.w/flag.h-(flag.square?1:4/3))<.03,flag.url);}
  assert.equal(await page.getByRole('heading',{name:'Union africaine'}).count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await page.close();}
});