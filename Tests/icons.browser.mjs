import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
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
 await p.getByRole('searchbox').fill('info');assert.equal(await p.locator('[data-icon-name]:visible').count(),1);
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
 assert.equal(await p.locator('[data-icon-category]').count(),6);
 await p.locator('#icon-query').fill('fichiers');assert.equal(await p.locator('[data-icon-category]:visible').count(),1);assert.equal(await p.locator('[data-icon-name]:visible').count(),4);
 }finally{await p.close();}
});
