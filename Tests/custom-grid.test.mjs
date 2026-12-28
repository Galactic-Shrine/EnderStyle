import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileString } from 'sass';
import { fileURLToPath } from 'node:url';
test('grid can generate 24 configured columns without modifying default',()=>{
  const src=fileURLToPath(new URL('../Src',import.meta.url));
  const result=compileString('@use "Layout/Grid" with ($columns: 24);',{loadPaths:[src]}).css;
  assert.match(result,/repeat\(24, minmax\(0, 1fr\)\)/);
  assert.match(result,/\.es-span-md-24/);
  assert.doesNotMatch(result,/\.es-span-md-25/);
});