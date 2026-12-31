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


test('countdown labels have reserved space below circles without overlapping each other or the next paragraph',async()=>{
 const p=await f.browser.newPage();try{for(const width of [320,500,700,1440]){
  await p.setViewportSize({width,height:900});await p.goto(f.url.replace('index.html','construction-exemple.html'));
  const layout=await p.evaluate(()=>{const items=[...document.querySelectorAll('.countdown-section')].map(e=>{const box=e.getBoundingClientRect(),label=e.querySelector('.countdown-period'),r=label.getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom,top:r.top,circleBottom:box.bottom,textWidth:label.scrollWidth,clientWidth:label.clientWidth};});return {items,paragraph:document.querySelector('main > p:last-child').getBoundingClientRect().top};});
  for(const [i,item] of layout.items.entries()){assert.ok(item.top>=item.circleBottom-2&&item.bottom<=layout.paragraph&&item.textWidth<=item.clientWidth+1,JSON.stringify({width,item,paragraph:layout.paragraph}));if(i)assert.ok(layout.items[i-1].right<=item.left+1,JSON.stringify({width,items:layout.items}));}
 }}finally{await p.close();}
});
