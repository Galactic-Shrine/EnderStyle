import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const examples=layout['cards.html'].cards.filter(card=>card.id.startsWith('card-')).map(card=>'<article id="example-'+card.id+'">'+card.html+'</article>').join('');
const html='<!doctype html><html lang="fr" data-es-theme="ender"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"></head><body class="es-surface">'+examples+'</body></html>';

async function open(options={}){
  const p=await f.browser.newPage({viewport:{width:1000,height:850},...options});
  const errors=[];p.on('pageerror',error=>errors.push(error.message));
  await p.route('**/Demo/card-variants-test.html',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await p.goto(f.url.replace('index.html','card-variants-test.html'));
  return {p,errors};
}
const example=(p,name)=>p.locator('#example-card-'+name);

test('card media, actions and density retain modular layout without JavaScript',async()=>{
  const {p,errors}=await open({javaScriptEnabled:false,viewport:{width:320,height:900}});
  try{
    const media=example(p,'media').locator('.es-card__media');
    assert.equal(await media.count(),2);
    for(const element of [media.first(),media.last()]){
      const ratio=await element.evaluate(e=>{const r=e.getBoundingClientRect();return r.width/r.height;});
      assert.ok(Math.abs(ratio-16/9)<.02);
    }
    assert.ok(await media.first().evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius)>0));
    assert.ok(await media.last().evaluate(e=>parseFloat(getComputedStyle(e).borderBottomLeftRadius)>0));
    assert.equal(await media.last().locator('img').evaluate(e=>getComputedStyle(e).objectFit),'contain');
    assert.ok(await media.last().locator('img').evaluate(e=>e.complete&&e.naturalWidth>0));
    const actions=example(p,'actions').locator('.es-card__actions');
    assert.equal(await actions.locator('button').count(),2);
    const edgePadding=await example(p,'actions').locator('.es-card__header,.es-card__footer').evaluateAll(elements=>elements.map(e=>parseFloat(getComputedStyle(e).paddingTop)));
    assert.ok(edgePadding.length>=2&&edgePadding.every(v=>v===8));
    const body=example(p,'actions').locator('.es-card__body').first();
    assert.equal(await body.evaluate(e=>parseFloat(getComputedStyle(e).paddingTop)),12);
    assert.equal(await body.evaluate(e=>parseFloat(getComputedStyle(e).paddingInlineStart)),20);
    assert.equal(await body.evaluate(e=>getComputedStyle(e.firstElementChild).marginBlockStart),'0px');
    assert.equal(await body.evaluate(e=>getComputedStyle(e.lastElementChild).marginBlockEnd),'0px');
    await actions.locator('button').first().focus();
    assert.ok(await actions.locator('button').first().evaluate(e=>e===document.activeElement));
    const pads=await example(p,'density').locator('.es-card__body').evaluateAll(elements=>elements.map(e=>parseFloat(getComputedStyle(e).paddingTop)));
    assert.ok(pads[0]<pads[1]&&pads[1]<pads[2]);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('semantic filled and outline cards preserve text contrast across all themes',async()=>{
  const {p,errors}=await open();
  try{
    for(const theme of ['light','dark','ender']){
      await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);
      for(const name of ['outline','filled']){
        const cards=example(p,name).locator('.es-card');
        assert.equal(await cards.count(),name==='outline'?4:5);
        const ratios=await cards.evaluateAll((elements,type)=>{
          const l=value=>{let parts=value.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*parts[0]+.7152*parts[1]+.0722*parts[2];};
          return elements.map(e=>{
            const style=getComputedStyle(e),bg=l(style.backgroundColor),
              text=l(type==='outline'?getComputedStyle(e.querySelector('.es-card__title')).color:style.color);
            return (Math.max(bg,text)+.05)/(Math.min(bg,text)+.05);
          });
        },name);
        assert.ok(ratios.every(x=>x>=4.5),theme+' '+name+' '+ratios);
        if(name==='outline'){
          const borders=await cards.evaluateAll(elements=>elements.map(e=>getComputedStyle(e).borderTopColor));
          assert.equal(new Set(borders).size,4);
        }
      }
    }
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('horizontal cards respond to available component width and groups align footer positions',async()=>{
  const {p,errors}=await open();
  try{
    for(const name of ['horizontal','horizontal-end']){
      const root=example(p,name).locator('.es-card');
      const geometry=()=>root.evaluate((e,kind)=>{
        const media=e.querySelector('.es-card__media').getBoundingClientRect(),content=e.querySelector('.es-card__content').getBoundingClientRect();
        const first=kind==='horizontal'?media:content,last=kind==='horizontal'?content:media;
        return {sideBySide:last.left>=first.right-1&&Math.abs(first.top-last.top)<2,
          stacked:last.top>=first.bottom-1&&Math.abs(last.left-first.left)<2};
      },name);
      assert.ok((await geometry()).sideBySide,name);
      await root.evaluate(e=>e.style.maxInlineSize='300px');
      assert.ok((await geometry()).stacked,name);
      await root.evaluate(e=>e.style.removeProperty('max-inline-size'));
      assert.ok((await geometry()).sideBySide,name);
    }
    const group=example(p,'group').locator('.es-card-group');
    const columns=await group.evaluate(e=>new Set(Array.from(e.children,x=>Math.round(x.getBoundingClientRect().left))).size);
    assert.equal(columns,3);
    const footers=await group.locator('.es-card__footer').evaluateAll(elements=>elements.map(e=>e.getBoundingClientRect().top));
    assert.ok(Math.max(...footers)-Math.min(...footers)<1);
    await p.setViewportSize({width:320,height:900});
    assert.equal(await group.evaluate(e=>new Set(Array.from(e.children,x=>Math.round(x.getBoundingClientRect().left))).size),1);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('integrated navigation, overlays, translucent cards and joined groups remain responsive',async()=>{
 const {p}=await open({viewport:{width:1000,height:850}});
 try{
  assert.equal(await example(p,'content').locator('.es-card__subtitle').count(),1);
  assert.equal(await example(p,'list').locator('.es-list--flush li').count(),3);
  assert.equal(await example(p,'navigation').locator('nav a').count(),3);
  const overlay=example(p,'overlay').locator('.es-card--overlay');
  const bounds=await overlay.evaluate(e=>{const img=e.querySelector('.es-card__media').getBoundingClientRect(),body=e.querySelector('.es-card__overlay').getBoundingClientRect(),parent=e.getBoundingClientRect();return {image:img.height,inside:body.top>=parent.top&&body.bottom<=parent.bottom+1};});
  assert.ok(bounds.image>=255&&bounds.inside,JSON.stringify(bounds));
  assert.match(await example(p,'translucent').locator('.es-card').first().evaluate(e=>getComputedStyle(e).backdropFilter),/blur/);
  const joined=example(p,'joined').locator('.es-card-group--joined');
  assert.equal(await joined.evaluate(e=>getComputedStyle(e).gap),'1px');
  const custom=example(p,'custom').locator('.es-card');
  assert.equal(await custom.evaluate(e=>getComputedStyle(e).borderRadius),'16px');
  assert.equal(await custom.evaluate(e=>getComputedStyle(e).borderTopWidth),'2px');
  await p.setViewportSize({width:320,height:900});
  assert.equal(await joined.evaluate(e=>new Set([...e.children].map(c=>Math.round(c.getBoundingClientRect().left))).size),1);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }finally{await p.close();}
});
