import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('icons are visible, inherit themed color, and breadcrumbs wrap on mobile',async()=>{
 const p=await f.browser.newPage({viewport:{width:320,height:800}});
 try{await p.goto(f.url.replace('index.html','icons.html'));const icons=p.locator('.demo-grid svg');assert.ok(await icons.count()>=30);
 const colors=await icons.first().evaluate(e=>({stroke:getComputedStyle(e).stroke,color:getComputedStyle(e).color,width:e.getBoundingClientRect().width,area:e.getBBox().width}));
 assert.equal(colors.stroke,colors.color);assert.ok(colors.width>20&&colors.area>0);
 assert.equal(await p.getByRole('navigation',{name:'Fil d’Ariane'}).locator('[aria-current=page]').textContent(),'Icônes SVG');
 await p.getByRole('button',{name:'Clair'}).click();const after=await icons.first().evaluate(e=>getComputedStyle(e).stroke);assert.notEqual(after,colors.stroke);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const loaded=await p.evaluate(async()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');const u=document.createElementNS(svg.namespaceURI,'use');u.setAttribute('href','../Dist/Images/Icons/EnderStyle.svg#es-menu');svg.append(u);svg.setAttribute('width','24');svg.setAttribute('height','24');document.body.append(svg);for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,20));if(u.getBBox().width>0)return true;}return false;});assert.equal(loaded,true);
 }finally{await p.close();}
});
