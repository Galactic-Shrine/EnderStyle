import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const example=layout['timeline.html'].cards.find(card=>card.id==='timeline-branched');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');

test('branch chronology: native list order, two branches, responsive and RTL',async()=>{
 const f=await fixture();
 try{
  const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
  await p.setContent(`<html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body>${example.html}</body></html>`);
  assert.equal(await p.locator('#timeline-list-branched > li').count(),3);
  assert.equal(await p.locator('.es-timeline__branch-list > li').count(),4);
  const measure=()=>p.locator('#timeline-list-branched > li').evaluateAll(items=>items.slice(0,2).map(item=>{
   const b=item.querySelector('.es-timeline__branch').getBoundingClientRect(),m=item.querySelector('.es-timeline__marker').getBoundingClientRect(),c=item.querySelector('.es-timeline__content').getBoundingClientRect();
   return {bx:b.x+b.width/2,mx:m.x+m.width/2,cx:c.x+c.width/2,by:b.y,cb:c.bottom,inside:b.left>=0&&b.right<=innerWidth};
  }));
  assert.ok((await measure()).every(x=>x.by>=x.cb&&x.inside));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1280,height:900});
  assert.deepEqual((await measure()).map(x=>x.bx>x.mx),[true,false]);
  assert.ok((await measure()).every(x=>x.inside&&(x.bx-x.mx)*(x.cx-x.mx)<0));
  await p.locator('html').evaluate(e=>e.dir='rtl');
  assert.deepEqual((await measure()).map(x=>x.bx>x.mx),[false,true]);
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((e,t)=>e.setAttribute('data-es-theme',t),theme);
   assert.ok((await measure()).every(x=>x.inside));
  }
  await p.emulateMedia({forcedColors:'active'});
  assert.ok(await p.locator('.es-timeline__branch').first().evaluate(e=>getComputedStyle(e,'::before').backgroundColor!=='rgba(0, 0, 0, 0)'));
  await p.close();
 }finally{await f.close();}
});
