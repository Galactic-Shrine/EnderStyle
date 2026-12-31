import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f,source,css,layout;
before(async()=>{f=await fixture();source=await readFile(new URL('../Src/Js/Calendar.js',import.meta.url),'utf8');css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');layout=JSON.parse(await readFile(new URL('../Site/layout.json',import.meta.url),'utf8'))['calendar.html'].cards;});
after(async()=>{if(f)await f.close();});
async function tab(index=0,options={},lang='en',script=true){const p=await f.browser.newPage(options);await p.setContent(`<!doctype html><html lang="${lang}" data-es-theme="ender"><style>${css}</style><body>${layout[index].html}${script?'<script>'+source+'</script>':''}</body></html>`);return p;}
const day=(p,date)=>p.locator(`button[data-es-calendar-day="${date}"]`);
const field=p=>p.locator('[data-es-calendar-date]');
const heading=p=>p.locator('[data-es-calendar-heading]');
test('native date and all authored events stay usable without JavaScript',async()=>{
 const p=await tab(1,{javaScriptEnabled:false,viewport:{width:320,height:900}},'fr',false);
 try{assert.ok(await field(p).isVisible());assert.ok(await p.locator('[data-es-calendar-panel]').isHidden());assert.equal(await p.locator('[data-es-calendar-event]:visible').count(),4);await field(p).fill('2027-01-20');assert.equal(await field(p).inputValue(),'2027-01-20');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}finally{await p.close();}
});
test('month navigation retains the selected date and filters agenda without changing data',async()=>{
 const p=await tab(1);try{
  assert.equal(await heading(p).textContent(),'January 2027');assert.equal(await day(p,'2027-01-15').getAttribute('aria-pressed'),'true');assert.equal(await p.locator('[data-es-calendar-event]:visible').count(),3);
  assert.equal(await day(p,'2027-01-15').locator('.es-calendar__event-dot').count(),1);assert.match(await day(p,'2027-01-15').getAttribute('aria-label'),/Livraison de la version.*Revue de documentation/);
  await p.locator('[data-es-calendar-next]').click();assert.equal(await heading(p).textContent(),'February 2027');assert.equal(await field(p).inputValue(),'2027-01-15');assert.equal(await p.locator('[data-es-calendar-event]:visible').count(),1);assert.ok(await p.locator('[data-es-calendar-next]').evaluate(e=>e===document.activeElement));
  await p.locator('[data-es-calendar-next]').click();assert.ok(await p.locator('[data-es-calendar-empty]').isVisible());await p.locator('[data-es-calendar-prev]').click();await day(p,'2027-02-04').click();assert.equal(await field(p).inputValue(),'2027-02-04');assert.equal(await day(p,'2027-02-04').getAttribute('aria-pressed'),'true');
 }finally{await p.close();}
});
test('Gregorian leap days, year boundaries, locale and week order',async()=>{
 const p=await tab(0,{},'ja');try{
  await field(p).fill('2028-02-29');assert.match(await heading(p).textContent(),/2028.*2/);assert.equal(await p.locator('[data-es-calendar-day]').count(),29);
  await field(p).fill('2027-02-28');assert.equal(await p.locator('[data-es-calendar-day]').count(),28);
  await field(p).fill('2027-12-31');await p.locator('[data-es-calendar-next]').click();assert.match(await heading(p).textContent(),/2028.*1/);
  await p.locator('[data-es-calendar]').evaluate(e=>e.dataset.esCalendarWeekStart='0');await p.waitForFunction(()=>document.querySelector('th')?.textContent==='日');assert.equal(await p.locator('th').first().getAttribute('abbr'),'日曜日');
  await field(p).fill('0001-01-01');assert.ok(await p.locator('[data-es-calendar-prev]').isDisabled());assert.equal(await p.locator('[data-es-calendar-day]').count(),31);
  await field(p).fill('9999-12-31');assert.ok(await p.locator('[data-es-calendar-next]').isDisabled());
 }finally{await p.close();}
});
test('keyboard moves focus without selection and native input/change fire once',async()=>{
 const p=await tab();try{
  await p.evaluate(()=>{window.calendarEvents=[];document.querySelector('[data-es-calendar-date]').addEventListener('input',e=>calendarEvents.push('input:'+e.target.value));document.querySelector('[data-es-calendar-date]').addEventListener('change',e=>calendarEvents.push('change:'+e.target.value));});
  await day(p,'2027-01-15').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.dataset.esCalendarDay),'2027-01-16');assert.equal(await field(p).inputValue(),'2027-01-15');await p.evaluate(()=>window.focusedDay=document.activeElement);await p.keyboard.press('Enter');assert.ok(await p.evaluate(()=>document.activeElement===focusedDay));assert.equal(await field(p).inputValue(),'2027-01-16');assert.deepEqual(await p.evaluate(()=>calendarEvents),['input:2027-01-16','change:2027-01-16']);
  assert.equal(await p.locator('[data-es-calendar-day][tabindex="0"]').count(),1);assert.equal(await p.evaluate(()=>document.activeElement.dataset.esCalendarDay),'2027-01-16');
  await p.keyboard.press('PageDown');assert.equal(await p.evaluate(()=>document.activeElement.dataset.esCalendarDay),'2027-02-16');assert.equal(await field(p).inputValue(),'2027-01-16');
 }finally{await p.close();}
});
test('RTL horizontal movement, mobile and theme layouts remain consistent',async()=>{
 const p=await tab(3,{viewport:{width:320,height:900}},'fr');try{
  await day(p,'2027-01-15').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate(()=>document.activeElement.dataset.esCalendarDay),'2027-01-14');await p.keyboard.press('ArrowLeft');assert.equal(await p.evaluate(()=>document.activeElement.dataset.esCalendarDay),'2027-01-15');
  for(const theme of ['light','dark','ender','auto']){await p.locator('html').evaluate((e,t)=>e.dataset.esTheme=t,theme);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await day(p,'2027-01-15').evaluate(e=>getComputedStyle(e).color!==getComputedStyle(e).backgroundColor));}
  await p.emulateMedia({forcedColors:'active'});assert.equal(await day(p,'2027-01-15').evaluate(e=>getComputedStyle(e).forcedColorAdjust),'none');
 }finally{await p.close();}
});
test('native min max step and required form constraints, reset and read-only state',async()=>{
 const p=await tab(2);try{
  assert.equal(await p.locator('[data-es-calendar-day]:not(:disabled)').count(),19);await p.locator('[data-es-calendar-prev]').click();assert.equal(await p.locator('[data-es-calendar-day]:not(:disabled)').count(),0);await p.locator('[data-es-calendar-next]').click();await day(p,'2027-02-15').click();assert.deepEqual(await p.locator('form').evaluate(form=>Array.from(new FormData(form))),[['date','2027-02-15']]);
  await p.getByRole('button',{name:'Réinitialiser'}).click();await p.waitForFunction(()=>document.querySelector('[data-es-calendar-day="2027-02-10"]')?.getAttribute('aria-pressed')==='true');assert.equal(await field(p).inputValue(),'2027-02-10');
  await field(p).evaluate(e=>e.step='2');await p.waitForFunction(()=>document.querySelector('[data-es-calendar-day="2027-02-06"]')?.disabled);assert.ok(await day(p,'2027-02-05').isEnabled());
  await field(p).evaluate(e=>e.readOnly=true);await p.waitForFunction(()=>[...document.querySelectorAll('[data-es-calendar-day]')].every(e=>e.disabled));await field(p).evaluate(e=>e.readOnly=false);await p.waitForFunction(()=>!document.querySelector('[data-es-calendar-day="2027-02-05"]')?.disabled);
  await p.evaluate(()=>document.querySelector('form').addEventListener('reset',e=>e.preventDefault(),{once:true}));await day(p,'2027-02-07').click();await p.getByRole('button',{name:'Réinitialiser'}).click();assert.equal(await field(p).inputValue(),'2027-02-07');
 }finally{await p.close();}
});
test('dispose restores original agenda, refresh is idempotent and old handlers stop on input',async()=>{
 const p=await tab(1);try{
  await p.evaluate(()=>{const root=document.querySelector('[data-es-calendar]');window.disposeCalendar=EnderStyle.calendar.init(root);if(disposeCalendar!==EnderStyle.calendar.init(root))throw Error('not idempotent');const li=document.createElement('li');li.dataset.esCalendarEvent='2027-01-20';li.textContent='Additional event';root.querySelector('ul').append(li);disposeCalendar.refresh();});
  assert.match(await day(p,'2027-01-20').getAttribute('aria-label'),/Additional event/);await p.evaluate(()=>disposeCalendar());assert.ok(await p.locator('[data-es-calendar-panel]').isHidden());assert.equal(await p.locator('[data-es-calendar-event]:visible').count(),5);assert.equal(await p.locator('[data-es-calendar-day]').count(),0);
  await p.evaluate(()=>{const root=document.querySelector('[data-es-calendar]');window.nextDispose=EnderStyle.calendar.init(root);disposeCalendar();window.changes=0;const input=root.querySelector('input');input.addEventListener('change',()=>changes++);input.addEventListener('input',()=>{nextDispose();window.replacement=EnderStyle.calendar.init(root);},{once:true});});await day(p,'2027-01-20').click();assert.equal(await p.evaluate(()=>changes),0);assert.equal(await field(p).inputValue(),'2027-01-20');assert.equal(await day(p,'2027-01-20').getAttribute('aria-pressed'),'true');
 }finally{await p.close();}
});

