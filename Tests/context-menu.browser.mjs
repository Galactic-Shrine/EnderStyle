import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8'),js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');let f;
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('keyboard and summary context menu align to logical start; pointer uses the real click position',async()=>{
 const p=await f.browser.newPage({viewport:{width:950,height:700}});
 try{
  await p.setContent('<!doctype html><style>'+css+'</style><div style="margin:150px;max-width:500px"><div data-es-context class="es-context" id="context"><div data-es-context-area class="es-context__area" tabindex="0">File</div><details data-es-context-details><summary class="es-context__trigger">Actions</summary><div data-es-context-panel class="es-context__panel"><button type="button">Open</button></div></details></div></div>');await p.addScriptTag({content:js});
  const root=p.locator('#context'),area=root.locator('[data-es-context-area]'),panel=root.locator('[data-es-context-panel]'),summary=root.locator('summary');
  for(const direction of ['ltr','rtl']){
   await root.evaluate((el,dir)=>el.dir=dir,direction);
   await area.focus();await p.keyboard.press('Shift+F10');const a=await area.boundingBox(),b=await panel.boundingBox();
   assert.ok(Math.abs((direction==='rtl'?a.x+a.width-b.x-b.width:a.x-b.x))<2,JSON.stringify({direction,a,b}));await p.keyboard.press('Escape');assert.ok(await area.evaluate(e=>document.activeElement===e));
   await summary.click();const c=await summary.boundingBox(),d=await panel.boundingBox();assert.ok(Math.abs((direction==='rtl'?c.x+c.width-d.x-d.width:c.x-d.x))<2,JSON.stringify({direction,c,d}));await p.keyboard.press('Escape');
   await area.click({button:'right',position:{x:120,y:20}});const e=await panel.boundingBox();assert.ok(Math.abs(e.x-(a.x+120))<3,JSON.stringify({direction,a,e}));await p.keyboard.press('Escape');
  }
  await area.focus();await p.keyboard.press('Shift+F10');await p.setViewportSize({width:740,height:700});
  await p.waitForFunction(()=>{const a=document.querySelector('[data-es-context-area]').getBoundingClientRect(),b=document.querySelector('[data-es-context-panel]').getBoundingClientRect();return Math.abs(a.right-b.right)<2;});await p.keyboard.press('Escape');
  await p.setViewportSize({width:320,height:680});await root.evaluate(e=>{e.parentElement.style.margin='12px';});await area.focus();await p.keyboard.press('Shift+F10');const b=await panel.boundingBox();assert.ok(b.x>=7&&b.x+b.width<=313);
 }finally{await p.close();}
});
