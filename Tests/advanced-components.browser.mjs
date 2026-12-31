import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

let f;
const data=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const sample=['notifications.html','accordions.html','forms-advanced.html'].flatMap(page=>data[page].cards).filter(c=>c.id.startsWith('toast')||['accordion','stepper','autocomplete','multi-select','dropzone','daterange'].includes(c.id)).map(c=>'<section id="sample-'+c.id+'">'+c.html+'</section>').join('');
const html='<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script></head><body class="es-surface"><main class="es-p-3">'+sample+'</main></body></html>';
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function open(options={}){
 const p=await f.browser.newPage(options);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/Demo/advanced-test.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
 await p.goto(f.url.replace('index.html','advanced-test.html'));
 return {p,errors};
}
test('toast shows, announces, and restores focus on dismissal',async()=>{
 const {p,errors}=await open();
 try{
  const openButton=p.locator('[data-es-toast-show=example-toast]'),toast=p.locator('#example-toast'),close=toast.locator('[data-es-toast-close]');
  assert.equal(await toast.isVisible(),false);await openButton.click();assert.equal(await toast.isVisible(),true);
  const geometry=await toast.evaluate(e=>{const box=e.getBoundingClientRect(),close=e.querySelector('.es-toast__close'),c=close.getBoundingClientRect(),icon=e.querySelector('.es-toast__icon'),i=icon.getBoundingClientRect(),content=e.querySelector('.es-toast__body'),body=content.getBoundingClientRect(),style=getComputedStyle(content),contentLeft=body.left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth),contentRight=body.right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth);return {size:c.width,top:c.top-box.top,right:box.right-c.right,transparent:getComputedStyle(close).backgroundColor==='rgba(0, 0, 0, 0)',iconWidth:i.width,iconLeft:i.left-box.left,noOverlap:i.right<=contentLeft&&contentRight<=c.left};});
  assert.ok(geometry.size>=24&&geometry.size<=30&&geometry.top<=6&&geometry.right<=6&&geometry.transparent);assert.ok(geometry.iconWidth>=32&&geometry.iconLeft<=5&&geometry.noOverlap,JSON.stringify(geometry));
  await p.waitForFunction(()=>document.querySelector('#toast-announcement').textContent.includes('enregistrés'));
  await close.focus();await p.keyboard.press('Enter');assert.equal(await toast.isVisible(),false);assert.equal(await openButton.evaluate(e=>document.activeElement===e),true);
  assert.deepEqual(errors,[]);
 }finally{await p.close();}
});
test('accordion opens one panel at a time and supports header keyboard navigation',async()=>{
 const {p}=await open();
 try{const group=p.locator('[data-es-accordion=single]'),headers=group.locator('summary');await headers.nth(1).click();await p.waitForFunction(()=>document.querySelectorAll('[data-es-accordion=single] details[open]').length===1);assert.equal(await group.locator('details[open] summary').textContent(),'Configuration');await headers.nth(1).focus();await p.keyboard.press('End');assert.equal(await headers.nth(2).evaluate(e=>e===document.activeElement),true);await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('[data-es-accordion=single] details:last-child').open);assert.equal(await group.locator('details[open]').count(),1);}finally{await p.close();}
});
test('stepper validates before progression, navigates forward and back, and retains field values',async()=>{
 const {p,errors}=await open();
 try{const root=p.locator('[data-es-stepper]'),next=root.locator('[data-es-step-next]'),prev=root.locator('[data-es-step-prev]');await next.click();assert.equal(await root.locator('[aria-current=step]').textContent(),'Compte');await root.locator('#step-name').fill('Kizuna');await next.click();assert.equal(await root.locator('[aria-current=step]').textContent(),'Préférences');await next.click();assert.equal(await root.locator('[aria-current=step]').textContent(),'Résumé');assert.equal(await root.locator('[data-es-step-complete]').isVisible(),true);await prev.click();await prev.click();assert.equal(await root.locator('#step-name').inputValue(),'Kizuna');assert.deepEqual(errors,[]);}finally{await p.close();}
});
test('datalist and multi-select keep native values while filtering',async()=>{
 const {p}=await open();
 try{assert.equal(await p.locator('#auto-city').getAttribute('list'),'auto-cities');assert.equal(await p.locator('#auto-cities option').count(),4);await p.locator('#skill-options').selectOption(['css']);await p.locator('#filter-skills').fill('java');assert.ok(await p.locator('#skill-options option[value=html]').evaluate(e=>e.hidden));assert.equal(await p.locator('#skill-options option[value=js]').evaluate(e=>e.hidden),false);assert.equal(await p.locator('#skill-options option[value=css]').evaluate(e=>e.hidden),false);assert.equal(await p.locator('#skill-options option[value=css]').evaluate(e=>e.selected),true);await p.locator('#filter-skills').fill('');assert.equal(await p.locator('#skill-options option[hidden]').count(),0);}finally{await p.close();}
});
test('drop zone accepts image files, rejects incorrect types and keeps native picker',async()=>{
 const {p}=await open();
 try{await p.locator('[data-es-dropzone]').evaluate(root=>{const dt=new DataTransfer();dt.items.add(new File(['sample'],'photo.png',{type:'image/png'}));root.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));});assert.equal(await p.locator('#drop-file').evaluate(e=>e.files[0]?.name),'photo.png');assert.equal(await p.locator('[data-es-dropzone-files]').textContent(),'photo.png');await p.locator('[data-es-dropzone]').evaluate(root=>{root.addEventListener('es:filerejected',()=>root.dataset.rejected='true');const dt=new DataTransfer();dt.items.add(new File(['sample'],'wrong.txt',{type:'text/plain'}));root.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));});assert.equal(await p.locator('[data-es-dropzone]').getAttribute('data-rejected'),'true');assert.equal(await p.locator('#drop-file').evaluate(e=>e.files[0]?.name),'photo.png');}finally{await p.close();}
});
test('date range preserves native inputs and rejects inverted dates',async()=>{
 const {p,errors}=await open({viewport:{width:320,height:900}});
 try{await p.locator('#date-from').fill('2027-01-03');assert.equal(await p.locator('#date-to').getAttribute('min'),'2027-01-03');await p.locator('#date-to').fill('2027-01-02');assert.equal(await p.locator('#date-to').evaluate(e=>e.validity.rangeUnderflow),true);await p.locator('#date-to').fill('2027-01-05');assert.equal(await p.locator('#date-from').getAttribute('max'),'2027-01-05');assert.equal(await p.locator('#date-to').evaluate(e=>e.checkValidity()),true);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);}finally{await p.close();}
});
test('without JS, native disclosure, selection, files, dates and step form remain usable',async()=>{
 const {p}=await open({javaScriptEnabled:false,viewport:{width:360,height:900}});
 try{assert.equal(await p.locator('[data-es-step]:visible').count(),3);await p.locator('[data-es-accordion=single] summary').nth(1).click();assert.equal(await p.locator('[data-es-accordion=single] details').nth(1).getAttribute('open'),'');assert.equal(await p.locator('#filter-skills').isVisible(),false);await p.locator('#skill-options').selectOption(['css','js']);assert.deepEqual(await p.locator('#skill-options').evaluate(e=>Array.from(e.selectedOptions,x=>x.value)),['css','js']);assert.ok(await p.locator('#drop-file').isVisible());assert.ok(await p.locator('#date-from').isVisible());}finally{await p.close();}
});

