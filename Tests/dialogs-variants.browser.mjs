import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';

const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'));
const cards=layout['dialogs.html'].cards;
const legacy=cards.filter(card=>card.html.includes('es-dialog--preview'));
const markup=()=>'<html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style></head><body class="es-surface">'+cards.map(c=>'<section id="'+c.id+'">'+c.html+'</section>').join('')+'</body></html>';
const ratio=(a,b)=>{const lum=s=>{const c=s.match(/[\d.]+/g).slice(0,3).map(v=>{const x=Number(v)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
test('dialog previews are visible and inert, while modal openers remain hidden without JavaScript',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});await p.setContent(markup());
  assert.equal(cards.length,15);assert.equal(legacy.length,11);
  for(const card of cards){
   const section=p.locator('#'+card.id),preview=section.locator('.es-dialog--preview');
   if(legacy.includes(card)){assert.ok(await preview.isVisible(),card.id);assert.equal(await preview.locator('xpath=..').getAttribute('inert'),'');}
   else assert.equal(await preview.count(),0,card.id);
   for(const modal of await section.locator('dialog').all())assert.equal(await modal.isVisible(),false,card.id);
   for(const opener of await section.locator('[data-es-dialog-open]').all())assert.equal(await opener.isVisible(),false,card.id);
  }
  assert.equal(await p.getByRole('dialog').count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.close();
 }finally{await f.close();}
});
test('all eleven native dialogs open, close with Escape and restore focus; four semantic colors meet text contrast',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:320,height:760},reducedMotion:'reduce'});await p.setContent(markup());await p.addScriptTag({content:js});
  for(const card of legacy){
   const section=p.locator('#'+card.id),opener=section.locator('[data-es-dialog-open]'),modal=section.locator('dialog');
   await opener.click();assert.ok(await modal.evaluate(e=>e.matches(':modal')));
   assert.ok(await modal.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;}),card.id);
   assert.ok(await modal.evaluate(e=>e.contains(document.activeElement)));
   await p.keyboard.press('Escape');assert.equal(await modal.isVisible(),false);
   await opener.evaluate(e=>{if(document.activeElement!==e)throw new Error('Focus not restored')});
  }
  for(const theme of ['light','dark','ender']){
   await p.locator('html').evaluate((e,t)=>e.setAttribute('data-es-theme',t),theme);
   for(const color of ['info','success','warning','danger']){
    const header=p.locator('#dialog-'+color+' .es-dialog--preview .es-dialog__header');
    const colors=await header.evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]);
    assert.ok(ratio(...colors)>=4.5,theme+' '+color+' '+colors);
   }
  }
  await p.emulateMedia({forcedColors:'active'});assert.ok(await p.locator('#dialog-danger .es-dialog--preview').evaluate(e=>getComputedStyle(e).forcedColorAdjust==='auto'));
  await p.close();
 }finally{await f.close();}
});
test('native form validation, intentional cancel and logical anchoring in LTR and RTL',async()=>{
 const f=await fixture();try{
  const p=await f.browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});await p.setContent(markup());await p.addScriptTag({content:js});
  const form=p.locator('#dialog-wide dialog'),openForm=p.locator('#dialog-wide [data-es-dialog-open]');
  await openForm.click();assert.ok(await form.evaluate(e=>e.open));
  await form.locator('button[value=ok]').click();assert.ok(await form.evaluate(e=>e.open));assert.ok(await form.locator('input').evaluate(e=>!e.validity.valid));
  await form.locator('button[value=cancel]').click();assert.equal(await form.evaluate(e=>e.returnValue),'cancel');assert.equal(await form.isVisible(),false);
  await openForm.click();await form.locator('input').fill('Atlas');await form.locator('button[value=ok]').click();assert.equal(await form.evaluate(e=>e.returnValue),'ok');
  for(const dir of ['ltr','rtl']){
   await p.locator('html').evaluate((e,d)=>e.dir=d,dir);
   for(const side of ['top','bottom','start','end']){
    const opener=p.locator('#dialog-'+side+' [data-es-dialog-open]'),dialog=p.locator('#dialog-'+side+' dialog');
    await opener.click();const r=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:innerWidth-r.right,bottom:innerHeight-r.bottom}});
    const near=side==='top'?'top':side==='bottom'?'bottom':(side==='start')===(dir==='ltr')?'left':'right';
    assert.ok(Math.abs(r[near]-16)<3,dir+' '+side+' '+JSON.stringify(r));
    await p.keyboard.press('Escape');
   }
  }
  const compact=p.locator('#dialog-compact dialog'),wide=p.locator('#dialog-wide dialog');
  await p.locator('#dialog-compact [data-es-dialog-open]').click();assert.ok(Math.abs((await compact.boundingBox()).width-384)<2);await p.keyboard.press('Escape');
  await openForm.click();assert.ok(Math.abs((await wide.boundingBox()).width-832)<2);await p.keyboard.press('Escape');await p.close();
 }finally{await f.close();}
});
