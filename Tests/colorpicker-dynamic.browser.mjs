import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
const markup='<form id="form1"></form><form id="form2"></form><div id="color" data-es-color><div id="original"><input id="rgb" type="color" form="form1" name="color" value="#123456" data-es-color-input></div><fieldset id="blocked" disabled></fieldset><input id="hex" type="text" data-es-color-hex value="Authored"><input id="alpha" type="range" min="0" max="100" step="1" value="50" form="form1" name="opacity" data-es-color-alpha><output id="alphaOutput" data-es-color-alpha-output>Authored opacity</output><output id="result" data-es-color-output>Authored color</output><span id="preview" data-es-color-preview style="--es-color-preview:purple !important"></span><button id="swatch" type="button" data-es-color-value="#abcdef">Swatch</button></div>';
async function page(){const p=await f.browser.newPage();await p.setContent('<!doctype html><meta charset="utf-8">'+markup);await p.addScriptTag({content:js});return p;}
test('color swatch and hex commands cannot edit a hidden, inert or aria-disabled color picker',async()=>{const p=await page();try{
 for(const attr of ['inert','aria-disabled','hidden']){
  await p.evaluate(attr=>{const original=document.getElementById('original');original.setAttribute(attr,attr==='aria-disabled'?'true':'');document.getElementById('swatch').dispatchEvent(new MouseEvent('click',{bubbles:true}));const h=document.getElementById('hex');h.value='#aabbcc';h.dispatchEvent(new Event('input',{bubbles:true}));},attr);
  assert.equal(await p.locator('#rgb').inputValue(),'#123456');
  await p.evaluate(attr=>original.removeAttribute(attr),attr);
 }
 await p.locator('#swatch').click();assert.equal(await p.locator('#rgb').inputValue(),'#abcdef');
}finally{await p.close();}});
test('moving color control into a disabled fieldset updates hex, swatches and alpha',async()=>{const p=await page();try{
 await p.evaluate(()=>document.getElementById('blocked').append(rgb));await p.waitForTimeout(80);
 for(const id of ['#hex','#swatch','#alpha'])assert.equal(await p.locator(id).isDisabled(),true,id);
 await p.evaluate(()=>original.append(rgb));await p.waitForTimeout(80);
 for(const id of ['#hex','#swatch','#alpha'])assert.equal(await p.locator(id).isDisabled(),false,id);
}finally{await p.close();}});
test('reassociated native form reset refreshes both color and alpha',async()=>{const p=await page();try{
 await p.evaluate(()=>{rgb.setAttribute('form','form2');alpha.setAttribute('form','form2');});
 await p.locator('#swatch').click();await p.locator('#alpha').fill('25');
 await p.evaluate(()=>form2.reset());await p.waitForTimeout(80);
 assert.equal(await p.locator('#rgb').inputValue(),'#123456');assert.equal(await p.locator('#alpha').inputValue(),'50');
 assert.equal(await p.locator('#result').textContent(),'rgba(18, 52, 86, 0.5)');assert.equal(await p.locator('#hex').inputValue(),'#123456');
}finally{await p.close();}});
test('detaching a color widget restores the authored state and permits reinitialization',async()=>{const p=await page();try{
 await p.evaluate(()=>{window.detached=document.getElementById('color');detached.remove();});await p.waitForTimeout(80);
 assert.deepEqual(await p.evaluate(()=>[detached.querySelector('#result').textContent,detached.querySelector('#preview').style.getPropertyValue('--es-color-preview'),detached.querySelector('#preview').style.getPropertyPriority('--es-color-preview')]),['Authored color','purple','important']);
 await p.evaluate(()=>{document.body.append(detached);EnderStyle.colorpicker.init(detached);});
 await p.locator('#swatch').click();assert.equal(await p.locator('#result').textContent(),'rgba(171, 205, 239, 0.5)');
}finally{await p.close();}});

test('application-disabled auxiliary controls remain disabled after picker refresh and disposal',async()=>{const p=await page();try{
 await p.evaluate(()=>{hex.disabled=true;swatch.disabled=true;});await p.waitForTimeout(80);
 for(const id of ['#hex','#swatch'])assert.equal(await p.locator(id).isDisabled(),true,id);
 await p.evaluate(()=>{rgb.disabled=true;});await p.waitForTimeout(30);
 await p.evaluate(()=>{rgb.disabled=false;});await p.waitForTimeout(30);
 for(const id of ['#hex','#swatch'])assert.equal(await p.locator(id).isDisabled(),true,id);
 await p.evaluate(()=>EnderStyle.colorpicker.init(color)());
 for(const id of ['#hex','#swatch'])assert.equal(await p.locator(id).isDisabled(),true,id);
}finally{await p.close();}});
