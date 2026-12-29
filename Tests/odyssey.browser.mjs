import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture,openDemoTheme,closeDemoTheme } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

test('Odyssey-produced HTML consumes ordinary EnderStyle distribution without adapters',async()=>{
 const page=await f.browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('requestfailed',req=>errors.push(req.url()));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+': '+r.status());});
 try{
  await page.goto(f.url.replace('index.html','odyssey.html'));
  assert.equal(await page.getByRole('heading',{name:'Odyssey × EnderStyle'}).count(),1);
  const cards=page.locator('.es-grid > article');assert.equal(await cards.count(),3);
  assert.equal(await page.getByText('Validé',{exact:true}).count(),2);assert.equal(await page.getByText('En cours',{exact:true}).count(),1);
  const layout=await cards.evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
  assert.ok(layout.every(r=>Math.abs(r.top-layout[0].top)<1));
  assert.ok(layout[0].right<layout[1].left);
  await openDemoTheme(page);await page.getByRole('button',{name:'Clair'}).click();await closeDemoTheme(page);assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'light');
  await page.setViewportSize({width:375,height:900});
  const stacked=await cards.evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()));
  assert.ok(stacked[1].top>=stacked[0].bottom&&stacked[2].top>=stacked[1].bottom);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
});