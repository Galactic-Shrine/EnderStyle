import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function open(){
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 await p.route('**/Demo/visual-style-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script>
 <main id="stage" class="es-surface" data-es-theme="light"><article class="es-card" id="card"><div class="es-card__body"><button id="button" class="es-button es-button--success" type="button">Success</button><button id="confirm" class="es-button" type="button">Confirm</button><label for="field">Name</label><input id="field" class="es-input"><span class="es-badge es-badge--filled es-badge--info" id="badge">Info</span></div></article>
 <div class="es-toast es-toast--info" id="toast"><div class="es-toast__body">Toast</div></div>
 <div id="nested" class="es-card es-style--classic"><button id="raised" class="es-button es-button--danger es-style--3d">Raised</button><button id="classic" class="es-button es-style--classic">Classic</button><input id="classic-field" class="es-input"></div>
 <details class="es-dropdown" id="menu" data-es-dropdown><summary>Menu</summary><div class="es-dropdown__panel"><button class="es-dropdown__item" aria-pressed="true">Selected</button></div></details>
 </main>`}));
 await p.goto(f.url.replace('index.html','visual-style-fixture.html'));return p;
}
test('two visual families preserve colors and size while supporting nested local overrides',async()=>{
 const p=await open();try{
  const snapshot=()=>p.evaluate(()=>Object.fromEntries(['button','confirm','card','field','toast','badge','raised','classic','classic-field'].map(id=>{const e=document.getElementById(id),s=getComputedStyle(e),b=e.getBoundingClientRect();return [id,{shadow:s.boxShadow,background:s.backgroundColor,color:s.color,width:b.width,height:b.height,radius:s.borderRadius}];})));
  for(const theme of ['light','dark','ender']){
   await p.locator('#stage').evaluate((e,t)=>e.dataset.esTheme=t,theme);
   const sets={};
   for(const style of ['classic','3d']){
    await p.locator('html').evaluate((e,s)=>e.dataset.esStyle=s,style);
    sets[style]=await snapshot();
   }
   for(const id of ['button','confirm','card','field','toast','badge']){
    for(const style of ['3d'])for(const key of ['background','color','width','height','radius'])assert.equal(sets[style][id][key],sets.classic[id][key],theme+' '+style+' '+id+' '+key);
    assert.match(sets['3d'][id].shadow,/inset/,theme+' '+id);
   }
   assert.notEqual(sets.classic.toast.shadow,'none');
   assert.match(sets.classic.raised.shadow,/inset/);
   assert.equal(sets['3d'].classic.shadow,'none');
   assert.equal(sets['3d']['classic-field'].shadow,'none');
   const contrasts=await p.evaluate(()=>{
    function luminance(c){return c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
    return ['button','confirm','field','badge','raised'].map(id=>{const s=getComputedStyle(document.getElementById(id)),a=luminance(s.color),b=luminance(s.backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
   });assert.ok(contrasts.every(r=>r>=4.5),theme+' '+contrasts);
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
test('forced colors retain visible keyboard focus for raised buttons and fields',async()=>{
 const p=await open();try{
  await p.locator('html').evaluate(e=>e.dataset.esStyle='3d');
  await p.emulateMedia({forcedColors:'active'});
  for(const id of ['button','field']){
   await p.locator('#'+id).focus();
   const style=await p.locator('#'+id).evaluate(e=>({outline:getComputedStyle(e).outlineStyle,width:parseFloat(getComputedStyle(e).outlineWidth),shadow:getComputedStyle(e).boxShadow,focus:document.activeElement===e}));
   assert.ok(style.focus&&style.outline==='solid'&&style.width>=2,id);
   assert.equal(style.shadow,'none',id);
  }
  await p.locator('#menu > summary').click();
  const selected=p.locator('#menu [aria-pressed=true]');
  await selected.focus();
  const selectedStyle=await selected.evaluate(e=>{const sample=document.createElement('span');sample.style.cssText='forced-color-adjust:none;background:Highlight;color:HighlightText';document.body.append(sample);const a=getComputedStyle(e),b=getComputedStyle(sample);return [a.backgroundColor,a.color,a.outlineColor,b.backgroundColor,b.color];});
  assert.equal(selectedStyle[0],selectedStyle[3]);assert.equal(selectedStyle[1],selectedStyle[4]);assert.equal(selectedStyle[2],selectedStyle[4]);
 }finally{await p.close();}
});
