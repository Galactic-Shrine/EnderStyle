import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(mode='single',native=false,openBoth=false){
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 const name=native?'name="native-group"':'';
 await p.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style><button id="outside">Outside</button><div id="root" data-es-accordion="'+mode+'"><details id="a" '+name+' open><summary id="sa">A</summary><button id="inA">Action A</button></details><details id="b" '+name+' '+(openBoth?'open':'')+'><summary id="sb">B</summary><button id="inB">Action B</button></details></div>');
 await p.addScriptTag({content:js});return p;
}
for(const native of [false,true])test('opening another panel '+(native?'with native name':'without native name')+' restores focus when the old panel closes',async()=>{
 const p=await page('single',native);
 try{
  await p.locator('#inA').focus();
  await p.evaluate(()=>b.open=true);
  await p.waitForFunction(()=>b.open&&!a.open);
  await p.waitForTimeout(70);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'sa');
  await p.locator('#outside').focus();
  await p.evaluate(()=>a.open=true);
  await p.waitForFunction(()=>a.open&&!b.open);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'outside');
 }finally{await p.close();}
});
test('switching a multiple accordion to single preserves the focused panel and closes the others',async()=>{
 const p=await page('multiple',false,true);
 try{
  await p.locator('#inB').focus();
  await p.evaluate(()=>root.dataset.esAccordion='single');
  await p.waitForTimeout(80);
  assert.deepEqual(await p.evaluate(()=>[a.open,b.open,document.activeElement.id]),[false,true,'inB']);
  await p.evaluate(()=>root.dataset.esAccordion='multiple');
  await p.evaluate(()=>a.open=true);
  await p.waitForTimeout(80);
  assert.deepEqual(await p.evaluate(()=>[a.open,b.open]),[true,true]);
 }finally{await p.close();}
});
test('initializing a single accordion with a focus in the second open panel preserves that panel',async()=>{
 const p=await page('multiple',false,true);
 try{
  await p.evaluate(()=>{EnderStyle.accordion.init(root)();inB.focus();root.dataset.esAccordion='single';EnderStyle.accordion.init(root);});
  await p.waitForTimeout(80);
  assert.deepEqual(await p.evaluate(()=>[a.open,b.open,document.activeElement.id]),[false,true,'inB']);
 }finally{await p.close();}
});

test('closing a multiple accordion panel directly returns focus to its summary',async()=>{
 const p=await page('multiple',false,true);
 try{
  await p.locator('#inB').focus();await p.evaluate(()=>b.open=false);
  await p.waitForTimeout(70);
  assert.deepEqual(await p.evaluate(()=>[a.open,b.open,document.activeElement.id]),[true,false,'sb']);
 }finally{await p.close();}
});

test('a summary focus handler can reopen its panel without leaving the sibling open',async()=>{
 const p=await page();
 try{
  await p.locator('#inA').focus();
  await p.evaluate(()=>{sa.addEventListener('focus',()=>a.open=true,{once:true});b.open=true;});
  await p.waitForTimeout(100);
  assert.deepEqual(await p.evaluate(()=>[a.open,b.open,document.activeElement.id]),[true,false,'sa']);
 }finally{await p.close();}
});
