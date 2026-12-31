import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
import {chromium} from 'playwright';

const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const cards=layout['scrollbars.html'].cards;
function ratio(a,b){
 const lum=s=>{const c=s.match(/[\d.]+/g).slice(0,3).map(v=>{const x=Number(v)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
test('native scrollbars: scoped appearance, theme contrast and forced colors',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:950,height:600},javaScriptEnabled:false});
  await p.setContent('<!doctype html><style>'+css+'</style><div id="plain" style="overflow:auto;height:5rem"><div style="height:25rem"></div></div>'+cards.map(c=>'<div id="'+c.id+'">'+c.html+'</div>').join(''));
  const region=id=>p.locator('#'+id+' [role=region]');
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((e,t)=>e.setAttribute('data-es-theme',t),theme);
   for(const id of ['scrollbar-native','scrollbar-accent','scrollbar-rtl']){
    const colors=await region(id).evaluate(e=>{e.classList.remove('es-scrollbar--detailed');const colors=getComputedStyle(e).scrollbarColor.match(/rgb\([^)]+\)/g);e.classList.add('es-scrollbar--detailed');return colors;});
    assert.ok(colors?.length===2&&ratio(...colors)>=3,theme+' '+id+' '+colors);
   }
  }
  assert.equal(await p.locator('#plain').evaluate(e=>getComputedStyle(e).scrollbarColor),'auto');
  assert.equal(await region('scrollbar-thin').evaluate(e=>{e.classList.remove('es-scrollbar--detailed');const w=getComputedStyle(e).scrollbarWidth;e.classList.add('es-scrollbar--detailed');return w;}),'thin');
  const detailed=await region('scrollbar-square').evaluate(e=>({supported:CSS.supports('selector(::-webkit-scrollbar)'),width:getComputedStyle(e,'::-webkit-scrollbar').width,radius:getComputedStyle(e,'::-webkit-scrollbar-thumb').borderRadius}));
  if(detailed.supported){
   assert.equal(detailed.width,'18px');assert.equal(detailed.radius,'999px');
   const radii=async id=>region(id).evaluate(e=>[getComputedStyle(e,'::-webkit-scrollbar-track').borderRadius,getComputedStyle(e,'::-webkit-scrollbar-thumb').borderRadius]);
   for(const c of cards){
    assert.deepEqual(await radii(c.id),['999px','999px'],c.id);
    assert.equal(await region(c.id).evaluate(e=>e.classList.contains('es-scrollbar--arrows')),['scrollbar-native','scrollbar-thin','scrollbar-accent','scrollbar-rtl'].includes(c.id),c.id);
    const gaps=await region(c.id).evaluate(e=>{const box=e.getBoundingClientRect(),outer=e.parentElement.getBoundingClientRect();return [box.left-outer.left,box.top-outer.top,outer.right-box.right,outer.bottom-box.bottom]});
    assert.ok(gaps.every(g=>g>=6),c.id+' frame gaps '+gaps);
   }
   assert.equal(await region('scrollbar-thin').evaluate(e=>getComputedStyle(e,'::-webkit-scrollbar').width),'8px');
   await region('scrollbar-square').evaluate(e=>e.classList.add('es-scrollbar--square'));
   assert.deepEqual(await radii('scrollbar-square'),['0px','0px']);
   await region('scrollbar-custom').evaluate(e=>{e.style.setProperty('--es-scrollbar-track-radius','3px');e.style.setProperty('--es-scrollbar-thumb-radius','11px');});
   assert.deepEqual(await radii('scrollbar-custom'),['3px','11px']);
  }
  await p.emulateMedia({forcedColors:'active'});
  for(const id of ['scrollbar-native','scrollbar-thin','scrollbar-custom'])assert.deepEqual(await region(id).evaluate(e=>[getComputedStyle(e).scrollbarColor,getComputedStyle(e).scrollbarWidth]),['auto','auto']);
  await p.close();
 }finally{await f.close();}
});
test('all eight examples scroll natively on mobile, RTL and horizontal axes without JavaScript',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
  await p.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style>'+cards.map(c=>'<div id="'+c.id+'">'+c.html+'</div>').join(''));
  const vertical=p.locator('#scrollbar-native [role=region]');
  await vertical.focus();assert.ok(await vertical.evaluate(e=>document.activeElement===e));
  await p.keyboard.press('End');await p.waitForTimeout(300);
  assert.ok(await vertical.evaluate(e=>e.scrollTop>0),'native keyboard scrolling');
  assert.equal(cards.length,8);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const id of cards.map(c=>c.id)){
   const r=p.locator('#'+id+' [role=region]');
   const metrics=await r.evaluate(e=>{e.scrollTop=e.scrollHeight;e.scrollLeft=e.dir==='rtl'?-e.scrollWidth:e.scrollWidth;return {x:Math.abs(e.scrollLeft),y:e.scrollTop,canX:e.scrollWidth>e.clientWidth,canY:e.scrollHeight>e.clientHeight};});
   assert.ok(metrics.canX||metrics.canY,id);
   if(metrics.canX)assert.ok(metrics.x>0,id);if(metrics.canY)assert.ok(metrics.y>0,id);
  }
  await p.setViewportSize({width:1920,height:900});
  for(const id of ['scrollbar-horizontal','scrollbar-custom','scrollbar-rtl']){
   const r=p.locator('#'+id+' [role=region]');
   assert.ok(await r.evaluate(e=>e.scrollWidth>e.clientWidth),id+' on wide screens');
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.close();
 }finally{await f.close();}
});