test('multiple accordions are independent and optional timed toast pauses on focus',async()=>{
 const {p}=await open();try{
  const multi=p.locator('[data-es-accordion=multiple]');assert.equal(await multi.locator('details[open]').count(),2);await multi.locator('summary').first().click();assert.equal(await multi.locator('details[open]').count(),1);await multi.locator('summary').first().click();assert.equal(await multi.locator('details[open]').count(),2);
  await p.clock.install();const trigger=p.locator('[data-es-toast-show=timed-toast]'),toast=p.locator('#timed-toast');await trigger.click();await toast.locator('[data-es-toast-close]').focus();await p.clock.fastForward(10000);assert.ok(await toast.isVisible());await trigger.focus();await p.mouse.move(0,0);await p.clock.fastForward(9000);assert.equal(await toast.isVisible(),false);
 }finally{await p.close();}
});

test('semantic toast variants have distinct icons and retain a narrow layout without an icon',async()=>{
 const {p}=await open({viewport:{width:320,height:900}});try{
  for(const name of ['info','warning','danger','simple']){
   const id='toast-'+name+'-demo';await p.locator('[data-es-toast-show='+id+']').click();const toast=p.locator('#'+id);assert.ok(await toast.isVisible());
   assert.equal(await toast.locator('.es-toast__icon').count(),name==='simple'?0:1);
   await toast.locator('.es-toast__close').click();assert.ok(!(await toast.isVisible()));
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});

test('filled toast colors contrast in light, dark and Ender themes',async()=>{
 const {p}=await open({viewport:{width:320,height:900}});try{
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);
   for(const state of ['success','info','warning','danger']){
    const id='toast-filled-'+state+'-demo';await p.locator('[data-es-toast-show='+id+']').click();const toast=p.locator('#'+id);assert.ok(await toast.isVisible());
    const contrast=await toast.evaluate(e=>{const style=getComputedStyle(e);const l=value=>{let parts=value.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*parts[0]+.7152*parts[1]+.0722*parts[2];};const a=l(style.color),b=l(style.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});assert.ok(contrast>=4.5,theme+' '+state+' '+contrast);
    assert.ok(await toast.evaluate(e=>{const icon=getComputedStyle(e.querySelector('.es-toast__icon')),filled=getComputedStyle(e),panel=getComputedStyle(document.querySelector('#example-toast'));const r=e.getBoundingClientRect(),band=e.querySelector('.es-toast__icon').getBoundingClientRect();return icon.backgroundColor===panel.backgroundColor&&filled.backgroundColor!==panel.backgroundColor&&icon.color===filled.backgroundColor&&icon.borderTopColor===panel.borderTopColor&&icon.borderBottomColor===panel.borderBottomColor&&Math.abs(band.top-r.top)<1&&Math.abs(band.bottom-r.bottom)<1&&Math.abs(band.left-r.left)<1;}));
    await toast.locator('.es-toast__close').click();
   }
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
