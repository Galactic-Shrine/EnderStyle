import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileString} from 'sass';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
test('new utility families compose responsively in LTR and RTL',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:320,height:900}});
  await p.setContent(`<!doctype html><style>${css}</style><main><div id="border" class="es-border es-border-2 es-border-color-accent es-rounded-start-lg es-bg-accent es-text-on-accent es-shadow-md es-opacity-75 es-w-50 es-w-md-75 es-pt-2 es-pb-3">Test</div><div id="aspect" class="es-aspect-video es-w-50"></div><div id="divide" class="es-divide-y"><p>A</p><p hidden>B</p><p>C</p></div><div id="cq" class="es-container-query es-font-mono es-leading-tight es-text-transform-uppercase es-numeric-tabular-nums">test</div><div id="grid" class="es-grid"><div id="col" class="es-span-3 es-col-start-2">A</div></div><button id="lift" class="es-button es-hover-lift es-focus-ring">Focus</button><div class="es-position-relative"><a class="es-stretched-link" href="#">Link</a></div><div class="es-vrule"></div></main>`);
  const el=p.locator('#border');const get=prop=>el.evaluate((e,prop)=>getComputedStyle(e)[prop],prop);
  assert.equal(await get('borderTopWidth'),'2px');
  assert.equal(await get('backgroundColor'),await get('borderTopColor'));
  assert.equal(await get('borderTopLeftRadius'),'16px');assert.equal(await get('borderTopRightRadius'),'0px');
  assert.equal(await get('opacity'),'0.75');assert.equal(await get('paddingTop'),'8px');assert.equal(await get('paddingBottom'),'12px');
  assert.notEqual(await get('boxShadow'),'none');
  await p.locator('html').evaluate(e=>e.dir='rtl');
  assert.equal(await get('borderTopRightRadius'),'16px');assert.equal(await get('borderTopLeftRadius'),'0px');
  const box=await p.locator('#aspect').boundingBox();assert.ok(Math.abs(box.width/box.height-16/9)<.02);
  assert.equal(await p.locator('#divide p').last().evaluate(e=>getComputedStyle(e).borderBlockStartWidth),'1px');
  assert.equal(await p.locator('#cq').evaluate(e=>getComputedStyle(e).containerType),'inline-size');
  assert.equal(await p.locator('#cq').evaluate(e=>getComputedStyle(e).textTransform),'uppercase');
  assert.equal(await p.locator('#col').evaluate(e=>getComputedStyle(e).gridColumnStart),'2');
  await p.locator('#lift').focus();await p.waitForTimeout(250);assert.notEqual(await p.locator('#lift').evaluate(e=>getComputedStyle(e).translate),'none');
  await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('#lift').evaluate(e=>getComputedStyle(e).translate),'none');
  await p.setViewportSize({width:1280,height:900});
  const ratio=await el.evaluate(e=>e.getBoundingClientRect().width/e.parentElement.clientWidth);assert.ok(Math.abs(ratio-.75)<.02);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await f.close();}
});
test('Sass maps and mixed breakpoint units remain configurable',()=>{
 const custom=compileString('@use "EnderStyle" with ($config-utility-opacities: (half: .5), $config-utility-border-widths: (2: 3px), $grid-breakpoints: (sm: 480px, md: 48rem));',{loadPaths:[resolve('Src/Scss')]}).css;
 assert.match(custom,/\.es-opacity-md-half\s*\{[^}]*opacity: 0.5/);
 assert.match(custom,/\.es-border-2\s*\{[^}]*border-width: 3px/);
 assert.match(custom,/\.es-container-sm/);
});