test('today navigates without changing the form and moved events retain authored visibility',async()=>{
 const p=await tab(1);try{
  await p.locator('[data-es-calendar-today]').click();assert.equal(await field(p).inputValue(),'2027-01-15');assert.equal(await p.locator('[data-es-calendar-day][aria-current=date]').count(),1);
  await p.evaluate(()=>{const a=document.querySelector('[data-es-calendar]'),b=a.cloneNode(true);b.querySelector('[data-es-calendar-grid]').replaceChildren();b.querySelector('[data-es-calendar-heading]').replaceChildren();b.querySelector('input').value='2027-02-04';b.querySelector('ul').replaceChildren();b.querySelector('[data-es-calendar-panel]').hidden=true;document.body.append(b);const moved=a.querySelector('[data-es-calendar-event="2027-02-04"]');b.querySelector('ul').append(moved);window.bDispose=EnderStyle.calendar.init(b);window.aDispose=EnderStyle.calendar.init(a);aDispose.refresh();});
  assert.ok(await p.locator('[data-es-calendar]').nth(1).locator('[data-es-calendar-event]').isVisible());await p.evaluate(()=>aDispose());assert.ok(await p.locator('[data-es-calendar]').nth(1).locator('[data-es-calendar-event]').isVisible());await p.evaluate(()=>bDispose());assert.ok(await p.locator('[data-es-calendar]').nth(1).locator('[data-es-calendar-event]').isVisible());
 }finally{await p.close();}
});
