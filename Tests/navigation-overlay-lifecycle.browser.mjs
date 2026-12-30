import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage({viewport:{width:1000,height:600}});await p.setContent('<!doctype html><style>'+css+'</style>'+markup);await p.addScriptTag({content:js});return p;
}
test('scrollspy removes the current indication when every controlled section is hidden and restores it when visible',async()=>{
 const p=await page('<nav data-es-scrollspy data-es-scrollspy-root="region" id="spy"><a href="#section1">One</a><a href="#section2">Two</a></nav><div id="region" style="height:130px;overflow:auto"><section id="section1" style="height:120px">One</section><section id="section2" style="height:120px">Two</section></div>');
 try{
  assert.equal(await p.locator('#spy [aria-current=location]').getAttribute('href'),'#section1');
  await p.evaluate(()=>{section1.hidden=true;section2.hidden=true;});
  await p.waitForFunction(()=>!document.querySelector('#spy [aria-current]'));
  assert.equal(await p.locator('#spy [aria-current]').count(),0);
  await p.evaluate(()=>{section2.hidden=false;});
  await p.waitForFunction(()=>document.querySelector('#spy [aria-current=location]')?.getAttribute('href')==='#section2');
 }finally{await p.close();}
});
test('a shared native popover follows the trigger which actually opened it',async()=>{
 const p=await page('<button id="a" data-es-popover popovertarget="panel" style="position:fixed;left:100px;top:100px">First</button><button id="b" data-es-popover popovertarget="panel" style="position:fixed;left:750px;top:300px">Second</button><div class="es-popover" id="panel" popover><p>Shared popover</p></div>');
 try{
  for(const [id,method] of [['a','click'],['b','keyboard'],['a','programmatic']]){
   if(method==='click')await p.locator('#'+id).click();
   else if(method==='keyboard'){await p.locator('#'+id).focus();await p.keyboard.press('Enter');}
   else await p.evaluate(id=>document.querySelector('#panel').showPopover({source:document.getElementById(id)}),id);await p.waitForFunction(()=>document.querySelector('#panel').hasAttribute('data-es-overlay-positioned'));
   const a=await p.locator('#'+id).boundingBox(),b=await p.locator('#panel').boundingBox();
   assert.ok(Math.abs((a.x+a.width/2)-(b.x+b.width/2))<55,JSON.stringify({id,a,b}));
   assert.ok(b.y>=a.y+a.height-1,JSON.stringify({id,a,b}));
   await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('#panel').matches(':popover-open')&&!document.querySelector('#panel').hasAttribute('data-es-overlay-positioned'));
  }
  await p.evaluate(()=>{const stop=EnderStyle.overlay.initPopover(a);stop();EnderStyle.overlay.initPopover(a);stop();});
  await p.locator('#a').click();await p.waitForFunction(()=>document.querySelector('#panel').hasAttribute('data-es-overlay-positioned'));
  await p.locator('#a').evaluate(e=>e.style.left='400px');await p.setViewportSize({width:980,height:600});
  await p.waitForFunction(()=>Math.abs(panel.getBoundingClientRect().left+panel.offsetWidth/2-(a.getBoundingClientRect().left+a.offsetWidth/2))<5);
 }finally{await p.close();}
});
