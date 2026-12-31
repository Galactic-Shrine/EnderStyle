import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup,hash){
 const p=await f.browser.newPage({viewport:{width:950,height:600}});await p.setContent('<!doctype html><style>'+css+'</style>'+markup);if(hash)await p.evaluate(hash=>location.hash=hash,hash);await p.addScriptTag({content:js});return p;
}
const tabs=(disabled='')=>`<div id="tabs" data-es-tabs><nav data-es-tablist><a href="#first" id="firstTab" data-es-tab ${disabled==='first'?'aria-disabled="true"':''}>First</a><a href="#caf%C3%A9" id="cafeTab" data-es-tab ${disabled==='second'?'aria-disabled="true"':''}>Café</a><a href="#third" id="thirdTab" data-es-tab>Third</a></nav><section id="first" data-es-tabpanel>First</section><section id="café" data-es-tabpanel>Café</section><section id="third" data-es-tabpanel>Third</section></div>`;
test('tabs honor percent-encoded accented fragments both at initialization and hash change',async()=>{
 const p=await page(tabs(),'%63af%C3%A9');
 try{
  assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'cafeTab');
  await p.evaluate(()=>location.hash='first');await p.waitForFunction(()=>document.querySelector('[aria-selected=true]')?.id==='firstTab');
  await p.evaluate(()=>location.hash='%63af%C3%A9');await p.waitForFunction(()=>document.querySelector('[aria-selected=true]')?.id==='cafeTab');
  await p.evaluate(()=>location.hash='%ZZ');await p.waitForTimeout(80);assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'cafeTab');
 }finally{await p.close();}
});
test('disabled tabs are skipped by keyboard and cannot activate by mouse, app click or hash',async()=>{
 const p=await page(tabs('second'));
 try{
  await p.locator('#firstTab').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'thirdTab');
  await p.evaluate(()=>{window.calls=0;cafeTab.addEventListener('click',()=>calls++);});
  await p.locator('#cafeTab').click({force:true});assert.equal(await p.evaluate(()=>calls),0);assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'thirdTab');
  const activate=await p.locator('#cafeTab').evaluate(e=>e.dispatchEvent(new MouseEvent('auxclick',{button:1,bubbles:true,cancelable:true})));assert.equal(activate,false);
  await p.evaluate(()=>location.hash='caf%C3%A9');await p.waitForTimeout(80);assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'thirdTab');
  await p.locator('#thirdTab').focus();await p.keyboard.press('ArrowLeft');assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'firstTab');
 }finally{await p.close();}
});
test('a disabled first tab and disabled hash target fall back to the first available tab',async()=>{
 const p=await page(tabs('first'),'first');
 try{
  assert.equal(await p.locator('[aria-selected=true]').getAttribute('id'),'cafeTab');assert.equal(await p.locator('#firstTab').getAttribute('tabindex'),'-1');
 }finally{await p.close();}
});
test('an old tabs disposer cannot erase a newly initialized tablist',async()=>{
 const p=await page(tabs());
 try{
  const same=await p.evaluate(()=>{const stop=EnderStyle.tabs.init(tabs);stop();const fresh=EnderStyle.tabs.init(tabs);stop();return EnderStyle.tabs.init(tabs)===fresh;});
  assert.equal(same,true);assert.equal(await p.locator('#tabs').getAttribute('data-es-tabs-ready'),'');
  await p.locator('#thirdTab').click();assert.equal(await p.locator('#thirdTab').getAttribute('aria-selected'),'true');
 }finally{await p.close();}
});
const spoiler='<details id="spoiler" data-es-spoiler data-es-spoiler-ready="authored"><summary>Disclosure</summary><div id="content" data-es-spoiler-content><button>Action</button></div></details>';
test('spoiler disposal restores authored state and an old disposer cannot remove inert from a replacement',async()=>{
 const p=await page(spoiler);
 try{
  const result=await p.evaluate(()=>{const stop=EnderStyle.spoiler.init(spoiler);stop();const restored=[spoiler.getAttribute('data-es-spoiler-ready'),content.inert,content.getAttribute('aria-hidden')];const fresh=EnderStyle.spoiler.init(spoiler);stop();return {restored,same:EnderStyle.spoiler.init(spoiler)===fresh,ready:spoiler.hasAttribute('data-es-spoiler-ready'),inert:content.inert};});
  assert.deepEqual(result,{restored:['authored',false,null],same:true,ready:true,inert:true});
  await p.locator('summary').click();await p.waitForFunction(()=>!content.inert);assert.ok(await p.locator('#content button').isVisible());
 }finally{await p.close();}
});
const carousel=(attr='data-es-carousel')=>`<div id="carousel" ${attr} data-es-carousel-autoplay="true" data-es-carousel-interval="1000" data-es-carousel-loop="true"><div id="slide1" data-es-carousel-slide><button id="focus1">One</button></div><div id="slide2" data-es-carousel-slide><button id="focus2">Two</button></div><div id="controls" data-es-carousel-controls hidden><button type="button" data-es-carousel-prev>Prev</button><button type="button" data-es-carousel-next>Next</button><button type="button" data-es-carousel-toggle data-es-carousel-play-label="Play" data-es-carousel-pause-label="Pause">Pause</button></div></div>`;
test('obsolete carousel disposal cannot hide the replacement controls or alter its active slide',async()=>{
 const p=await page(carousel());
 try{
  const result=await p.evaluate(()=>{const stop=EnderStyle.carousel.init(carousel);stop();const fresh=EnderStyle.carousel.init(carousel);stop();return {same:EnderStyle.carousel.init(carousel)===fresh,ready:carousel.hasAttribute('data-es-carousel-ready'),controlsHidden:controls.hidden,slide2Hidden:slide2.hidden};});
  assert.deepEqual(result,{same:true,ready:true,controlsHidden:false,slide2Hidden:true});
  await p.locator('[data-es-carousel-next]').click();assert.ok(await p.locator('#slide2').isVisible());
 }finally{await p.close();}
});
test('initializing autoplay around an already focused slide keeps that slide and stops rotation',async()=>{
 const p=await page(carousel(''));
 try{
  await p.locator('#focus1').focus();
  await p.evaluate(()=>{carousel.dataset.esCarousel='';EnderStyle.carousel.init(carousel);});
  await p.waitForTimeout(1400);
  assert.equal(await p.locator('#carousel').getAttribute('data-es-carousel-playing'),'false');
  assert.equal(await p.locator('#carousel').getAttribute('data-es-carousel-rotating'),'false');
  assert.ok(await p.locator('#focus1').evaluate(e=>e===document.activeElement));
  assert.ok(await p.locator('#slide1').isVisible());
 }finally{await p.close();}
});
test('initializing a carousel around a focus in a later slide does not hide that focused control',async()=>{
 const p=await page(carousel(''));
 try{
  await p.locator('#focus2').focus();await p.evaluate(()=>{carousel.dataset.esCarousel='';EnderStyle.carousel.init(carousel);});
  assert.ok(await p.locator('#slide2').isVisible());assert.ok(await p.locator('#focus2').evaluate(e=>e===document.activeElement));
  assert.equal(await p.locator('#carousel').getAttribute('data-es-carousel-playing'),'false');
 }finally{await p.close();}
});

