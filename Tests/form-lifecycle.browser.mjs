import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
import {readFile} from 'node:fs/promises';
const script=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const markup=`<!doctype html><form id="selection"><input id="query" type="search" value="beta" hidden aria-controls="author-target" data-es-select-search="choices"><select id="choices" multiple><option>alpha</option><option>beta</option><option hidden>gamma</option></select></form>
<form id="date-form"><div id="dates" data-es-date-range><input id="start" type="date" data-es-date-start value="2026-03-01" max="2030-01-01"><input id="end" type="date" data-es-date-end value="2026-04-01" min="2020-01-01"></div></form>
<form id="range-form"><input id="range" type="range" min="0" max="100" value="25" data-es-range-output="output" data-es-range-suffix="%"><output id="output" for="range">initial</output></form>
<form id="file-form"><fieldset id="disabled" disabled><div id="disabled-drop" data-es-dropzone><input id="disabled-input" type="file"><span data-es-dropzone-files>disabled</span></div></fieldset><div id="drop" data-es-dropzone><input id="upload" type="file"><span data-es-dropzone-files>Authored fallback</span><p data-es-dropzone-error>Authored error</p></div></form>
<div id="outer" data-es-dropzone><input id="outer-file" type="file"><span data-es-dropzone-files></span><div id="inner" data-es-dropzone><input id="inner-file" type="file"><span data-es-dropzone-files></span></div></div>`;
const ready=async f=>{const p=await f.browser.newPage();await p.setContent(markup);await p.addScriptTag({content:script});return p;};
test('select search disposal cancels queued reset and restores authored hidden states and aria-controls',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const q=document.querySelector('#query'),select=document.querySelector('#choices'),dispose=EnderStyle.selectsearch.init(q);
  q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));q.form.reset();dispose();
  await Promise.resolve();
  return {hidden:[...select.options].map(x=>x.hidden),search:q.hidden,controls:q.getAttribute('aria-controls')};
 });assert.deepEqual(result,{hidden:[false,false,true],search:true,controls:'author-target'});}finally{await f.close();}
});
test('date range disposal cancels queued reset and restores authored bounds',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const root=document.querySelector('#dates'),start=root.querySelector('#start'),end=root.querySelector('#end');
  const stop=EnderStyle.daterange.init(root);start.value='2027-01-01';start.dispatchEvent(new Event('input'));start.form.reset();stop();await Promise.resolve();
  return [start.getAttribute('max'),end.getAttribute('min')];
 });assert.deepEqual(result,['2030-01-01','2020-01-01']);}finally{await f.close();}
});
test('range disposal prevents stale reset from overwriting an authored output',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const field=document.querySelector('#range'),output=document.querySelector('#output'),stop=EnderStyle.range.init(field);
  field.form.reset();stop();output.value='released';await Promise.resolve();return output.value;
 });assert.equal(result,'released');}finally{await f.close();}
});
test('file drop respects disabled fieldset, ignores nested events and preserves independent native data',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(()=>{
  function drag(root,name){const dt=new DataTransfer();dt.items.add(new File(['test'],name,{type:'text/plain'}));const over=new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true});root.dispatchEvent(over);const highlighted=root.hasAttribute('data-es-dragover');const event=new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true});root.dispatchEvent(event);return {highlighted,prevented:event.defaultPrevented};}
  const disabled=drag(document.querySelector('#disabled-drop'),'disabled.txt'),nested=drag(document.querySelector('#inner'),'inner.txt');
  return {disabled,disabledFiles:document.querySelector('#disabled-input').files.length,nested,outerFiles:document.querySelector('#outer-file').files.length,innerFiles:[...document.querySelector('#inner-file').files].map(x=>x.name),outerHighlight:document.querySelector('#outer').hasAttribute('data-es-dragover')};
 });assert.deepEqual(result,{disabled:{highlighted:false,prevented:true},disabledFiles:0,nested:{highlighted:true,prevented:true},outerFiles:0,innerFiles:['inner.txt'],outerHighlight:false});}finally{await f.close();}
});
test('file drop disposal restores authored output and error without a stale reset',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const root=document.querySelector('#drop'),input=root.querySelector('input'),stop=EnderStyle.dropzone.init(root);
  input.form.reset();stop();await Promise.resolve();return {text:root.querySelector('[data-es-dropzone-files]').textContent,error:root.querySelector('[data-es-dropzone-error]').hidden};
 });assert.deepEqual(result,{text:'Authored fallback',error:false});}finally{await f.close();}
});

test('date range observes both native forms and a disposed generation cannot affect its replacement',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(async()=>{
  const root=document.createElement('div');root.dataset.esDateRange='';
  root.innerHTML='<form id="form-a"></form><form id="form-b"></form><input type="date" form="form-a" data-es-date-start value="2026-03-01"><input type="date" form="form-b" data-es-date-end value="2026-04-01">';
  document.body.append(root);const start=root.querySelector('[data-es-date-start]'),end=root.querySelector('[data-es-date-end]');
  const stop=EnderStyle.daterange.init(root);end.value='2027-05-01';end.dispatchEvent(new Event('input'));
  end.form.reset();stop();const replacement=EnderStyle.daterange.init(root);stop();await Promise.resolve();
  const afterReinit=start.max;end.value='2028-07-01';end.dispatchEvent(new Event('input'));end.form.reset();await Promise.resolve();const afterReset=start.max;replacement();
  return {afterReinit,afterReset,restored:start.getAttribute('max')};
 });assert.deepEqual(result,{afterReinit:'2026-04-01',afterReset:'2026-04-01',restored:null});}finally{await f.close();}
});
test('a container with only a nested file drop does not attach a second handler',async()=>{
 const f=await fixture();try{const p=await ready(f);const result=await p.evaluate(()=>{
  const root=document.createElement('div');root.dataset.esDropzone='';root.innerHTML='<div data-es-dropzone><input type="file"><span data-es-dropzone-files></span></div>';document.body.append(root);
  const inner=root.firstElementChild,stopOuter=EnderStyle.dropzone.init(root),stopInner=EnderStyle.dropzone.init(inner);let changes=0;inner.querySelector('input').addEventListener('change',()=>changes++);
  const dt=new DataTransfer();dt.items.add(new File(['x'],'x.txt'));inner.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
  stopOuter();stopInner();return {changes,files:inner.querySelector('input').files.length};
 });assert.deepEqual(result,{changes:1,files:1});}finally{await f.close();}
});
