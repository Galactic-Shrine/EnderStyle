import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIconClipping} from '../Scripts/icon-clipping.mjs';
const categories=JSON.parse(await readFile(new URL('../Src/Icons/categories.json',import.meta.url),'utf8'));
import {fixture,openDemoTheme,closeDemoTheme} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('icons are visible, inherit themed color, and breadcrumbs wrap on mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:800}});
 try{await p.goto(f.url.replace('index.html','icons.html'));const icons=p.locator('.demo-grid svg');assert.ok(await icons.count()>=30);
 const colors=await icons.first().evaluate(e=>({stroke:getComputedStyle(e).stroke,color:getComputedStyle(e).color,width:e.getBoundingClientRect().width,area:e.getBBox().width}));
 assert.equal(colors.stroke,colors.color);assert.ok(colors.width>20&&colors.area>0);
 assert.equal(await p.getByRole('navigation',{name:'Fil d’Ariane'}).locator('[aria-current=page]').textContent(),'Icônes SVG');
 await openDemoTheme(p);await p.getByRole('button',{name:'Clair'}).click();await closeDemoTheme(p);const after=await icons.first().evaluate(e=>getComputedStyle(e).stroke);assert.notEqual(after,colors.stroke);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const loaded=await p.evaluate(async()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');const u=document.createElementNS(svg.namespaceURI,'use');u.setAttribute('href','../Dist/Images/Icons/EnderStyle.svg#es-menu');svg.append(u);svg.setAttribute('width','24');svg.setAttribute('height','24');document.body.append(svg);for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,20));if(u.getBBox().width>0)return true;}return false;});assert.equal(loaded,true);
 }finally{await p.close();}
});
test('info solid has genuine transparent i, not an overpainted background',async()=>{
 const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','icons.html'));
 const result=await p.evaluate(async()=>{
  const svg=await(await fetch('../Dist/Images/Icons/info-solid.svg')).text();
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
  const c=document.createElement('canvas');c.width=c.height=240;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,240,240);
  const px=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
  return {circle:px(90,120),i:px(120,130),dot:px(120,75),outside:px(1,1)};
 });assert.deepEqual(result,{circle:255,i:0,dot:0,outside:0});
 await p.getByRole('searchbox').fill('info');const expected=categories.flatMap(c=>c.icons.filter(name=>name.includes('info')||c.label.toLowerCase().includes('info'))).sort();assert.deepEqual((await p.locator('[data-icon-name]:visible').evaluateAll(elements=>elements.map(e=>e.dataset.iconName))).sort(),expected);assert.ok(await p.locator('[data-icon-name=info]').isVisible());
 assert.equal(await p.locator('[data-icon-name=info] svg').count(),2);
 }finally{await p.close();}
});
test('magnifying glass solid has continuous circular ring, transparent center and diagonal handle',async()=>{
 const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','icons.html'));
 const measured=await p.evaluate(async()=>{
  const svg=await(await fetch('../Dist/Images/Icons/search-solid.svg')).text();const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
  const c=document.createElement('canvas');c.width=c.height=240;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,240,240);
  const px=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
  return {top:px(100,30),left:px(30,100),right:px(170,100),bottom:px(100,170),center:px(100,100),handle:px(190,190),outside:px(1,1)};
 });assert.deepEqual(measured,{top:255,left:255,right:255,bottom:255,center:0,handle:255,outside:0});
 assert.equal(await p.locator('[data-icon-category]').count(),categories.length);
 await p.locator('#icon-query').fill('fichiers');assert.equal(await p.locator('[data-icon-category]:visible').count(),1);assert.equal(await p.locator('[data-icon-name]:visible').count(),categories.find(x=>x.id==='files').icons.length);
 }finally{await p.close();}
});

test('all icon pairs render distinct, nonempty alpha silhouettes at 16 and 24 pixels',async()=>{
 const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','icons.html'));const names=categories.flatMap(c=>c.icons);
  const results=await p.evaluate(async(names)=>{
   const canvas=document.createElement('canvas'),result=[],seen=new Map();
   for(const name of names){const pair=[];
    for(const suffix of ['','-solid']){const img=new Image();img.src='../Dist/Images/Icons/'+name+suffix+'.svg';await img.decode();const metrics=[];
     for(const size of [16,24]){canvas.width=canvas.height=size;const c=canvas.getContext('2d');c.drawImage(img,0,0,size,size);const alpha=Array.from(c.getImageData(0,0,size,size).data).filter((_,i)=>i%4===3);metrics.push({ink:alpha.filter(a=>a>30).length,clear:alpha.filter(a=>a===0).length,shape:alpha.join(',')});}pair.push(metrics);
    }const duplicate=pair.map((m,i)=>{const signature=m[1].shape;const prior=seen.get(signature);seen.set(signature,name+(i?'-solid':''));return prior||null;});result.push({name,valid:pair.every(m=>m.every(x=>x.ink>=3&&x.clear>=3)),distinct:pair[0][1].shape!==pair[1][1].shape,duplicate});
   }return result;
  },names);assert.equal(results.length,names.length);assert.deepEqual(results.filter(x=>!x.valid||!x.distinct||x.duplicate.some(Boolean)),[]);
  assert.equal(await p.locator('[data-icon-name]').count(),names.length);assert.equal(await p.locator('[data-icon-name] svg').count(),names.length*2);
 }finally{await p.close();}
});

