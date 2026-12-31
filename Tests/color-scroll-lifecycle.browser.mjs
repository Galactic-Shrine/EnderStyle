import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture} from './browser-fixture.mjs';
let f;
const js=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');
const css=await readFile(new URL('../Dist/Css/EnderStyle.css',import.meta.url),'utf8');
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function page(markup){
 const p=await f.browser.newPage({viewport:{width:950,height:600}});await p.setContent('<!doctype html><style>'+css+'</style>'+markup);await p.addScriptTag({content:js});return p;
}
const color='<div id="color" data-es-color><fieldset id="colorOuter"><fieldset><input id="picker" type="color" value="#123456" data-es-color-input></fieldset></fieldset><input id="hex" type="text" data-es-color-hex value="Authored"><button id="swatch" type="button" data-es-color-value="#abcdef">Swatch</button><button id="locked" disabled type="button" data-es-color-value="#000000">Locked</button><span id="output" data-es-color-output>Authored</span><span id="preview" data-es-color-preview style="--es-color-preview:purple"></span></div>';
test('color controls follow native and nested fieldset disabled states without losing an invalid hex draft',async()=>{
 const p=await page(color);
 try{
  await p.locator('#hex').fill('#draft');
  await p.locator('#picker').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);
  assert.ok(await p.locator('#hex').isDisabled()&&await p.locator('#swatch').isDisabled());
  await p.locator('#picker').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);
  assert.equal(await p.locator('#hex').inputValue(),'#draft');assert.equal(await p.locator('#hex').getAttribute('aria-invalid'),'true');
  await p.locator('#colorOuter').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);
  assert.ok(await p.locator('#hex').isDisabled()&&await p.locator('#swatch').isDisabled());
  await p.locator('#colorOuter').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);
  assert.equal(await p.locator('#swatch').isDisabled(),false);assert.equal(await p.locator('#locked').isDisabled(),true);
  await p.locator('#swatch').click();assert.equal(await p.locator('#picker').inputValue(),'#abcdef');
 }finally{await p.close();}
});
test('disposing a color instance during hex input stops the old paint and restores authored output and preview',async()=>{
 const p=await page(color);
 try{
  await p.evaluate(()=>picker.addEventListener('input',EnderStyle.colorpicker.init(color),{once:true}));
  await p.locator('#hex').fill('#abcdef');
  assert.equal(await p.locator('#output').textContent(),'Authored');
  assert.equal(await p.locator('#hex').inputValue(),'Authored');
  assert.equal(await p.locator('#preview').evaluate(e=>e.style.getPropertyValue('--es-color-preview')),'purple');
  assert.equal(await p.locator('#picker').inputValue(),'#abcdef');
 }finally{await p.close();}
});
test('swatch input teardown does not emit a subsequent change',async()=>{
 const p=await page(color);
 try{
  await p.evaluate(()=>{window.changes=0;picker.addEventListener('change',()=>changes++);picker.addEventListener('input',EnderStyle.colorpicker.init(color),{once:true});});
  await p.locator('#swatch').click();assert.equal(await p.evaluate(()=>changes),0);
  assert.equal(await p.locator('#picker').inputValue(),'#abcdef');assert.equal(await p.locator('#output').textContent(),'Authored');
 }finally{await p.close();}
});
test('an obsolete color refresh cannot erase a newer instance’s invalid draft or authored output',async()=>{
 const p=await page(color);
 try{
  await p.evaluate(()=>{const stop=EnderStyle.colorpicker.init(color);stop();EnderStyle.colorpicker.init(color);hex.value='#newdraft';hex.dispatchEvent(new Event('input',{bubbles:true}));stop.refresh();});
  assert.equal(await p.locator('#hex').inputValue(),'#newdraft');assert.equal(await p.locator('#hex').getAttribute('aria-invalid'),'true');
 }finally{await p.close();}
});
const compare='<div id="compare" data-es-compare><div data-es-compare-stage><div data-es-compare-layer></div><div data-es-compare-layer></div></div><div data-es-compare-controls><fieldset id="rangeOuter"><fieldset><input id="range" type="range" value="50" data-es-compare-range></fieldset></fieldset><button type="button" id="reset" data-es-compare-reset>Reset</button><output data-es-compare-output>Authored</output></div></div>';
test('comparison reset cannot change a disabled native range and follows its ancestor fieldset state',async()=>{
 const p=await page(compare);
 try{
  await p.locator('#range').fill('75');
  const unchanged=await p.evaluate(()=>{range.disabled=true;reset.click();return range.value;});assert.equal(unchanged,'75');
  await p.waitForTimeout(80);assert.ok(await p.locator('#reset').isDisabled());
  await p.locator('#range').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);
  await p.locator('#rangeOuter').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);assert.ok(await p.locator('#reset').isDisabled());
  await p.locator('#rangeOuter').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);assert.equal(await p.locator('#reset').isDisabled(),false);
  await p.locator('#reset').click();assert.equal(await p.locator('#range').inputValue(),'50');
 }finally{await p.close();}
});
test('comparison reset emits no further change when input handler destroys the instance',async()=>{
 const p=await page(compare);
 try{
  await p.locator('#range').fill('75');
  await p.evaluate(()=>{window.changes=0;range.addEventListener('change',()=>changes++);range.addEventListener('input',EnderStyle.imagecompare.init(compare),{once:true});});
  await p.locator('#reset').click();assert.equal(await p.evaluate(()=>changes),0);
  assert.equal(await p.locator('#range').inputValue(),'50');assert.equal(await p.locator('[data-es-compare-output]').textContent(),'Authored');
 }finally{await p.close();}
});
const scroll=(dir)=>`<div id="scroll" data-es-scroll-region dir="${dir}"><div data-es-scroll-viewport id="port" style="overflow:auto;width:150px;height:60px"><div data-es-scroll-track style="width:700px;height:30px">Track</div></div><fieldset id="scrollOuter"><button id="prev" type="button" data-es-scroll-prev>Prev</button><button id="next" type="button" data-es-scroll-next disabled>Next</button></fieldset></div>`;
for(const dir of ['ltr','rtl'])test('scroll controls recover after re-enabling, including native fieldset state and logical direction ('+dir+')',async()=>{
 const p=await page(scroll(dir));
 try{
  assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'true');
  await p.evaluate(()=>{next.disabled=false;next.click();});await p.waitForTimeout(100);
  assert.ok(await p.locator('#port').evaluate(e=>Math.abs(e.scrollLeft)>50));assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'false');
  await p.locator('#scrollOuter').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'true');
  await p.locator('#scrollOuter').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'false');
  await p.locator('#port').evaluate((e,dir)=>e.scrollLeft=dir==='rtl'?-e.scrollWidth:e.scrollWidth,dir);await p.waitForTimeout(100);
  assert.equal(await p.locator('#next').getAttribute('aria-disabled'),'true');assert.equal(await p.locator('#prev').getAttribute('aria-disabled'),'false');
 }finally{await p.close();}
});

