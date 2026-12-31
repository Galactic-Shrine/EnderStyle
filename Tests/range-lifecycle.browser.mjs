import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup='<form id="a"><input id="slider" type="range" min="0" max="100" step="1" value="80" name="amount" data-es-range-output="result" data-es-range-suffix="%"><output id="result" for="slider">Initial</output></form><form id="b"></form><input id="other" type="number" value="15"><div id="outside"></div>';
async function page(){const p=await f.browser.newPage();await p.setContent(markup);await p.addScriptTag({content:js});return p;}
test('native min, max, step and authored value changes synchronize with the current suffix',async()=>{
 const p=await page();try{
  const result=await p.evaluate(async()=>{
   slider.max='50';slider.dataset.esRangeSuffix=' units';await Promise.resolve();
   const capped={native:slider.value,output:document.getElementById('result').value};
   slider.min='3';slider.step='10';await Promise.resolve();const stepped={native:slider.value,output:document.getElementById('result').value};
   slider.setAttribute('value','23');await Promise.resolve();const authored={native:slider.value,output:document.getElementById('result').value};
   slider.removeAttribute('data-es-range-suffix');await Promise.resolve();
   return {capped,stepped,authored,plain:document.getElementById('result').value};
  });
  assert.deepEqual(result.capped,{native:'50',output:'50 units'});
  assert.equal(result.stepped.output,result.stepped.native+' units');
  assert.equal(result.authored.output,result.authored.native+' units');
  assert.equal(result.plain,result.authored.native);
 }finally{await p.close();}
});
test('changing output.for stops unrelated writes and reattaching it resumes native synchronization',async()=>{
 const p=await page();try{
  const result=await p.evaluate(async()=>{
   const out=document.getElementById('result'),field=document.getElementById('slider');out.htmlFor.value='other';out.value='Author-owned';field.value='25';field.dataset.esRangeSuffix=' units';field.dispatchEvent(new Event('input',{bubbles:true}));await Promise.resolve();
   const detached=out.value;out.htmlFor.value='slider';await Promise.resolve();const restored=out.value;
   field.id='new-slider';out.value='External';field.dispatchEvent(new Event('change',{bubbles:true}));await Promise.resolve();
   const renamed=out.value;out.htmlFor.value='new-slider';await Promise.resolve();
   return {detached,restored,renamed,associated:out.value};
  });
  assert.deepEqual(result,{detached:'Author-owned',restored:'25 units',renamed:'External',associated:'25 units'});
 }finally{await p.close();}
});
test('replacing or inserting a native output dynamically never writes to the former output',async()=>{
 const p=await page();try{
  const result=await p.evaluate(async()=>{
   const old=document.getElementById('result');old.remove();old.value='Removed';
   slider.value='30';slider.dispatchEvent(new Event('input',{bubbles:true}));await Promise.resolve();
   const newOutput=document.createElement('output');newOutput.id='result';newOutput.htmlFor.value='slider';outside.append(newOutput);await Promise.resolve();
   const replaced=newOutput.value,removed=old.value;
   newOutput.value='Author-owned';const unrelated=document.createElement('output');unrelated.id='unrelated';unrelated.htmlFor.value='other';outside.append(unrelated);await Promise.resolve();
   const untouched=newOutput.value;
   slider.dataset.esRangeOutput='late';await Promise.resolve();newOutput.value='Former association';
   const late=document.createElement('output');late.id='temporary';late.htmlFor.value='slider';outside.append(late);await Promise.resolve();late.id='late';await Promise.resolve();
   return {removed,replaced,untouched,former:newOutput.value,late:late.value};
  });
  assert.deepEqual(result,{removed:'Removed',replaced:'30%',untouched:'Author-owned',former:'Former association',late:'30%'});
 }finally{await p.close();}
});
test('the range follows native reassigned form resets, preserves canceled resets and ignores obsolete disposal',async()=>{
 const p=await page();try{
  const result=await p.evaluate(async()=>{
   const out=document.getElementById('result');
   slider.form.append(out);slider.setAttribute('form','b');slider.value='40';slider.dispatchEvent(new Event('input',{bubbles:true}));
   b.addEventListener('reset',e=>e.preventDefault(),{once:true});out.value='Canceled';b.reset();await Promise.resolve();const canceled=out.value;
   b.reset();await Promise.resolve();const reset={value:slider.value,output:out.value};
   const stop=EnderStyle.range.init(slider);slider.value='50';slider.dispatchEvent(new Event('input'));b.reset();stop();
   const replacement=EnderStyle.range.init(slider);out.value='Replacement';stop();stop.refresh?.();await Promise.resolve();const preserved=out.value;
   slider.type='text';out.value='Text field';slider.dispatchEvent(new Event('input'));await Promise.resolve();const wrongType=out.value;
   slider.type='range';await Promise.resolve();const rangeAgain=out.value;replacement();
   return {canceled,reset,preserved,wrongType,rangeAgain};
  });
  assert.deepEqual(result,{canceled:'Canceled',reset:{value:'80',output:'80%'},preserved:'Replacement',wrongType:'Text field',rangeAgain:'80%'});
 }finally{await p.close();}
});
