import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';

let f;
before(async()=>{f=await fixture();});
after(async()=>{if(f)await f.close();});

const fields=`
  <form id="form">
    <div class="es-field" data-es-password id="enhanced">
      <label class="es-label" for="pwd">Nouveau mot de passe</label>
      <div class="es-password es-password--joined">
        <input class="es-input" id="pwd" name="password" type="password" autocomplete="new-password" required>
        <button class="es-password__toggle" type="button" data-es-password-toggle data-es-password-show-label="Afficher le mot de passe" data-es-password-hide-label="Masquer le mot de passe" hidden>
          <span data-es-password-show>Afficher</span><span data-es-password-hide hidden>Masquer</span>
        </button>
      </div>
      <div class="es-password__strength" data-es-password-strength hidden>
        <meter class="es-password__meter" min="0" max="4" value="0" aria-label="Robustesse estimée"></meter>
        <output class="es-help" data-es-password-status aria-live="polite" data-es-password-empty="Vide" data-es-password-weak="Faible" data-es-password-fair="Moyenne" data-es-password-good="Bonne" data-es-password-strong="Élevée"></output>
      </div>
    </div>
    <div class="es-field" data-es-password id="simple">
      <label class="es-label" for="simple-pwd">Mot de passe actuel</label>
      <div class="es-password">
        <input class="es-input" id="simple-pwd" type="password" autocomplete="current-password">
        <button class="es-password__toggle" type="button" data-es-password-toggle data-es-password-show-label="Show current password" data-es-password-hide-label="Hide current password" hidden><span aria-hidden="true">◉</span></button>
      </div>
    </div>
    <button type="reset">Réinitialiser</button>
  </form>`;
async function open({module=false,...options}={}){
  const p=await f.browser.newPage({viewport:{width:320,height:900},...options});
  const errors=[];p.on('pageerror',error=>errors.push(error.message));
  const script=module?'<script type="module" src="../Dist/Js/Modules/Password.mjs"></script>':'<script defer src="../Dist/Js/EnderStyle.min.js"></script>';
  const html='<!doctype html><html lang="fr" data-es-theme="ender"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css">'+script+'</head><body class="es-surface">'+fields+'</body></html>';
  await p.route('**/Demo/password-test.html',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await p.goto(f.url.replace('index.html','password-test.html'));
  return {p,errors};
}

test('password visibility is accessible, independent, and preserves input selection and focused control',async()=>{
  const {p,errors}=await open();
  try{
    const input=p.locator('#pwd'),button=p.locator('#enhanced [data-es-password-toggle]'),other=p.locator('#simple-pwd');
    await button.waitFor({state:'visible'});
    assert.equal(await button.getAttribute('aria-controls'),'pwd');
    assert.equal(await button.getAttribute('aria-label'),'Afficher le mot de passe');
    await input.fill('phrase de test');await input.focus();await input.evaluate(e=>e.setSelectionRange(2,7,'backward'));
    await button.evaluate(e=>e.click());
    assert.equal(await input.getAttribute('type'),'text');
    assert.deepEqual(await input.evaluate(e=>[e.selectionStart,e.selectionEnd,e.selectionDirection,e===document.activeElement]),[2,7,'backward',true]);
    assert.equal(await button.getAttribute('aria-label'),'Masquer le mot de passe');
    assert.ok(await button.locator('[data-es-password-hide]').isVisible());
    assert.equal(await other.getAttribute('type'),'password');
    await button.focus();await p.keyboard.press('Enter');
    assert.equal(await input.getAttribute('type'),'password');
    assert.ok(await button.evaluate(e=>e===document.activeElement));
    assert.equal(await input.inputValue(),'phrase de test');
    assert.ok(await button.locator('[data-es-password-show]').isVisible());
    await p.getByRole('button',{name:'Show current password'}).click();
    assert.equal(await other.getAttribute('type'),'text');
    assert.equal(await input.getAttribute('type'),'password');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('native strength meter estimates locally, reset re-masks, dispose reverts enhancements',async()=>{
  const {p,errors}=await open({module:true});
  try{
    const input=p.locator('#pwd'),button=p.locator('#enhanced [data-es-password-toggle]'),
      meter=p.locator('meter'),status=p.locator('[data-es-password-status]');
    await button.waitFor({state:'visible'});
    assert.equal(await meter.evaluate(e=>e.value),0);
    assert.equal(await status.textContent(),'Vide');
    await input.fill('abc');
    assert.equal(await meter.evaluate(e=>e.value),1);assert.equal(await status.textContent(),'Faible');
    await input.fill('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    assert.equal(await meter.evaluate(e=>e.value),1);
    await input.fill('Exemple simple diversifie !');
    assert.equal(await meter.evaluate(e=>e.value),4);assert.equal(await status.textContent(),'Élevée');
    await button.click();assert.equal(await input.getAttribute('type'),'text');
    await p.getByRole('button',{name:'Réinitialiser'}).click();
    await p.waitForFunction(()=>document.querySelector('#pwd').type==='password'&&document.querySelector('meter').value===0);
    assert.equal(await input.inputValue(),'');
    await input.fill('Exemple 123 !');await button.click();
    await input.evaluate(e=>e.disabled=true);await p.waitForFunction(()=>document.querySelector('#pwd').type==='password');
    assert.ok(await button.isDisabled());
    await input.evaluate(e=>e.disabled=false);await p.waitForFunction(()=>!document.querySelector('#enhanced button').disabled);
    await button.click();assert.equal(await input.getAttribute('type'),'text');
    await p.locator('#enhanced').evaluate(e=>{const dispose=EnderStyle.password.init(e);dispose();dispose();});
    assert.equal(await input.getAttribute('type'),'password');
    assert.equal(await button.isVisible(),false);assert.equal(await meter.isVisible(),false);
    assert.equal(await input.inputValue(),'Exemple 123 !');
    await p.locator('#enhanced').evaluate(e=>EnderStyle.password.init(e));
    assert.ok(await button.isVisible());assert.ok(await meter.isVisible());
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
});

test('without JavaScript, the native required password input stays usable and decorative enhancements are hidden',async()=>{
  const {p}=await open({javaScriptEnabled:false});
  try{
    const input=p.locator('#pwd');
    assert.ok(await input.isVisible());assert.equal(await input.getAttribute('type'),'password');
    assert.ok(await input.evaluate(e=>!e.checkValidity()));
    await input.fill('test uniquement');assert.ok(await input.evaluate(e=>e.checkValidity()));
    assert.equal(await p.locator('#enhanced [data-es-password-toggle]').isVisible(),false);
    assert.equal(await p.locator('meter').isVisible(),false);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }finally{await p.close();}
});
