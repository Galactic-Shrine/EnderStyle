import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(){
 const p=await f.browser.newPage({viewport:{width:320,height:900}});
 await p.setContent('<!doctype html><meta charset="utf-8"><button id="show" type="button" data-es-show="alert" hidden>Show</button><section id="alert" data-es-dismissible role="alert">Message<button id="close" type="button" data-es-dismiss="alert" data-es-focus-return="show" hidden>Close</button></section><div id="region" role="status"></div><button id="announce" type="button" data-es-announce="region" data-es-message="Initial" hidden>Announce</button><button id="late" type="button" data-es-show="later" hidden>Later</button>');
 await p.addScriptTag({content:js});return p;
}
test('live announcements use the current target and message after dynamic replacement',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{window.original=region;const replacement=document.createElement('div');replacement.id='replacement';replacement.setAttribute('role','status');region.replaceWith(replacement);announce.dataset.esAnnounce='replacement';announce.dataset.esMessage='New message';});
  await p.waitForTimeout(70);
  assert.equal(await p.locator('#announce').getAttribute('aria-controls'),'replacement');
  await p.locator('#announce').click();
  assert.equal(await p.locator('#replacement').textContent(),'New message');
  assert.equal(await p.evaluate(()=>original.textContent),'');
 }finally{await p.close();}
});
test('a show command opens the current replacement and hides when the target disappears',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{window.original=document.querySelector('#alert');const target=original.cloneNode(true);target.hidden=true;original.replaceWith(target);});
  await p.locator('#show').click();assert.equal(await p.locator('#alert').isVisible(),true);
  await p.evaluate(()=>document.querySelector('#alert').remove());await p.waitForTimeout(70);
  assert.equal(await p.locator('#show').isHidden(),true);
  await p.evaluate(()=>{const target=document.createElement('section');target.id='later';target.dataset.esDismissible='';target.hidden=true;target.textContent='Late';document.body.append(target);});
  await p.waitForTimeout(70);
  assert.equal(await p.locator('#late').isVisible(),true);
  await p.locator('#late').click();assert.equal(await p.locator('#later').isVisible(),true);
 }finally{await p.close();}
});
test('dismiss uses the current focus-return target and respects unavailable focus destinations',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{const replacement=show.cloneNode(true);show.replaceWith(replacement);replacement.setAttribute('aria-disabled','true');});
  await p.locator('#close').click();assert.equal(await p.locator('#alert').isVisible(),true);
  await p.evaluate(()=>show.removeAttribute('aria-disabled'));
  await p.locator('#close').click();assert.equal(await p.locator('#alert').isHidden(),true);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'show');
 }finally{await p.close();}
});
test('synthetic clicks on inaccessible commands and announcements into inert or hidden live regions do not act',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{document.getElementById('close').inert=true;document.getElementById('close').click();});
  assert.equal(await p.locator('#alert').isVisible(),true);
  await p.evaluate(()=>{document.getElementById('close').inert=false;document.getElementById('close').click();show.setAttribute('aria-disabled','true');show.click();});
  assert.equal(await p.locator('#alert').isHidden(),true);
  await p.evaluate(()=>{announce.setAttribute('aria-disabled','true');announce.click();});
  assert.equal(await p.locator('#region').textContent(),'');
  await p.evaluate(()=>region.inert=true);
  assert.equal(await p.evaluate(()=>EnderStyle.status.announce(region,'test')),false);
  await p.evaluate(()=>{region.inert=false;region.setAttribute('aria-hidden','true');});
  assert.equal(await p.evaluate(()=>EnderStyle.status.announce(region,'test')),false);
  assert.equal(await p.locator('#region').textContent(),'');
 }finally{await p.close();}
});

test('removing an initialized status command restores fallback attributes and successfully reinitializes',async()=>{
 const p=await page();
 try{
  await p.evaluate(()=>{window.detached=show;show.remove();});
  await p.waitForTimeout(70);
  assert.deepEqual(await p.evaluate(()=>[detached.hidden,detached.getAttribute('aria-controls')]),[true,null]);
  await p.evaluate(()=>{document.body.prepend(detached);EnderStyle.status.initShow(detached);document.getElementById('alert').hidden=true;});
  await p.locator('#show').click();assert.equal(await p.locator('#alert').isVisible(),true);
 }finally{await p.close();}
});
