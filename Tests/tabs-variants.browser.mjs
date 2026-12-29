import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const examples=layout['tabs.html'].cards.filter(card=>card.id.startsWith('tabs-')).map(card=>'<article id="example-'+card.id+'">'+card.html+'</article>').join('');
const html='<!doctype html><html lang="fr" data-es-theme="ender"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script></head><body class="es-surface">'+examples+'</body></html>';

async function open(options={}){
  const p=await f.browser.newPage({viewport:{width:1000,height:850},...options});
  const errors=[];p.on('pageerror',error=>errors.push(error.message));
  await p.route('**/Demo/tabs-variants-test.html',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await p.goto(f.url.replace('index.html','tabs-variants-test.html'));
  return {p,errors};
}
const example=(p,name)=>p.locator('#example-tabs-'+name);

test('tab modifiers compose visual styles without changing anchor activation',async()=>{
  const {p,errors}=await open();
  try{
    const names=['underline','pills','joined','centered','full','vertical','icons','icon-only'];
    for(const name of names){
      const root=example(p,name),tabs=root.getByRole('tab');assert.equal(await tabs.count(),3,name);
      assert.equal(await tabs.first().getAttribute('aria-selected'),'true',name);
      await tabs.nth(1).click();
      assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true',name);
      assert.equal(await root.getByRole('tabpanel').count(),1,name);
      assert.equal(await root.getByRole('tabpanel').isVisible(),true,name);
    }
    const underline=example(p,'underline').locator('[aria-selected=true]');
    const selected=await underline.evaluate(e=>{const s=getComputedStyle(e);return {border:s.borderBlockEndWidth,bg:s.backgroundColor,color:s.color,borderColor:s.borderBlockEndColor};});
    assert.equal(selected.border,'3px');assert.equal(selected.bg,'rgba(0, 0, 0, 0)');assert.equal(selected.color,selected.borderColor);
    const pill=example(p,'pills').locator('[aria-selected=true]');
    assert.equal(await pill.evaluate(e=>getComputedStyle(e).borderRadius),'999px');
    const joined=example(p,'joined').getByRole('tablist');
    assert.equal(await joined.evaluate(e=>getComputedStyle(e).gap),'1px');
    const centered=example(p,'centered').getByRole('tablist');
    assert.equal(await centered.evaluate(e=>getComputedStyle(e).justifyContent),'center');
    const widths=await example(p,'full').getByRole('tab').evaluateAll(tabs=>tabs.map(e=>e.getBoundingClientRect().width));
    assert.ok(Math.max(...widths)-Math.min(...widths)<1);
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('responsive vertical tabs remain vertically keyboard-operable when beside or above panels',async()=>{
  const {p,errors}=await open();
  try{
    const root=example(p,'vertical'),list=root.getByRole('tablist'),tabs=root.getByRole('tab');
    const arrangement=()=>root.evaluate(e=>{
      const list=e.querySelector('.es-tabs__list').getBoundingClientRect(),panel=e.querySelector('.es-tabs__panels').getBoundingClientRect();
      return {sideBySide:panel.left>=list.right&&Math.abs(list.top-panel.top)<2,stacked:panel.top>=list.bottom&&Math.abs(panel.left-list.left)<2};
    });
    assert.equal(await list.getAttribute('aria-orientation'),'vertical');
    assert.ok((await arrangement()).sideBySide);
    await tabs.first().focus();
    await p.keyboard.press('ArrowDown');assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
    await p.keyboard.press('ArrowRight');assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
    await p.keyboard.press('ArrowUp');assert.equal(await tabs.first().getAttribute('aria-selected'),'true');
    await p.setViewportSize({width:320,height:900});
    assert.ok((await arrangement()).stacked);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await list.getAttribute('aria-orientation'),'vertical');
    await p.keyboard.press('End');assert.equal(await tabs.last().getAttribute('aria-selected'),'true');
    await p.keyboard.press('ArrowDown');assert.equal(await tabs.first().getAttribute('aria-selected'),'true');
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('icon-only accessible names and unenhanced anchor fallbacks are preserved',async()=>{
  const {p}=await open({viewport:{width:320,height:900}});
  try{
    const root=example(p,'icon-only');
    assert.equal(await root.locator('svg[aria-hidden=true]').count(),3);
    await root.getByRole('tab',{name:'Composants'}).click();
    assert.ok(await root.getByRole('tabpanel',{name:'Composants'}).isVisible());
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }finally{await p.close();}
  const {p:fallback}=await open({javaScriptEnabled:false,viewport:{width:320,height:900}});
  try{
    const vertical=example(fallback,'vertical');
    assert.equal(await vertical.locator('[data-es-tabpanel]:visible').count(),3);
    assert.equal(await vertical.getByRole('tab').count(),0);
    await vertical.getByRole('link',{name:'Détails'}).click();
    assert.ok(fallback.url().endsWith('#tabs-vertical-details'));
    assert.equal(await example(fallback,'icon-only').getByRole('link',{name:'Aperçu'}).count(),1);
    assert.ok(await fallback.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }finally{await fallback.close();}
});
