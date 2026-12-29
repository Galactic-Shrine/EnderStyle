import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileString} from 'sass';
import {fileURLToPath} from 'node:url';
import {fixture} from './browser-fixture.mjs';

let f,source,css;
const markup=`<form id="filters">
 <div role="group" aria-label="Filters" class="es-chip-group">
  <label class="es-chip es-chip--choice"><input type="checkbox" name="filter" value="web"> Web</label>
  <label class="es-chip es-chip--choice es-chip--filled"><input type="checkbox" name="filter" value="api" checked> API</label>
  <label class="es-chip es-chip--choice"><input type="checkbox" name="filter" value="disabled" disabled> Disabled</label>
 </div>
 <div role="group" aria-label="Active filters" class="es-chip-group" data-es-chip-group id="chips">
  <span data-es-chip data-es-chip-value="js" class="es-chip es-chip--success"><span class="es-chip__label">JavaScript</span><button type="button" class="es-chip__close" data-es-chip-remove aria-label="Remove JavaScript" hidden>×</button></span>
  <span data-es-chip data-es-chip-value="css" class="es-chip es-chip--info"><span class="es-chip__label">CSS</span><button type="button" class="es-chip__close" data-es-chip-remove aria-label="Remove CSS" hidden>×</button></span>
  <span data-es-chip data-es-chip-value="html" class="es-chip es-chip--warning"><span class="es-chip__label">HTML</span><button type="button" class="es-chip__close" data-es-chip-remove aria-label="Remove HTML" hidden>×</button></span>
 </div>
</form>`;
before(async()=>{
 f=await fixture();
 source=await readFile(new URL('../Src/Js/Chip.js',import.meta.url),'utf8');
 css=compileString('@use "Theme/Tokens"; @use "Components/Chip";',{loadPaths:[fileURLToPath(new URL('../Src/Scss/',import.meta.url))]}).css;
});
after(async()=>{if(f)await f.close();});
async function page(options={},script=true){
 const p=await f.browser.newPage(options);
 await p.setContent(`<!doctype html><html lang="en" data-es-theme="ender"><style>${css}</style><body>${markup}${script?'<script>'+source+'</script>':''}</body></html>`);
 return p;
}
test('chips keep text and native checkbox form behavior without JavaScript',async()=>{
 const p=await page({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{
  assert.equal(await p.getByText('JavaScript',{exact:true}).isVisible(),true);
  assert.equal(await p.locator('[data-es-chip-remove]:visible').count(),0);
  await p.getByRole('checkbox',{name:'Web'}).focus();await p.keyboard.press('Space');
  assert.equal(await p.getByRole('checkbox',{name:'Web'}).isChecked(),true);
  assert.equal(await p.getByRole('checkbox',{name:'API'}).isChecked(),true);
  assert.equal(await p.getByRole('checkbox',{name:'Disabled'}).isDisabled(),true);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }finally{await p.close();}
});
test('removing chips raises events, supports veto, and retains keyboard focus',async()=>{
 const p=await page();try{
  const group=p.locator('#chips');const cssButton=p.getByRole('button',{name:'Remove CSS'});
  await cssButton.waitFor();
  await group.evaluate(g=>{
    window.chipEvents=[];
    g.addEventListener('enderstyle:chip-before-remove',e=>{window.chipEvents.push('before:'+e.detail.value);if(e.detail.value==='css'&&!window.allowCss)e.preventDefault();});
    g.addEventListener('enderstyle:chip-removed',e=>window.chipEvents.push('removed:'+e.detail.value));
  });
  await cssButton.focus();await p.keyboard.press('Enter');
  assert.equal(await cssButton.count(),1);
  assert.deepEqual(await p.evaluate(()=>window.chipEvents),['before:css']);
  await p.evaluate(()=>window.allowCss=true);await p.keyboard.press('Enter');
  assert.equal(await cssButton.count(),0);
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Remove HTML');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Remove JavaScript');
  await p.keyboard.press('Enter');
  assert.equal(await group.locator('[data-es-chip]').count(),0);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'chips');
  assert.deepEqual(await p.evaluate(()=>window.chipEvents),['before:css','before:css','removed:css','before:html','removed:html','before:js','removed:js']);
 }finally{await p.close();}
});
test('dynamic chips are enhanced, initialization is idempotent and can be disposed',async()=>{
 const p=await page();try{
  const group=p.locator('#chips');
  await group.evaluate(g=>{
    const dispose=globalThis.EnderStyle.chip.init(g);
    if(dispose!==globalThis.EnderStyle.chip.init(g))throw new Error('not idempotent');
    window.disposeChips=dispose;
    const chip=document.createElement('span');chip.setAttribute('data-es-chip','');chip.className='es-chip';
    const button=document.createElement('button');button.type='button';button.className='es-chip__close';button.setAttribute('data-es-chip-remove','');button.setAttribute('aria-label','Remove dynamic');button.hidden=true;button.textContent='×';chip.append('Dynamic',button);g.append(chip);
  });
  await p.getByRole('button',{name:'Remove dynamic'}).waitFor();
  await p.evaluate(()=>window.disposeChips());
  assert.equal(await group.locator('[data-es-chip-remove]:visible').count(),0);
  assert.equal(await group.getAttribute('tabindex'),null);
 }finally{await p.close();}
});
test('selected chips use the native form values and preserve theme variants',async()=>{
 const p=await page({viewport:{width:320,height:900}});try{
  await p.getByRole('checkbox',{name:'Web'}).check();
  assert.deepEqual(await p.locator('#filters').evaluate(form=>Array.from(new FormData(form).getAll('filter'))),['web','api']);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const theme of ['light','dark','ender']){
    await p.locator('html').evaluate((html,theme)=>html.setAttribute('data-es-theme',theme),theme);
    assert.ok(await p.locator('[data-es-chip-value=js]').evaluate(e=>getComputedStyle(e).color!==getComputedStyle(e).backgroundColor));
  }
 }finally{await p.close();}
});
