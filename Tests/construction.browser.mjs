import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('construction theme uses no missing site image and responsive sizes are reachable',async()=>{
 const page=await f.browser.newPage();
 const failures=[];
 page.on('response',r=>{if(r.status()>=400)failures.push(r.url());});
 try{
  for(const [width,size] of [[320,56],[500,75],[700,120],[1440,120]]){
   await page.setViewportSize({width,height:900});
   await page.goto(f.url.replace('index.html','construction-exemple.html'));
   assert.equal(await page.locator('.countdown-section').first().evaluate(el=>getComputedStyle(el).width),size+'px');
   assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  assert.deepEqual(failures,[]);
 }finally{await page.close();}
});
