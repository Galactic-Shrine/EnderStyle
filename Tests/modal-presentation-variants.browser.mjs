import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});
async function open(){
 const p=await f.browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
 await p.route('**/Demo/modal-variant-fixture.html',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script>
 <button id="static-open" data-es-dialog-open="static">Static</button><dialog class="es-dialog es-dialog--scrollable es-dialog--fullscreen" id="static" data-es-dialog-static><form method="dialog"><button autofocus>Close</button></form></dialog>
 <button id="open" data-es-dialog-open="first">Open</button><dialog class="es-dialog" id="first" data-es-dialog-dismiss="outside"><button data-es-dialog-open="second" data-es-dialog-swap>Swap</button><form method="dialog"><button>Close</button></form></dialog><dialog class="es-dialog" id="second" data-es-dialog-mode="nonmodal"><form method="dialog"><button autofocus>Close</button></form></dialog>
 <button id="open-drawer" data-es-drawer-open="drawer">Drawer</button><dialog id="drawer" class="es-drawer es-drawer--right es-drawer--instant" data-es-drawer-scroll="allow" data-es-drawer-static><form method="dialog"><button autofocus>Close</button></form></dialog>
 <ol class="es-list es-list--numbered es-list--horizontal"><li class="es-list__item es-list__item--info">One</li><li class="es-list__item"><label class="es-list__choice"><input type="checkbox">Two</label></li></ol>
 <div class="es-progress-group" id="group"><div class="es-progress-segment es-progress--success" role="progressbar" aria-label="One" aria-valuenow="30" aria-valuemin="0" aria-valuemax="100" style="--es-progress-value:30%"></div><div class="es-progress-segment es-progress--info" role="progressbar" aria-label="Two" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100" style="--es-progress-value:50%"></div></div>
 <span class="es-spinner es-spinner--grow"></span><span class="es-skeleton es-skeleton--sm es-skeleton--success"></span><nav class="es-breadcrumb es-breadcrumb--text" style="--es-breadcrumb-divider:'|'"><ol><li>A</li><li>B</li></ol></nav>`}));
 await p.goto(f.url.replace('index.html','modal-variant-fixture.html'));return p;
}
test('static fullscreen modal, outside dismissal and dialog swap to nonmodal preserve lifecycle',async()=>{
 const p=await open();try{
 await p.locator('#static-open').click();await p.keyboard.press('Escape');
 assert.ok(await p.locator('#static').evaluate(d=>d.open&&d.matches(':modal')));
 assert.equal(await p.locator('#static').evaluate(d=>d.getBoundingClientRect().width),320);
 await p.locator('#static button').click();
 await p.locator('#open').click();await p.mouse.click(1,1);
 assert.ok(await p.locator('#first').isHidden());
 await p.locator('#open').click();await p.locator('#first [data-es-dialog-swap]').click();
 assert.ok(await p.locator('#first').isHidden());assert.ok(await p.locator('#second').evaluate(d=>d.open&&!d.matches(':modal')));
 await p.locator('#second button').click();await p.waitForTimeout(100);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'open');
 }finally{await p.close();}
});
test('static optional-scroll drawer and native checkbox, stacked progress, spinner and divider',async()=>{
 const p=await open();try{
 await p.locator('#open-drawer').click();assert.ok(await p.locator('#drawer').isVisible());
 assert.equal(await p.evaluate(()=>document.documentElement.hasAttribute('data-es-drawer-lock')),false);
 await p.keyboard.press('Escape');assert.ok(await p.locator('#drawer').isVisible());
 await p.locator('#drawer button').click();await p.locator('.es-list__choice').click();assert.ok(await p.locator('input').isChecked());
 const widths=await p.locator('#group').evaluate(e=>[...e.children].map(c=>c.getBoundingClientRect().width/e.clientWidth));
 assert.ok(Math.abs(widths[0]-.3)<.01&&Math.abs(widths[1]-.5)<.01);
 assert.equal(await p.locator('.es-spinner--grow').evaluate(e=>getComputedStyle(e).animationName),'none');
 assert.equal(await p.locator('.es-breadcrumb li+li').evaluate(e=>getComputedStyle(e,'::before').content),'"|"');
 }finally{await p.close();}
});
