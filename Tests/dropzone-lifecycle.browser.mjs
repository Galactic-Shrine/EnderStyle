import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup='<form id="form"><div id="drop" data-es-dropzone data-es-dragover="authored"><input id="upload" name="files" type="file" accept="image/*,.txt"><span id="names" data-es-dropzone-files>Authored fallback</span><p id="error" data-es-dropzone-error>Authored error</p></div></form><div id="outside"></div>';
async function page(){
 const p=await f.browser.newPage();await p.setContent(markup);await p.addScriptTag({content:js});
 await p.evaluate(()=>{window.dropFiles=(root,files)=>{const dt=new DataTransfer();for(const [name,type] of files)dt.items.add(new File(['synthetic'],name,{type}));return !root.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));};});
 return p;
}
test('disposing or reinitializing a dropzone during input stops its obsolete change while retaining native files',async()=>{
 for(const reinit of [false,true]){
  const p=await page();try{
   const result=await p.evaluate(reinit=>{
    let inputs=0,changes=0;const stop=EnderStyle.dropzone.init(drop);
    upload.addEventListener('change',()=>changes++);
    upload.addEventListener('input',()=>{inputs++;stop();if(reinit)EnderStyle.dropzone.init(drop);},{once:true});
    const prevented=dropFiles(drop,[['photo.png','image/png']]);
    return {inputs,changes,prevented,files:[...upload.files].map(f=>f.name),output:names.textContent,error:error.hidden};
   },reinit);
   assert.deepEqual(result,{inputs:1,changes:0,prevented:true,files:['photo.png'],output:reinit?'photo.png':'Authored fallback',error:reinit});
  }finally{await p.close();}
 }
});
test('a file control moved to a replacement zone during input is no longer owned by the old instance',async()=>{
 const p=await page();try{
  const result=await p.evaluate(()=>{
   let changes=0;upload.addEventListener('change',()=>changes++);
   upload.addEventListener('input',()=>{outside.dataset.esDropzone='';outside.append(upload);outside.insertAdjacentHTML('beforeend','<output data-es-dropzone-files></output>');EnderStyle.dropzone.init(outside);},{once:true});
   const first=dropFiles(drop,[['photo.png','image/png']]);const next=dropFiles(drop,[['second.png','image/png']]);
   return {first,next,changes,files:[...upload.files].map(f=>f.name),output:outside.querySelector('output').textContent};
  });
  assert.deepEqual(result,{first:true,next:false,changes:0,files:['photo.png'],output:'photo.png'});
 }finally{await p.close();}
});
test('updates and disposal cannot overwrite a dropzone output or error transferred elsewhere',async()=>{
 const p=await page();try{
  const result=await p.evaluate(()=>{
   const stop=EnderStyle.dropzone.init(drop);outside.append(names,error);names.textContent='External';error.hidden=false;
   dropFiles(drop,[['file.txt','text/plain']]);const afterDrop=[names.textContent,error.hidden];
   dropFiles(drop,[['bad.exe','application/octet-stream']]);const afterReject=[names.textContent,error.hidden];
   stop();return {afterDrop,afterReject,afterDispose:[names.textContent,error.hidden],files:[...upload.files].map(f=>f.name)};
  });
  assert.deepEqual(result,{afterDrop:['External',false],afterReject:['External',false],afterDispose:['External',false],files:['file.txt']});
 }finally{await p.close();}
});
test('rejected drops retain the prior native selection and a rejecting listener may safely reinitialize',async()=>{
 const p=await page();try{
  const result=await p.evaluate(()=>{
   let rejected=0,changes=0,details=[];upload.addEventListener('change',()=>changes++);
   dropFiles(drop,[['file.txt','text/plain']]);
   drop.addEventListener('es:filerejected',e=>{rejected++;details.push(e.detail.files.map(f=>f.name));});
   dropFiles(drop,[['a.png','image/png'],['b.txt','text/plain']]);const errorAfterMultiple=error.hidden;
   const stop=EnderStyle.dropzone.init(drop);
   drop.addEventListener('es:filerejected',()=>{stop();EnderStyle.dropzone.init(drop);},{once:true});
   dropFiles(drop,[['bad.exe','application/octet-stream']]);stop();
   return {rejected,changes,details,errorAfterMultiple,after:error.hidden,output:names.textContent,files:[...new FormData(form).getAll('files')].map(f=>f.name)};
  });
  assert.deepEqual(result,{rejected:2,changes:1,details:[['a.png','b.txt'],['bad.exe']],errorAfterMultiple:false,after:true,output:'file.txt',files:['file.txt']});
 }finally{await p.close();}
});
test('a canceled native reset preserves rejection feedback and an actual reset clears it',async()=>{
 const p=await page();try{
  const result=await p.evaluate(async()=>{
   dropFiles(drop,[['file.txt','text/plain']]);dropFiles(drop,[['bad.exe','application/octet-stream']]);
   form.addEventListener('reset',e=>e.preventDefault(),{once:true});form.reset();await Promise.resolve();
   const canceled=[upload.files.length,names.textContent,error.hidden];form.reset();await Promise.resolve();
   return {canceled,reset:[upload.files.length,names.textContent,error.hidden]};
  });
  assert.deepEqual(result,{canceled:[1,'file.txt',false],reset:[0,'',true]});
 }finally{await p.close();}
});

test('removing a connected zone during input does not emit a change from the detached component',async()=>{
 const p=await page();try{
  const result=await p.evaluate(()=>{
   let changes=0;upload.addEventListener('change',()=>changes++);
   upload.addEventListener('input',()=>drop.remove(),{once:true});
   const field=upload;const root=drop;dropFiles(root,[['file.txt','text/plain']]);
   return {connected:root.isConnected,changes,files:[...field.files].map(f=>f.name)};
  });
  assert.deepEqual(result,{connected:false,changes:0,files:['file.txt']});
 }finally{await p.close();}
});
