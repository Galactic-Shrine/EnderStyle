import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const html=layout['forms-advanced.html'].cards.filter(c=>c.id.startsWith('form-adorn')).map(c=>'<section id="'+c.id+'">'+c.html+'</section>').join('');
test('decorative and interactive adornments preserve labels, keyboard, native values and five sizes',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:320,height:900}});
  await p.route('**/Demo/form-adorn-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script>${html}`}));
  await p.goto(f.url.replace('index.html','form-adorn-fixture.html'));
  await p.locator('#form-adorn .es-field-adorn').first().locator('svg').click();
  assert.ok(await p.locator('#adorn-search').evaluate(e=>e===document.activeElement));
  await p.locator('#adorn-search').fill('Test');assert.equal(await p.locator('#adorn-search').inputValue(),'Test');
  await p.locator('#form-adorn-action button').click();assert.equal(await p.locator('#adorn-password').getAttribute('type'),'text');
  const heights=await p.locator('#form-adorn-sizes .es-field-adorn').evaluateAll(nodes=>nodes.map(n=>parseFloat(getComputedStyle(n).minBlockSize)));
  assert.equal(heights.length,5);assert.ok(heights.every((v,i)=>!i||v>heights[i-1]),String(heights));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.locator('html').evaluate(e=>e.dir='rtl');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await f.close();}
});
