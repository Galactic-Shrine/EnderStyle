import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fixture} from './browser-fixture.mjs';
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const pairs=[
 ['nav','<nav class="es-nav es-nav--horizontal"><ul class="es-nav__links"><li><a id="nav-a" href="#" aria-current="page">Current</a></li><li><a id="nav-b" href="#">Other</a></li></ul></nav>'],
 ['nav-line','<nav class="es-nav es-nav--horizontal es-nav--underline"><ul class="es-nav__links"><li><a id="nav-line-a" href="#" aria-current="location">Current</a></li><li><a id="nav-line-b" href="#">Other</a></li></ul></nav>'],
 ['tabs','<div class="es-tabs" data-es-tabs-ready><div class="es-tabs__list" role="tablist"><a class="es-tabs__tab" id="tabs-a" role="tab" aria-selected="true" href="#">Current</a><a class="es-tabs__tab" id="tabs-b" role="tab" aria-selected="false" href="#">Other</a></div></div>'],
 ['tabs-line','<div class="es-tabs es-tabs--underline" data-es-tabs-ready><div class="es-tabs__list" role="tablist"><a class="es-tabs__tab" id="tabs-line-a" role="tab" aria-selected="true" href="#">Current</a><a class="es-tabs__tab" id="tabs-line-b" role="tab" aria-selected="false" href="#">Other</a></div></div>'],
 ['tabs-joined','<div class="es-tabs es-tabs--joined" data-es-tabs-ready><div class="es-tabs__list" role="tablist"><a class="es-tabs__tab" id="tabs-joined-a" role="tab" aria-selected="true" href="#">Current</a><a class="es-tabs__tab" id="tabs-joined-b" role="tab" aria-selected="false" href="#">Other</a></div></div>'],
 ['pagination','<ul class="es-pagination"><li><a id="pagination-a" aria-current="page" href="#">1</a></li><li><a id="pagination-b" href="#">2</a></li><li><span id="pagination-disabled" aria-disabled="true">3</span></li></ul>'],
 ['sidebar','<nav class="es-sidebar"><ul class="es-sidebar__list"><li><a class="es-sidebar__link" id="sidebar-a" aria-current="page" href="#">Current</a></li><li><a class="es-sidebar__link" id="sidebar-b" href="#">Other</a></li></ul></nav>'],
 ['tree','<ul class="es-tree es-tree--boxed"><li><a class="es-tree__row" id="tree-a" href="#" aria-current="page">Current</a></li><li><a class="es-tree__row" id="tree-b" href="#">Other</a></li></ul>'],
 ['list','<ul class="es-list"><li class="es-list__item"><a class="es-list__action" id="list-a" aria-current="page" href="#">Current</a></li><li class="es-list__item"><a class="es-list__action" id="list-b" href="#">Other</a></li></ul>'],
 ['dropdown','<div class="es-dropdown__panel"><a class="es-dropdown__item" href="#" id="dropdown-a" aria-current="page">Current</a><a class="es-dropdown__item" href="#" id="dropdown-b">Other</a></div>'],
 ['navbar','<nav class="es-navbar"><div class="es-navbar__inner"><ul class="es-navbar__links"><li><a class="es-navbar__link" href="#" id="navbar-a" aria-current="page">Current</a></li><li><a class="es-navbar__link" href="#" id="navbar-b">Other</a></li></ul></div></nav>'],
 ['navbar-clear','<nav class="es-navbar es-navbar--clear-controls"><div class="es-navbar__inner"><ul class="es-navbar__links"><li><a class="es-navbar__link" href="#" id="navbar-clear-a" aria-current="page">Current</a></li><li><a class="es-navbar__link" href="#" id="navbar-clear-b">Other</a></li></ul></div></nav>'],
 ['carousel','<div class="es-carousel__indicators"><button class="es-carousel__indicator" id="carousel-a" aria-current="true">1</button><button class="es-carousel__indicator" id="carousel-b">2</button></div>'],
 ['stepper','<ol class="es-stepper__steps"><li id="stepper-a" aria-current="step">Current</li><li id="stepper-b">Other</li></ol>'],
 ['segment','<div class="es-segmented"><label class="es-segmented__option"><input type="radio" name="segment" checked><span id="segment-a" class="es-segmented__label">Current</span></label><label class="es-segmented__option"><input type="radio" name="segment"><span id="segment-b" class="es-segmented__label">Other</span></label></div>'],
 ['chip','<div class="es-chip-group"><label class="es-chip es-chip--choice"><input type="checkbox" checked><span>Current</span></label><label class="es-chip es-chip--choice"><input type="checkbox"><span>Other</span></label></div>'],
 ['bulk','<ul class="es-list es-bulk"><li class="es-bulk__item es-list__item"><label><input type="checkbox" data-es-bulk-item checked> Current</label></li><li class="es-bulk__item es-list__item"><label><input type="checkbox" data-es-bulk-item> Other</label></li></ul>']
];
const body=`<main id="examples" class="es-stack es-gap-3 es-p-2" style="max-width:62rem;margin:auto">
<div id="probe"><span id="canvas" style="background:Canvas;color:CanvasText;forced-color-adjust:none">Canvas</span><span id="highlight" style="background:Highlight;color:HighlightText;forced-color-adjust:none">Highlight</span><span id="graytext" style="color:GrayText;forced-color-adjust:none">GrayText</span></div>
${pairs.map(([label,html])=>'<section class="es-stack es-gap-1"><strong>'+label+'</strong>'+html+'</section>').join('')}
<div id="loading" class="es-stack"><div class="es-loading"><span id="spinner" class="es-spinner" aria-hidden="true"></span> Loading</div><div class="es-loading"><span class="es-loading-dots" aria-hidden="true"><span id="dot"></span><span></span><span></span></span> Loading</div><div id="skeleton" class="es-skeleton es-skeleton--animate" aria-hidden="true"></div></div>
<progress id="progress" class="es-progress" max="100" value="60" aria-label="Progress"></progress><progress id="unknown" class="es-progress" aria-label="Loading"></progress><meter id="meter" class="es-meter" value=".4" aria-label="Meter"></meter>
<div class="es-color"><div class="es-color__swatches"><button id="swatch-a" class="es-color__swatch" aria-label="Red" aria-pressed="true" style="--es-swatch-color:#bc2345"></button><button id="swatch-b" class="es-color__swatch" aria-label="Blue" style="--es-swatch-color:#205ac7"></button><span id="swatch-preview" class="es-color__preview" style="--es-color-preview:#bc2345"></span></div></div>
</main>`;
const output=process.env.ENDERSTYLE_FORCED_SHOTS;
const before=process.env.ENDERSTYLE_FORCED_AUDIT==='1';
test('selected states and native indicators remain distinguishable in forced colors',async()=>{
 const f=await fixture();try{const p=await f.browser.newPage({forcedColors:'active',reducedMotion:'reduce'});if(output)await mkdir(output,{recursive:true});
 for(const scheme of ['light','dark']){
  await p.emulateMedia({forcedColors:'active',colorScheme:scheme,reducedMotion:'reduce'});
  await p.setViewportSize({width:1280,height:1000});
  await p.setContent(`<!doctype html><html data-es-theme="${scheme}"><meta charset="utf-8"><style>${css}</style><body class="es-surface">${body}</body></html>`);
  const result=await p.evaluate(names=>{
   const style=(e,pseudo)=>{const s=getComputedStyle(e,pseudo);return {background:s.backgroundColor,color:s.color,border:s.borderBottomColor,borderWidth:s.borderBottomWidth,borderStyle:s.borderBottomStyle,outline:s.outlineColor,outlineStyle:s.outlineStyle,decoration:s.textDecorationLine,weight:s.fontWeight,appearance:s.appearance,opacity:s.opacity,forced:s.forcedColorAdjust,inlineEnd:s.borderInlineEndColor,animation:s.animationName};};
   const records={};for(const name of names){const a=document.getElementById(name+'-a'),b=document.getElementById(name+'-b');if(a&&b)records[name]={active:style(a),inactive:style(b)};}
   records['stepper-marker']={active:style(document.querySelector('#stepper-a'),'::before'),inactive:style(document.querySelector('#stepper-b'),'::before')};
   records['chip']={active:style(document.querySelector('.es-chip--choice:first-child')),inactive:style(document.querySelector('.es-chip--choice:last-child'))};
   records['bulk']={active:style(document.querySelector('.es-bulk__item:first-child')),inactive:style(document.querySelector('.es-bulk__item:last-child'))};
   return {forced:matchMedia('(forced-colors: active)').matches,scheme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',records,canvas:style(document.getElementById('canvas')),highlight:style(document.getElementById('highlight')),gray:style(document.getElementById('graytext')),
    specials:Object.fromEntries(['progress','unknown','meter','spinner','dot','skeleton','swatch-a','swatch-b','swatch-preview','pagination-disabled'].map(id=>[id,style(document.getElementById(id))]))};
  },pairs.map(x=>x[0]));
  assert.ok(result.forced,'forced-colors emulation must be active');
  if(output){await writeFile(resolve(output,scheme+'.json'),JSON.stringify(result,null,2));await p.locator('#examples').screenshot({path:resolve(output,scheme+'.png')});}
  const changed=Object.entries(result.records).map(([name,{active,inactive}])=>({name,diff:Object.keys(active).filter(key=>active[key]!==inactive[key]),activeBg:active.background,inactiveBg:inactive.background,activeColor:active.color,inactiveColor:inactive.color}));
  if(before){console.log(JSON.stringify({scheme,palette:result.highlight,states:changed,specials:result.specials}));continue;}
  // Explicit system highlight for selected controls, with a transparent navbar variant.
  const hi=result.highlight;
  for(const name of ['nav','tabs','tabs-joined','pagination','sidebar','tree','list','dropdown','navbar','carousel','stepper-marker','segment','chip','bulk']){
   const {active,inactive}=result.records[name];assert.equal(active.background,hi.background,name+' selected background');assert.equal(active.color,hi.color,name+' selected color');assert.notEqual(active.background,inactive.background,name+' distinguishes inactive');
  }
  for(const name of ['nav-line','tabs-line']){const {active,inactive}=result.records[name];assert.equal(active.border,hi.background,name+' underline');assert.notEqual(active.border,inactive.border,name+' distinguishes inactive');}
  const {active,inactive}=result.records['navbar-clear'];assert.match(active.decoration,/underline/);assert.notEqual(active.decoration,inactive.decoration);
  assert.equal(result.specials.progress.appearance,'auto');assert.equal(result.specials.unknown.appearance,'auto');
  assert.equal(result.specials.meter.appearance,'auto');assert.equal(result.specials['pagination-disabled'].color,result.gray.color);assert.equal(result.specials['pagination-disabled'].opacity,'1');
  assert.notEqual(result.specials.spinner.border,result.specials.spinner.inlineEnd);
  assert.equal(result.specials.dot.background,result.canvas.color);
  assert.notEqual(result.specials['swatch-a'].background,result.specials['swatch-b'].background);
  assert.equal(result.specials['swatch-a'].background,result.specials['swatch-preview'].background);
 }
 }finally{await f.close();}
});

