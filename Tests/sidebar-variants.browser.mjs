import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

let f,samples;
before(async()=>{
 f=await fixture();samples=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
});
after(async()=>{if(f)await f.close();});

async function navigate(p,page){
 const cards=samples[page].cards.map(c=>'<section id="test-'+c.id+'">'+c.html+'</section>').join('');
 const html='<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><style>body{margin:0;padding:8px}main>section{margin-block:1rem}</style></head><body class="es-surface"><main>'+cards+'</main></body></html>';
 await p.route('**/Demo/sidebar-variants-fixture.html',async route=>route.fulfill({contentType:'text/html;charset=utf-8',body:html}));
 await p.goto(f.url.replace('index.html','sidebar-variants-fixture.html'));
}

test('sidebar left and right layouts stack, compact density is opt-in and native disclosures need no JavaScript',async()=>{
 const p=await f.browser.newPage({javaScriptEnabled:false,viewport:{width:1200,height:800}});
 try{
  await navigate(p,'sidebar.html');
  const start=p.locator('#sidebar-start-nav'),end=p.locator('#sidebar-end-nav');
  let left=await start.boundingBox(),leftContent=await p.locator('#sidebar-start-content').boundingBox();
  let right=await end.boundingBox(),rightContent=await p.locator('#sidebar-end-content').boundingBox();
  assert.ok(left.x+left.width<=leftContent.x);
  assert.ok(rightContent.x+rightContent.width<=right.x);
  const basePadding=await start.locator('.es-sidebar__link').first().evaluate(e=>parseFloat(getComputedStyle(e).paddingTop));
  const compactPadding=await p.locator('#sidebar-compact-nav .es-sidebar__link').first().evaluate(e=>parseFloat(getComputedStyle(e).paddingTop));
  assert.ok(compactPadding<basePadding);
  const firstGroup=p.locator('#sidebar-groups-nav details').first(),secondGroup=p.locator('#sidebar-groups-nav details').last();
  assert.equal(await firstGroup.getAttribute('open'),'');
  assert.equal(await secondGroup.getAttribute('open'),null);
  await firstGroup.locator('summary').focus();await p.keyboard.press('Enter');assert.equal(await firstGroup.getAttribute('open'),null);
  await secondGroup.locator('summary').focus();await p.keyboard.press('Enter');assert.equal(await secondGroup.getAttribute('open'),'');
  const disclosure=p.locator('#sidebar-disclosure-nav details');
  await disclosure.locator('summary').click();assert.equal(await disclosure.getAttribute('open'),null);
  assert.ok(await p.locator('#sidebar-disclosure-content').isVisible());
  assert.equal(await p.locator('#sidebar-icons-nav .es-sidebar__link svg[aria-hidden=true]').count(),3);
  await p.setViewportSize({width:320,height:800});
  left=await start.boundingBox();leftContent=await p.locator('#sidebar-start-content').boundingBox();
  right=await end.boundingBox();rightContent=await p.locator('#sidebar-end-content').boundingBox();
  assert.ok(left.y+left.height<=leftContent.y);
  assert.ok(right.y+right.height<=rightContent.y);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('sticky sidebar remains inside its scroll region and becomes static on mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:1200,height:800}});
 try{
  await navigate(p,'sidebar.html');
  const nav=p.locator('#sidebar-sticky-nav'),region=p.locator('#test-sidebar-sticky [role=region]');
  await region.scrollIntoViewIfNeeded();
  const before=await nav.boundingBox();
  await region.evaluate(e=>{e.scrollTop=100;});
  const after=await nav.boundingBox();
  assert.equal(await nav.evaluate(e=>getComputedStyle(e).position),'sticky');
  assert.ok(Math.abs(before.y-after.y)<8);
  await p.setViewportSize({width:320,height:800});
  assert.equal(await nav.evaluate(e=>getComputedStyle(e).position),'static');
 }finally{await p.close();}
});

test('drawer samples use native modality, positions, custom dimensions and explicit actions',async()=>{
 const p=await f.browser.newPage({viewport:{width:1000,height:700},reducedMotion:'reduce'});
 try{
  await navigate(p,'drawers.html');
  for(const [id,direction] of [['left','left'],['right','right'],['top','top'],['bottom','bottom'],['narrow','left'],['short','bottom'],['footer','right']]){
   const target='drawer-demo-'+id;
   const trigger=p.locator('[data-es-drawer-open="'+target+'"]'),dialog=p.locator('#'+target);
   await trigger.click();await dialog.waitFor({state:'visible'});
   assert.equal(await dialog.evaluate(e=>e.matches(':modal')),true);
   assert.equal(await trigger.getAttribute('aria-expanded'),'true');
   assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),true);
   assert.equal(await dialog.evaluate(e=>getComputedStyle(e).animationName),'none');
   const box=await dialog.boundingBox();
   assert.ok(direction==='left'?box.x<1:direction==='right'?Math.abs(box.x+box.width-1000)<1:direction==='top'?box.y<1:Math.abs(box.y+box.height-700)<1);
   const rem=await p.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).fontSize));
   if(id==='narrow')assert.ok(Math.abs(box.width-16*rem)<1);
   if(id==='short')assert.ok(Math.abs(box.height-12*rem)<1);
   if(id==='left')await p.mouse.click(900,250);
   else if(id==='right'){
    await p.mouse.click(20,250);assert.equal(await dialog.evaluate(e=>e.open),true);
    await p.keyboard.press('Escape');
   }else if(id==='footer'){
    await dialog.getByRole('button',{name:'Appliquer',exact:true}).click();
    assert.equal(await dialog.evaluate(e=>e.returnValue),'apply');
   }else await p.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
   await p.waitForFunction(()=>!document.documentElement.hasAttribute('data-es-drawer-lock'));
   assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
   assert.equal(await trigger.getAttribute('aria-expanded'),'false');
  }
  await p.setViewportSize({width:320,height:650});
  const trigger=p.locator('[data-es-drawer-open="drawer-demo-right"]');
  await trigger.click();
  const box=await p.locator('#drawer-demo-right').boundingBox();
  assert.ok(box.x>=0&&box.x+box.width<=321);
  await p.keyboard.press('Escape');
 }finally{await p.close();}
 const noScript=await f.browser.newPage({javaScriptEnabled:false});
 try{
  await navigate(noScript,'drawers.html');
  assert.equal(await noScript.locator('[data-es-drawer-open]:visible').count(),0);
  assert.equal(await noScript.locator('dialog[open]').count(),0);
 }finally{await noScript.close();}
});
