import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compileString } from 'sass';
import { fileURLToPath } from 'node:url';
test('entrypoint accepts explicit subset of flags and square configuration',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($config-flags-included-countries: ("fr","nato"), $config-flag-use-square: false);',{loadPaths:[src]}).css;
  assert.match(css,/\.es-flag-fr/);assert.match(css,/\.es-flag-nato/);assert.doesNotMatch(css,/\.es-flag-us\b/);
  assert.doesNotMatch(css,/Images\/Flags\/1x1\//);
});
test('flag radius is optional and public Sass settings can change both defaults',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($config-flags-included-countries: ("fr"));',{loadPaths:[src]}).css;
  assert.match(css,/\.es-flags[^{}]*\{[^}]*border-radius: var\(--es-flag-radius, 0\)/);
  assert.match(css,/\.es-flag--rounded\s*\{[^}]*border-radius: var\(--es-flag-radius, 0\.25em\)/);
  const configured=compileString('@use "EnderStyle" with ($config-flags-included-countries: ("fr"), $config-flag-radius: 2px, $config-flag-rounded-radius: 8px);',{loadPaths:[src]}).css;
  assert.match(configured,/border-radius: var\(--es-flag-radius, 2px\)/);
  assert.match(configured,/border-radius: var\(--es-flag-radius, 8px\)/);
});

test('global shape and radius utilities share avatar geometry without restricting elements',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle" with ($config-flags-included-countries: ("fr"), $config-utility-radii: (none: 0, sm: 3px, md: 8px, lg: 12px, circle: 50%));',{loadPaths:[src]}).css;
  assert.match(css,/\.es-rounded-md\s*\{[^}]*border-radius: 8px/);
  const clip=selector=>css.match(new RegExp(selector+'\\s*\\{[^}]*clip-path: ([^;]+)'))?.[1];
  for(const name of ['hexagon','octagon','diamond','pentagon','shield']){
    const shape=clip('\\.es-shape-'+name);
    assert.ok(shape);
    assert.equal(shape,clip('\\.es-avatar--'+name));
  }
});

test('all public flag selectors have the mandatory es- prefix',()=>{
  const src=fileURLToPath(new URL('../Src/Scss',import.meta.url));
  const css=compileString('@use "EnderStyle";',{loadPaths:[src]}).css;
  assert.match(css,/\.es-flag-fr\.es-flag--square/);
  assert.match(css,/\.es-flag--rounded\b/);
  assert.doesNotMatch(css,/(?:^|[\s,>])\.(?:flags?|flag-[a-z0-9-]+|square)\b/m);
  assert.equal(new Set([...css.matchAll(/\.es-flag-([a-z0-9-]+)(?=\s*\{)/g)].map(m=>m[1]).filter(x=>!x.startsWith('-'))).size,278);
});
