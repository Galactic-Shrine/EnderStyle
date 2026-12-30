import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fixture} from './browser-fixture.mjs';
const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const cards=layout['utilities.html'].cards.filter(c=>['util-inset-responsive','util-inset-axis','util-grid-align','util-grid-content','util-order','util-stacking'].includes(c.id));
assert.equal(cards.length,6);
const html=`<!doctype html><html data-es-theme="ender"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><body class="es-surface"><main id="examples" class="es-stack es-p-2">${cards.map(c=>'<section><h2>'+c.title+'</h2>'+c.html+'</section>').join('')}</main></body></html>`;
const output=process.env.ENDERSTYLE_UTILITY_SHOTS;
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<2.1,`${msg}: ${a} vs ${b}`);
test('logical positions respond to width and direction; grid alignment, visual order and isolated stacking work',async()=>{
 const f=await fixture();try{const p=await f.browser.newPage();
 await p.route('**/Demo/utility-positions-test.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 for(const theme of ['light','dark','ender'])for(const width of [320,390,1280,2560])for(const direction of ['ltr','rtl']){
  await p.setViewportSize({width,height:900});
  await p.goto(f.url.replace('index.html','utility-positions-test.html'));
  await p.evaluate(({theme,direction})=>{document.documentElement.dataset.esTheme=theme;document.documentElement.dir=direction;},{theme,direction});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${theme}/${width}/${direction}: overflow`);
  const pos=await p.locator('#utility-inset-responsive').boundingBox(),a=await p.locator('#utility-inset-responsive span').first().boundingBox(),b=await p.locator('#utility-inset-responsive span').last().boundingBox();
  const mobile=width<768,ratio=mobile?.25:.5;
  near(direction==='ltr'?a.x-pos.x:pos.x+pos.width-a.x-a.width,pos.width*ratio,'responsive logical start');
  near(a.y-pos.y,pos.height*.25,'block start');
  near(direction==='ltr'?pos.x+pos.width-b.x-b.width:b.x-pos.x,pos.width*.25,'logical end');
  const axis=await p.locator('#utility-inset-axis').boundingBox(),child=await p.locator('#utility-inset-axis > div').boundingBox();
  near(child.width,axis.width*.5,'inline axis width');
  near(child.height,axis.height,'block axis height');
  const grid=await p.locator('#utility-grid-align').boundingBox(),gb=await p.locator('#utility-grid-align span').nth(1).boundingBox(),gc=await p.locator('#utility-grid-align span').nth(2).boundingBox();
  near(gb.y,grid.y+1,'self-start');
  near(gc.y+gc.height,grid.y+grid.height-1,'self-end');
  if(direction==='ltr'){near(gb.x+gb.width,grid.x+grid.width-1,'justify self end');near(gc.x,grid.x+1,'justify self start');}
  else {near(gb.x,grid.x+1,'RTL justify end');near(gc.x+gc.width,grid.x+grid.width-1,'RTL justify start');}
  const track=await p.locator('#utility-grid-content').boundingBox(),t1=await p.locator('#utility-grid-content span').first().boundingBox(),t3=await p.locator('#utility-grid-content span').last().boundingBox();
  near(t1.y,track.y+9,'align content top');near(t3.y+t3.height,track.y+track.height-9,'align content bottom');
  const order=await p.locator('#utility-order span').evaluateAll(nodes=>nodes.map(e=>({label:e.textContent,x:e.getBoundingClientRect().x})));
  assert.deepEqual(order.map(x=>x.label),['A','B','C'],'DOM order unchanged');
  const visual=[...order].sort((a,b)=>direction==='ltr'?a.x-b.x:b.x-a.x).map(x=>x.label);
  assert.deepEqual(visual,mobile?['C','B','A']:['A','B','C']);
  const stack=await p.locator('#utility-stacking').evaluate(e=>{
   const [a,b]=e.children,ar=a.getBoundingClientRect(),br=b.getBoundingClientRect(),x=(Math.max(ar.left,br.left)+Math.min(ar.right,br.right))/2,y=(Math.max(ar.top,br.top)+Math.min(ar.bottom,br.bottom))/2;
   return {isolation:getComputedStyle(e).isolation,z:[getComputedStyle(a).zIndex,getComputedStyle(b).zIndex],overlap:Math.max(ar.left,br.left)<Math.min(ar.right,br.right)&&Math.max(ar.top,br.top)<Math.min(ar.bottom,br.bottom),onTop:document.elementFromPoint(x,y)?.closest('#utility-stacking > div')===b};
  });
  // Scroll to the stacking demo before hit testing (the element can be below the fold).
  await p.locator('#utility-stacking').scrollIntoViewIfNeeded();
  assert.equal(stack.isolation,'isolate');assert.deepEqual(stack.z,['10','20']);assert.ok(stack.overlap);
  assert.ok(await p.locator('#utility-stacking').evaluate(e=>{const [a,b]=e.children,ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();return b.contains(document.elementFromPoint((Math.max(ar.left,br.left)+Math.min(ar.right,br.right))/2,(Math.max(ar.top,br.top)+Math.min(ar.bottom,br.bottom))/2));}));
  if(output&&direction==='ltr'&&width===1280){
   await mkdir(output,{recursive:true});await p.locator('#examples').screenshot({path:resolve(output,theme+'.png')});
  }
 }
 }finally{await f.close();}
});
