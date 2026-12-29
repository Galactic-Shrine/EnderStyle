import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileString } from 'sass';
import { fileURLToPath } from 'node:url';
test('grid can generate 24 configured columns without modifying default',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const result=compileString('@use "Layout/Grid" with ($columns: 24);',{loadPaths:[src]}).css;
  assert.match(result,/repeat\(24, minmax\(0, 1fr\)\)/);
  assert.match(result,/\.es-span-md-24/);
  assert.doesNotMatch(result,/\.es-span-md-25/);
});
test('main entrypoint exposes supported grid customization and rejects invalid values',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const result=compileString('@use "EnderStyle" with ($grid-columns: 24, $grid-breakpoints: (md: 40rem, lg: 60rem));',{loadPaths:[src]}).css;
  assert.match(result,/repeat\(24, minmax\(0, 1fr\)\)/);
  assert.match(result,/min-width: 40rem/);
  assert.match(result,/\.es-span-lg-24/);
  assert.match(result,/\.es-button/);
  for(const columns of [0,-1,1.5,'12px','"invalid"'])assert.throws(()=>compileString('@use "EnderStyle" with ($grid-columns: '+columns+');',{loadPaths:[src]}),/positive unitless integer/);
});

test('expanded grid options retain the six responsive tiers and expose layout settings',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($grid-gap: .75rem, $grid-auto-min: 10rem, $grid-container-max-width: 80rem, $grid-container-padding: 1.25rem, $grid-container-widths: (sm: 32rem, md: 44rem, lg: 60rem, xl: 76rem, xxl: 90rem));',{loadPaths:[src]}).css;
  for(const key of ['sm','md','lg','xl','xxl']){
    assert.ok(css.includes('.es-span-'+key+'-12'));assert.ok(css.includes('.es-grid--cols-'+key+'-4'));assert.ok(css.includes('.es-gap-x-'+key+'-2'));
  }
  assert.match(css,/var\(--es-grid-gap, 0.75rem\)/);assert.match(css,/var\(--es-grid-auto-min, 10rem\)/);
  assert.match(css,/max-inline-size: 90rem/);assert.match(css,/padding-inline: 1.25rem/);assert.match(css,/80rem/);
});