test('documented disabled tab has a distinct noninteractive style in all themes and forced colors',async()=>{
 const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
 const example=layout['tabs.html'].cards.find(c=>c.id==='tabs-disabled');
 const p=await page(example.html+'<span id="system-disabled" style="color:GrayText;forced-color-adjust:none">Reference</span>');
 try{
  const disabled=p.locator('[aria-disabled=true]');
  for(const theme of ['light','dark','ender']){
   await p.evaluate(theme=>document.documentElement.dataset.esTheme=theme,theme);
   const before=await disabled.evaluate(e=>({opacity:getComputedStyle(e).opacity,cursor:getComputedStyle(e).cursor,background:getComputedStyle(e).backgroundColor}));
   await disabled.hover({force:true});
   const hover=await disabled.evaluate(e=>getComputedStyle(e).backgroundColor);
   assert.equal(before.opacity,'0.65');assert.equal(before.cursor,'not-allowed');assert.equal(hover,before.background);
  }
  await p.emulateMedia({forcedColors:'active'});
  const actual=await disabled.evaluate(e=>({opacity:getComputedStyle(e).opacity,color:getComputedStyle(e).color,reference:getComputedStyle(document.getElementById('system-disabled')).color}));
  assert.equal(actual.opacity,'1');assert.equal(actual.color,actual.reference);
 }finally{await p.close();}
});


test('spoiler reopening from summary focus does not leave content inert',async()=>{
 const p=await page('<details class="es-spoiler es-spoiler--click" id="focus-spoiler" data-es-spoiler open><summary id="focus-summary">Summary</summary><div data-es-spoiler-content id="focus-content"><button id="inner-action">Action</button></div></details>');
 try{
  await p.locator('#inner-action').focus();
  await p.evaluate(()=>{const details=document.getElementById('focus-spoiler');details.querySelector('summary').addEventListener('focus',()=>details.open=true,{once:true});details.open=false;});
  await p.waitForFunction(()=>document.getElementById('focus-spoiler').open===true);
  assert.equal(await p.locator('#focus-content').evaluate(e=>e.inert),false);
  assert.equal(await p.locator('#focus-content').getAttribute('aria-hidden'),null);
  await p.locator('#inner-action').focus();assert.ok(await p.locator('#inner-action').evaluate(e=>e===document.activeElement));
 }finally{await p.close();}
});