test('key variants have matching head and shaft, with a transparent hole in the filled one',async()=>{
 const p=await f.browser.newPage();try{await p.goto(f.url.replace('index.html','icons.html'));const result=await p.evaluate(async()=>{
  const img=new Image();img.src='../Dist/Images/Icons/key-solid.svg';await img.decode();const c=document.createElement('canvas');c.width=c.height=240;const ctx=c.getContext('2d');ctx.drawImage(img,0,0,240,240);const a=(x,y)=>ctx.getImageData(x,y,1,1).data[3];return {head:a(35,120),hole:a(75,120),shaft:a(205,120),tooth:a(175,160),outside:a(210,160)};
 });assert.deepEqual(result,{head:255,hole:0,shaft:255,tooth:255,outside:0});}finally{await p.close();}
});

// User-reported regression: hand must have four fingers and exactly one thumb.
test('hand has four separated fingers and one left thumb, identical authored silhouette in both styles',async()=>{const p=await f.browser.newPage();try{await p.goto(f.url.replace('index.html','icons.html'));const result=await p.evaluate(async()=>{const paths=await Promise.all(['hand','hand-solid'].map(async name=>new DOMParser().parseFromString(await(await fetch('../Dist/Images/Icons/'+name+'.svg')).text(),'image/svg+xml').querySelector('path').getAttribute('d')));const img=new Image();img.src='../Dist/Images/Icons/hand-solid.svg';await img.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=240;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,240,240);const a=(x,y)=>ctx.getImageData(x,y,1,1).data[3];let runs=0,previous=false;for(let x=60;x<=200;x++){const ink=a(x,90)>128;if(ink&&!previous)runs++;previous=ink;}return{same:paths[0]===paths[1],runs,leftThumb:a(40,130)>128,rightSide:a(210,130)};});assert.deepEqual(result,{same:true,runs:4,leftThumb:true,rightSide:0});}finally{await p.close();}});

test('all authored SVG ink stays inside its nominal 24-unit canvas',async()=>{
 const p=await f.browser.newPage();
 try{
  const outline=JSON.parse(await readFile(new URL('../Src/Icons/catalogue.json',import.meta.url),'utf8')),solid=JSON.parse(await readFile(new URL('../Src/Icons/solid.json',import.meta.url),'utf8'));
  const assets=Object.entries(outline).flatMap(([name,paths])=>[{name,paths,style:'outline'},{name:name+'-solid',paths:solid[name],style:'solid'}]);
  const {results,boundsAll}=await measureIconClipping(p,assets);
  assert.equal(Object.keys(boundsAll).length,assets.length);
  assert.deepEqual(results,[],'visible ink outside viewBox');
 }finally{await p.close();}
});


test('horizontal sliders are a distinct readable pair, searchable by localized keywords and present in the sprite',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900}});try{
  await p.goto(f.url.replace('index.html','icons.html'));const q=p.locator('#icon-query');await q.fill('curseurs horizontaux');assert.deepEqual(await p.locator('[data-icon-name]:visible').evaluateAll(nodes=>nodes.map(e=>e.dataset.iconName)),['sliders-horizontal']);const card=p.locator('[data-icon-name="sliders-horizontal"]');assert.equal(await card.locator('svg').count(),2);assert.match(await p.locator('#icon-count').textContent(),/2 SVG affichés/);
  await q.fill('');const expected=categories.flatMap(c=>c.icons).length;assert.equal(await p.locator('[data-icon-name]:visible').count(),expected);assert.match(await p.locator('#icon-count').textContent(),new RegExp((expected*2)+' SVG'));assert.ok(!(await p.locator('#icon-count').textContent()).includes('/ 2 100'));
  const results=await p.evaluate(async()=>{const canvas=document.createElement('canvas'),out=[];for(const size of [16,24,48]){const samples=[];for(const name of ['sliders-horizontal','sliders-horizontal-solid']){const img=new Image();img.src='../Dist/Images/Icons/'+name+'.svg';await img.decode();canvas.width=canvas.height=size;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,size,size);samples.push(Array.from(ctx.getImageData(0,0,size,size).data).filter((_,i)=>i%4===3));}const a=samples[0],b=samples[1];out.push({size,outline:a.filter(x=>x>110).length,solid:b.filter(x=>x>110).length,clearA:a.filter(x=>x===0).length,clearB:b.filter(x=>x===0).length,different:a.some((x,i)=>(x>110)!==(b[i]>110))});}const sprite=await(await fetch('../Dist/Images/Icons/EnderStyle.svg')).text();return {out,outline:sprite.includes('id="es-sliders-horizontal"'),solid:sprite.includes('id="es-sliders-horizontal-solid"')};});
  assert.ok(results.outline&&results.solid);assert.ok(results.out.every(x=>x.outline>8&&x.solid>8&&x.clearA>8&&x.clearB>8&&x.different),JSON.stringify(results));assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('static icon catalogue defaults to 24px with the interactive size selector hidden',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
 try{
  await p.goto(f.url.replace('index.html','icons.html'));
  assert.equal(await p.locator('#icon-size-field').isVisible(),false);
  assert.equal(await p.locator('[data-icon-name=info] svg').first().evaluate(e=>e.getBoundingClientRect().width),24);
 }finally{await p.close();}
});
