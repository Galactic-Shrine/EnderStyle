import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f,source,css,layout;
before(async()=>{f=await fixture();source=await readFile(new URL('../Src/Js/Interval.js',import.meta.url),'utf8');css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'))['interval.html'].cards;});
after(async()=>{if(f)await f.close();});
async function tab(index=0,options={},script=true,body){const p=await f.browser.newPage(options);await p.setContent(`<!doctype html><html lang="fr" data-es-theme="ender"><style>${css}</style><body>${body??layout[index].html}${script?'<script>'+source+'</script>':''}</body></html>`);return p;}
const root=p=>p.locator('[data-es-interval]'),lo=p=>p.locator('[data-es-interval-lower]'),hi=p=>p.locator('[data-es-interval-upper]'),rail=p=>p.locator('[data-es-interval-rail]'),line=p=>p.locator('[data-es-interval-line]');
async function set(input,value){await input.evaluate((e,value)=>{e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},value);}
async function point(p,ratio,direction='ltr'){const r=await line(p).boundingBox();return {x:r.x+r.width*(direction==='rtl'?1-ratio:ratio),y:r.y+r.height/2};}
test('native ranges and both named values stay usable without scripting',async()=>{
 const p=await tab(3,{javaScriptEnabled:false,viewport:{width:320,height:900}},false);try{
  assert.ok(await lo(p).isVisible());assert.ok(await hi(p).isVisible());assert.ok(await rail(p).isHidden());assert.ok(await p.locator('[data-es-interval-lower-value]').isHidden());
  const a=await lo(p).boundingBox(),b=await hi(p).boundingBox();assert.ok(a.y+a.height<=b.y);await lo(p).focus();await p.keyboard.press('ArrowRight');assert.equal(await lo(p).inputValue(),'26');assert.deepEqual(await p.locator('form').evaluate(f=>Array.from(new FormData(f))),[['lower','26'],['upper','75']]);
 }finally{await p.close();}
});
test('shared track and native keyboard keep ordered bounds and preserve original domains',async()=>{
 const p=await tab();try{
  assert.ok(await root(p).evaluate(e=>e.hasAttribute('data-es-interval-shared')));assert.ok(await rail(p).isVisible());assert.equal(await root(p).evaluate(e=>e.style.getPropertyValue('--es-interval-start')),'20%');assert.equal(await root(p).evaluate(e=>e.style.getPropertyValue('--es-interval-end')),'80%');assert.equal(await lo(p).getAttribute('aria-valuetext'),'20 €');
  await lo(p).focus();await p.keyboard.press('End');assert.equal(await lo(p).inputValue(),'80');assert.equal(await hi(p).inputValue(),'80');await p.keyboard.press('ArrowLeft');assert.equal(await lo(p).inputValue(),'75');
  await hi(p).focus();await p.keyboard.press('Home');assert.equal(await hi(p).inputValue(),'75');assert.equal(await lo(p).inputValue(),'75');await p.keyboard.press('ArrowRight');assert.equal(await hi(p).inputValue(),'80');for(const input of [lo(p),hi(p)]){assert.equal(await input.getAttribute('min'),'0');assert.equal(await input.getAttribute('max'),'100');assert.equal(await input.getAttribute('step'),'5');}assert.equal(await p.locator('[data-es-interval-upper-value]').textContent(),'80 €');
 }finally{await p.close();}
});
test('decimal values clamp on the shared native step lattice and update accessible text',async()=>{
 const p=await tab(1);try{
  assert.equal(await lo(p).inputValue(),'-2.5');assert.equal(await p.locator('[data-es-interval-lower-value]').textContent(),'-2,5 °C');await lo(p).focus();await p.keyboard.press('ArrowRight');assert.equal(await lo(p).inputValue(),'-2');await set(hi(p),-9);assert.equal(await hi(p).inputValue(),'-2');await set(lo(p),8.5);assert.equal(await lo(p).inputValue(),'-2');assert.equal(await hi(p).inputValue(),'-2');
  await set(hi(p),6.5);assert.equal(await hi(p).getAttribute('aria-valuetext'),'6,5 °C');assert.equal(await root(p).evaluate(e=>e.style.getPropertyValue('--es-interval-end')),'82.5%');
 }finally{await p.close();}
});
test('rail click and drag move the nearest native thumb with input and change events',async()=>{
 const p=await tab(0,{viewport:{width:700,height:400}});try{
  await p.evaluate(()=>{window.events=[];const root=document.querySelector('[data-es-interval]');for(const ev of ['input','change'])root.addEventListener(ev,e=>events.push([ev,e.target.name,e.target.value]));});
  const a=await point(p,.35);await p.mouse.click(a.x,a.y);assert.equal(await lo(p).inputValue(),'35');assert.equal(await hi(p).inputValue(),'80');assert.deepEqual(await p.evaluate(()=>events.splice(0)),[['input','lower','35'],['change','lower','35']]);
  const b=await point(p,.95),c=await point(p,.65);await p.mouse.move(b.x,b.y);await p.mouse.down();await p.mouse.move(c.x,c.y,{steps:5});await p.mouse.up();assert.equal(await hi(p).inputValue(),'65');assert.equal(await lo(p).inputValue(),'35');const events=await p.evaluate(()=>events.splice(0));assert.equal(events.filter(x=>x[0]==='change').length,1);assert.deepEqual(events.at(-1),['change','upper','65']);
  // Drag the actual native thumb rather than the rail.
  const d=await point(p,.35),e=await point(p,.45);await p.mouse.move(d.x,d.y);await p.mouse.down();await p.mouse.move(e.x,e.y,{steps:5});await p.mouse.up();assert.equal(await lo(p).inputValue(),'45');
 }finally{await p.close();}
});
test('RTL rail and coincident thumbs remain selectable by pointer on either side',async()=>{
 const p=await tab(2,{viewport:{width:320,height:500}});try{
  assert.equal(await root(p).evaluate(e=>getComputedStyle(e).direction),'rtl');const a=await point(p,.1,'rtl');await p.mouse.click(a.x,a.y);assert.equal(await lo(p).inputValue(),'2');assert.equal(await hi(p).inputValue(),'18');
  await set(lo(p),12);await set(hi(p),12);const b=await point(p,.25,'rtl');await p.mouse.click(b.x,b.y);assert.equal(await lo(p).inputValue(),'6');assert.equal(await hi(p).inputValue(),'12');await set(lo(p),12);const c=await point(p,.8,'rtl');await p.mouse.click(c.x,c.y);assert.equal(await hi(p).inputValue(),'19');assert.equal(await lo(p).inputValue(),'12');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('touchscreen tap updates the native value and disabled handles cannot be moved',async()=>{
 const p=await tab(0,{viewport:{width:320,height:500},hasTouch:true,isMobile:true});try{
  const a=await point(p,.4);await p.touchscreen.tap(a.x,a.y);assert.equal(await lo(p).inputValue(),'40');await lo(p).evaluate(e=>e.disabled=true);const b=await point(p,.1);await p.touchscreen.tap(b.x,b.y);assert.equal(await lo(p).inputValue(),'40');assert.equal(await hi(p).inputValue(),'40');
  await hi(p).evaluate(e=>e.disabled=true);const c=await point(p,.9);await p.touchscreen.tap(c.x,c.y);assert.equal(await lo(p).inputValue(),'40');assert.equal(await hi(p).inputValue(),'40');
 }finally{await p.close();}
});
test('separate native rails, reset and reset veto retain real form data',async()=>{
 const p=await tab(3);try{
  assert.ok(await rail(p).isHidden());await set(lo(p),45);await set(hi(p),35);assert.equal(await hi(p).inputValue(),'45');assert.deepEqual(await p.locator('form').evaluate(f=>Array.from(new FormData(f))),[['lower','45'],['upper','45']]);
  await p.locator('form').evaluate(f=>f.addEventListener('reset',e=>e.preventDefault(),{once:true}));await p.getByRole('button',{name:'Réinitialiser'}).click();assert.equal(await lo(p).inputValue(),'45');await p.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('[data-es-interval-lower-value]').value==='25 %');assert.equal(await lo(p).inputValue(),'25');assert.equal(await hi(p).inputValue(),'75');
 }finally{await p.close();}
});
test('forced colors and incompatible or independently associated domains fall back safely',async()=>{
 const p=await tab();try{
  await p.emulateMedia({forcedColors:'active'});await rail(p).waitFor({state:'hidden'});const a=await lo(p).boundingBox(),b=await hi(p).boundingBox();assert.ok(a.y+a.height<=b.y);await p.emulateMedia({forcedColors:'none'});await rail(p).waitFor({state:'visible'});
  await hi(p).evaluate(e=>e.max='200');await rail(p).waitFor({state:'hidden'});await set(lo(p),100);await set(hi(p),10);assert.equal(await lo(p).inputValue(),'100');assert.equal(await hi(p).inputValue(),'10');await hi(p).evaluate(e=>e.max='100');await rail(p).waitFor({state:'visible'});assert.equal(await lo(p).inputValue(),'10');assert.equal(await hi(p).inputValue(),'10');
  await p.evaluate(()=>{const form=document.createElement('form');form.id='external';document.body.append(form);document.querySelector('[data-es-interval-upper]').setAttribute('form','external');});await rail(p).waitFor({state:'hidden'});assert.equal(await hi(p).evaluate(e=>e.form.id),'external');
 }finally{await p.close();}
});
test('dispose restores author presentation, ownership and values; obsolete pointer events stop',async()=>{
 const p=await tab();try{
  await p.evaluate(()=>{const r=document.querySelector('[data-es-interval]'),low=r.querySelector('[data-es-interval-lower]');window.dispose=EnderStyle.interval.init(r);if(dispose!==EnderStyle.interval.init(r))throw Error('not idempotent');low.setAttribute('aria-valuetext','author label');dispose.refresh();});assert.equal(await lo(p).getAttribute('aria-valuetext'),'author label');
  await p.evaluate(()=>dispose());assert.ok(await rail(p).isHidden());assert.equal(await lo(p).getAttribute('aria-valuetext'),'author label');assert.ok(await p.locator('[data-es-interval-lower-value]').isHidden());assert.equal(await lo(p).inputValue(),'20');
  await p.evaluate(()=>{const r=document.querySelector('[data-es-interval]'),low=r.querySelector('[data-es-interval-lower]');window.nextDispose=EnderStyle.interval.init(r);dispose();window.changes=0;low.addEventListener('change',()=>changes++);low.addEventListener('input',()=>{nextDispose();window.replacement=EnderStyle.interval.init(r);},{once:true});});const a=await point(p,.35);await p.mouse.click(a.x,a.y);assert.equal(await lo(p).inputValue(),'35');assert.equal(await p.evaluate(()=>changes),0);assert.ok(await rail(p).isVisible());const b=await point(p,.45);await p.mouse.click(b.x,b.y);assert.equal(await lo(p).inputValue(),'45');assert.equal(await p.evaluate(()=>changes),1);
  await p.locator('[data-es-interval-lower-value]').evaluate(e=>e.htmlFor.value='unrelated');await p.locator('[data-es-interval-lower-value]').waitFor({state:'hidden'});await set(lo(p),50);assert.equal(await p.locator('[data-es-interval-lower-value]').textContent(),'45 €');
 }finally{await p.close();}
});

test('native thumb supports real touchscreen dragging with a single change',async()=>{
 const p=await tab(0,{viewport:{width:320,height:500},hasTouch:true,isMobile:true});try{
  const session=await p.context().newCDPSession(p);await p.evaluate(()=>{window.changes=0;document.querySelector('[data-es-interval-lower]').addEventListener('change',()=>changes++);});const a=await point(p,.2),b=await point(p,.45);
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});for(let i=1;i<=5;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/5,y:a.y}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await lo(p).inputValue(),'45');assert.equal(await hi(p).inputValue(),'80');assert.equal(await p.evaluate(()=>changes),1);await session.detach();
 }finally{await p.close();}
});
test('step any and incompatible implicit step bases keep native numerical semantics',async()=>{
 const p=await tab();try{
  await p.evaluate(()=>{for(const e of document.querySelectorAll('input[type=range]')){e.min='0.1';e.max='0.9';e.step='any';}document.querySelector('[data-es-interval-lower]').value='0.25';document.querySelector('[data-es-interval-upper]').value='0.75';});await p.waitForFunction(()=>document.querySelector('[data-es-interval]').hasAttribute('data-es-interval-shared'));await set(lo(p),.52);await set(hi(p),.23);assert.equal(Number(await hi(p).inputValue()),.52);assert.equal(Number(await lo(p).inputValue()),.52);
  await p.evaluate(()=>{const a=document.querySelector('[data-es-interval-lower]'),b=document.querySelector('[data-es-interval-upper]');for(const e of [a,b]){e.removeAttribute('min');e.max='100';e.step='2';}a.defaultValue='1';b.defaultValue='2';});await rail(p).waitFor({state:'hidden'});
  await p.evaluate(()=>{for(const e of document.querySelectorAll('input[type=range]'))e.min='0';});await rail(p).waitFor({state:'visible'});
 }finally{await p.close();}
});

test('labels and their values stay grouped at opposed logical ends and units keep their order in RTL',async()=>{
 for(const [index,width] of [[0,1440],[2,320]]){const p=await tab(index,{viewport:{width,height:400}});try{
  const pairs=await p.locator('.es-interval__label').evaluateAll(nodes=>nodes.map(el=>{const a=el.querySelector('label').getBoundingClientRect(),b=el.querySelector('output').getBoundingClientRect();return {gap:Math.max(a.left-b.right,b.left-a.right,0),direction:getComputedStyle(el.querySelector('output')).direction};}));assert.equal(pairs.length,2);assert.ok(pairs.every(x=>x.gap<=10&&x.direction==='ltr'),JSON.stringify(pairs));
 }finally{await p.close();}}
});