test('scroll disposal restores only enhancement attributes, not application-owned native disabled state',async()=>{
 const p=await page(scroll('ltr'));
 try{
  await p.evaluate(()=>{next.disabled=false;const stop=EnderStyle.scrollregion.init(document.getElementById('scroll'));stop();});
  assert.equal(await p.locator('#next').isDisabled(),false);
  assert.equal(await p.locator('#next').getAttribute('aria-disabled'),null);
 }finally{await p.close();}
});

const rgba='<form id="rgba" data-es-color><fieldset id="rgbaField"><input id="rgb" type="color" name="color" value="#123456" data-es-color-input></fieldset><input id="rgbhex" type="text" data-es-color-hex value="Authored"><fieldset id="alphaField"><input id="alpha" type="range" min="0" max="100" step="1" value="50" name="opacity" data-es-color-alpha></fieldset><output id="alphaOutput" data-es-color-alpha-output>Authored opacity</output><output id="rgbaOutput" data-es-color-output>Authored RGBA</output><span id="rgbaPreview" data-es-color-preview style="--es-color-preview:purple"></span><button id="rgbaSwatch" type="button" data-es-color-value="#abcdef">Swatch</button><button type="reset">Reset</button></form>';
test('optional alpha synchronizes CSS RGBA, keeps native form values and restores defaults',async()=>{
 const p=await page(rgba);
 try{
  const result=p.locator('#rgbaOutput'),alpha=p.locator('#alpha');
  assert.equal(await result.textContent(),'rgba(18, 52, 86, 0.5)');
  assert.equal(await p.locator('#rgbaPreview').evaluate(e=>e.style.getPropertyValue('--es-color-preview')),'rgba(18, 52, 86, 0.5)');
  await alpha.fill('0');assert.equal(await result.textContent(),'rgba(18, 52, 86, 0)');assert.equal(await p.locator('#alphaOutput').textContent(),'0%');
  await alpha.fill('100');assert.equal(await result.textContent(),'rgba(18, 52, 86, 1)');
  await alpha.focus();await p.keyboard.press('ArrowLeft');assert.equal(await alpha.inputValue(),'99');assert.equal(await result.textContent(),'rgba(18, 52, 86, 0.99)');
  await p.locator('#rgbhex').fill('#draft');await alpha.fill('25');assert.equal(await p.locator('#rgbhex').inputValue(),'#draft');assert.equal(await p.locator('#rgbhex').getAttribute('aria-invalid'),'true');
  await p.locator('#rgbaSwatch').click();assert.equal(await result.textContent(),'rgba(171, 205, 239, 0.25)');
  assert.deepEqual(await p.locator('#rgba').evaluate(e=>[...new FormData(e)]),[['color','#abcdef'],['opacity','25']]);
  await p.locator('#rgbhex').fill('#223344');assert.equal(await result.textContent(),'rgba(34, 51, 68, 0.25)');
  await p.getByRole('button',{name:'Reset'}).click();await p.waitForFunction(()=>document.querySelector('#rgbaOutput').textContent==='rgba(18, 52, 86, 0.5)');
  assert.equal(await alpha.inputValue(),'50');assert.equal(await p.locator('#rgbhex').inputValue(),'#123456');
 }finally{await p.close();}
});
test('alpha follows disabled color and preserves author disabled state, disposal and reinitialization',async()=>{
 const p=await page(rgba);
 try{
  const a=p.locator('#alpha');
  await p.locator('#rgbaField').evaluate(e=>e.disabled=true);await p.waitForTimeout(80);assert.ok(await a.isDisabled());
  await p.locator('#rgbaField').evaluate(e=>e.disabled=false);await p.waitForTimeout(80);assert.ok(!await a.isDisabled());
  await p.locator('#alphaField').evaluate(e=>e.disabled=true);
  await p.locator('#rgb').evaluate(e=>e.disabled=true);await p.waitForTimeout(50);
  await p.locator('#alphaField').evaluate(e=>e.disabled=false);await p.waitForTimeout(50);assert.ok(await a.isDisabled());
  await p.locator('#rgb').evaluate(e=>e.disabled=false);await p.waitForTimeout(50);assert.ok(!await a.isDisabled());
  await a.evaluate(e=>e.disabled=true);await p.locator('#rgb').evaluate(e=>e.disabled=true);await p.waitForTimeout(50);
  await p.locator('#rgb').evaluate(e=>e.disabled=false);await p.waitForTimeout(50);assert.ok(await a.isDisabled());
  await a.evaluate(e=>e.disabled=false);await a.fill('40');
  await p.evaluate(()=>EnderStyle.colorpicker.init(document.getElementById('rgba'))());
  assert.equal(await a.inputValue(),'40');assert.equal(await p.locator('#alphaOutput').textContent(),'Authored opacity');assert.equal(await p.locator('#rgbaOutput').textContent(),'Authored RGBA');
  assert.equal(await p.locator('#rgbaPreview').evaluate(e=>e.style.getPropertyValue('--es-color-preview')),'purple');
  await p.evaluate(()=>EnderStyle.colorpicker.init(document.getElementById('rgba')));
  assert.equal(await p.locator('#rgbaOutput').textContent(),'rgba(18, 52, 86, 0.4)');
 }finally{await p.close();}
});