test('keyboard focus remains separately visible inside selected high-contrast controls',async()=>{
 const f=await fixture();try{const p=await f.browser.newPage({forcedColors:'active',reducedMotion:'reduce'});
 for(const scheme of ['light','dark']){
  await p.emulateMedia({forcedColors:'active',colorScheme:scheme,reducedMotion:'reduce'});
  await p.setContent(`<!doctype html><html data-es-theme="${scheme}"><meta charset="utf-8"><style>${css}</style><body class="es-surface">${body}</body></html>`);
  const palette=await p.evaluate(()=>({hi:getComputedStyle(document.querySelector('#highlight')).backgroundColor,on:getComputedStyle(document.querySelector('#highlight')).color,canvas:getComputedStyle(document.querySelector('#canvas')).color}));
  await p.keyboard.press('Tab');
  for(const id of ['tree-a','list-a','dropdown-a']){
   const el=p.locator('#'+id);await el.focus();
   const v=await el.evaluate(e=>{const s=getComputedStyle(e);return {focus:e.matches(':focus-visible'),outline:s.outlineColor,style:s.outlineStyle,width:s.outlineWidth};});
   assert.ok(v.focus,id+' keyboard modality');assert.equal(v.outline,palette.on,id+' inset outline contrasts with highlighted background');assert.equal(v.style,'solid');assert.ok(parseFloat(v.width)>=2);
  }
  for(const id of ['nav-a','tabs-a','pagination-a','sidebar-a','carousel-a']){
   const el=p.locator('#'+id);await el.focus();
   const v=await el.evaluate(e=>{const s=getComputedStyle(e);return {focus:e.matches(':focus-visible'),outline:s.outlineColor,style:s.outlineStyle};});
   assert.ok(v.focus,id+' keyboard modality');assert.equal(v.outline,palette.hi);assert.equal(v.style,'solid');
  }
  const radio=p.locator('.es-segmented__option input:checked');await radio.focus();
  assert.ok(await radio.evaluate(e=>e.matches(':focus-visible')));
  assert.equal(await p.locator('#segment-a').evaluate(e=>getComputedStyle(e).outlineColor),palette.on);
  const swatch=p.locator('#swatch-a');await swatch.focus();
  assert.equal(await swatch.evaluate(e=>getComputedStyle(e).outlineColor),palette.canvas);
 }
 }finally{await f.close();}
});
