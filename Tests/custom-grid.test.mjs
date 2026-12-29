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
