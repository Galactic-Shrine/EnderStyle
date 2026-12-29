import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
test('native form semantics and controls remain functional',async()=>{
 const page=await f.browser.newPage();
 try{
  await page.goto(f.url.replace('index.html','components.html'));
  const name=page.locator('#display-name');assert.equal(await name.getAttribute('aria-describedby'),'name-help');await name.fill('EnderStyle');assert.equal(await name.inputValue(),'EnderStyle');
  const email=page.getByLabel('Courriel');assert.equal(await email.getAttribute('aria-invalid'),'true');assert.equal(await email.evaluate(el=>el.validity.valid),false);
  await email.fill('test@example.invalid');assert.equal(await email.evaluate(el=>el.validity.valid),true);
  await page.getByLabel('Langue').selectOption({label:'English'});assert.equal(await page.getByLabel('Langue').inputValue(),'English');
  const check=page.getByLabel('Recevoir les nouvelles');await check.uncheck();assert.equal(await check.isChecked(),false);assert.equal(await page.getByLabel('Option indisponible').isDisabled(),true);
  await name.focus();assert.ok(await name.evaluate(el=>getComputedStyle(el).outlineStyle!=='none'));
 }finally{await page.close();}
});
test('form cards fit mobile and desktop, text contrast and field border meet thresholds',async()=>{
 const page=await f.browser.newPage();
 try{
  for(const width of [320,768,1440]){await page.setViewportSize({width,height:900});await page.goto(f.url.replace('index.html','components.html'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);}
  for(const mode of ['Clair','Sombre']){
   await page.getByRole('button',{name:mode}).click();
   const colors=await page.evaluate(()=>{
    function luminance(rgb){const c=rgb.match(/[\d.]+/g).slice(0,3).map(n=>Number(n)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];}
    function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
    const result=[];for(const el of document.querySelector('main').querySelectorAll('.es-badge,.es-alert,.es-button,.es-input,.es-select,.es-textarea')){const st=getComputedStyle(el);result.push({selector:el.className,text:ratio(st.color,st.backgroundColor)});}
    const field=getComputedStyle(document.querySelector('.es-input'));result.push({selector:'field border',border:ratio(field.borderTopColor,field.backgroundColor)});
    const help=getComputedStyle(document.querySelector('.es-help')),panel=getComputedStyle(document.querySelector('.es-card'));result.push({selector:'help',text:ratio(help.color,panel.backgroundColor)});return result;
   });
   for(const row of colors){if(row.text)assert.ok(row.text>=4.5,mode+' '+JSON.stringify(row));if(row.border)assert.ok(row.border>=3,mode+' '+JSON.stringify(row));}
  }
 }finally{await page.close();}
});