test('rounded native step buttons remain clickable on Windows Chromium', {skip:process.platform!=='win32'||(process.env.ENDERSTYLE_ENGINE&&process.env.ENDERSTYLE_ENGINE!=='chromium')},async()=>{
 const b=await chromium.launch({headless:true,ignoreDefaultArgs:['--hide-scrollbars'],...(process.env.ENDERSTYLE_BROWSER?{executablePath:process.env.ENDERSTYLE_BROWSER}:{channel:'msedge'})});
 try{
  const p=await b.newPage({viewport:{width:720,height:720},deviceScaleFactor:2});
  const examples=cards.filter(c=>['scrollbar-native','scrollbar-rtl'].includes(c.id));
  await p.setContent('<!doctype html><html data-es-theme="dark"><style>'+css+'body{padding:28px}</style>'+examples.map(c=>'<div id="'+c.id+'"><h2>'+c.title+'</h2>'+c.html+'</div>').join(''));
  // Force a painted frame: headless Chromium can defer native scrollbar hit-testing.
  await p.screenshot();
  const r=p.locator('#scrollbar-native [role=region]'),box=await r.boundingBox();
  await p.mouse.click(box.x+box.width-6,box.y+box.height-6);
  await p.waitForTimeout(300);
  assert.ok(await r.evaluate(e=>e.scrollTop>0),'down arrow moves the native scrollbar');
  await p.mouse.click(box.x+box.width-6,box.y+6);
  await p.waitForTimeout(300);
  assert.equal(await r.evaluate(e=>e.scrollTop),0,'up arrow moves it back');
  const h=p.locator('#scrollbar-rtl [role=region]');await h.evaluate(e=>e.dir='ltr');await p.screenshot();const hb=await h.boundingBox();
  await p.mouse.click(hb.x+hb.width-18,hb.y+hb.height-6);
  await p.waitForTimeout(300);
  assert.ok(await h.evaluate(e=>e.scrollLeft>0),'right arrow moves the native scrollbar');
  await p.mouse.click(hb.x+6,hb.y+hb.height-6);
  await p.waitForTimeout(300);
  assert.equal(await h.evaluate(e=>e.scrollLeft),0,'left arrow moves it back');
 }finally{await b.close();}
});
