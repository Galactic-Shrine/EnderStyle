import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileString } from 'sass';
import { fileURLToPath } from 'node:url';
test('entrypoint accepts explicit subset of flags and square configuration',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($config-flags-included-countries: ("fr","nato"), $config-flag-use-square: false);',{loadPaths:[src]}).css;
  assert.match(css,/\.flag-fr/);assert.match(css,/\.flag-nato/);assert.doesNotMatch(css,/\.flag-us\b/);
  assert.doesNotMatch(css,/Images\/Flags\/1x1\//);
});