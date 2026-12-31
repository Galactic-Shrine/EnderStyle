import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileString} from 'sass';
import {resolve} from 'node:path';
import {fixture} from './browser-fixture.mjs';

const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const sizes=['xs','sm','md','lg','xl'];
const controls=`<label class="es-label">Label<input class="es-input" type="text"></label><select class="es-select"><option>Option</option></select><textarea class="es-textarea"></textarea><label class="es-check"><input type="checkbox">Check</label><label class="es-check"><input type="radio">Radio</label><label class="es-switch"><input type="checkbox" checked>Switch</label><input class="es-range" type="range"><input class="es-file" type="file"><div class="es-input-group"><span class="es-input-group__addon">@</span><input class="es-input" type="email"><button class="es-button">OK</button></div><div class="es-password"><input class="es-input" type="password"><button class="es-password__toggle">Show</button></div><input class="es-input es-otp-input" inputmode="numeric" maxlength="6"><div class="es-floating-label"><input class="es-input" placeholder="Name"><label class="es-label">Name</label></div><input class="es-color__input" type="color"><div class="es-rating"><svg class="es-rating__symbol"></svg></div><div class="es-interval"></div><div class="es-calendar"><button class="es-calendar__day">1</button></div>`;
const body=`<main><div id="default">${controls}</div>${sizes.map(s=>`<section class="es-control--${s}" id="${s}">${controls}</section>`).join('')}<div class="es-control--xs"><input id="override" class="es-input es-control--xl"></div><input id="direct" class="es-input es-control--sm"></main>`;

test('five opt-in control sizes cover native and advanced controls and preserve the default',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:1440,height:900}});
  await p.setContent(`<!doctype html><style>${css}</style>${body}`);
  const metrics=()=>p.evaluate(()=>{
   const specs=[['.es-input','minBlockSize'],['.es-select','minBlockSize'],['.es-textarea','minBlockSize'],['.es-check input[type=checkbox]','width'],['.es-check input[type=radio]','width'],['.es-switch input','height'],['.es-range','minBlockSize'],['.es-file','minBlockSize'],['.es-input-group__addon','minBlockSize'],['.es-input-group .es-button','minBlockSize'],['.es-password__toggle','minBlockSize'],['.es-otp-input','minBlockSize'],['.es-floating-label .es-input','minBlockSize'],['.es-color__input','height'],['.es-rating__symbol','width'],['.es-interval','--es-interval-thumb-size'],['.es-calendar__day','minBlockSize']];
   const values={};
   for(const id of ['default','xs','sm','md','lg','xl']) values[id]=specs.map(([selector,property])=>{const style=getComputedStyle(document.querySelector('#'+id+' '+selector));return parseFloat(property.startsWith('--')?style.getPropertyValue(property):style[property]);});
   return {values,direct:parseFloat(getComputedStyle(document.querySelector('#direct')).minBlockSize),override:parseFloat(getComputedStyle(document.querySelector('#override')).minBlockSize)};
  });
  const result=await metrics();
  for(let i=0;i<result.values.md.length;i++){
   const series=sizes.map(s=>result.values[s][i]);
   // Custom-property values may remain calc expressions; check the visible thumb in its dedicated interval tests.
   if(series.some(Number.isNaN))continue;
   assert.ok(series.every((v,n)=>n===0||v>series[n-1]),'control size '+i+': '+series);
   assert.ok(Math.abs(result.values.md[i]-result.values.default[i])<.2,'default '+i);
  }
  assert.ok(Math.abs(result.direct-result.values.sm[0])<.2);
  assert.ok(Math.abs(result.override-result.values.xl[0])<.2);
  for(const width of [320,390,1440,2560]){
   await p.setViewportSize({width,height:900});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
  }
  await p.close();
 }finally{await f.close();}
});
test('Sass sizing scales remain configurable',()=>{
 const custom=compileString('@use "EnderStyle" with ($config-control-scales: (xs: .7, sm: .85, md: 1, lg: 1.2, xl: 1.5));',{loadPaths:[resolve('Src/Scss')]}).css;
 assert.match(custom,/\.es-control--xl\s*\{[^}]*--es-control-scale: 1.5/);
});
