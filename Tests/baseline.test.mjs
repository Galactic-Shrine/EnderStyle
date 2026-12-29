import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';

const root = fileURLToPath(new URL('../', import.meta.url));
const main = resolve(root, 'Dist/Css/EnderStyle.css');
const css = await readFile(main, 'utf8');

test('both Sass entrypoints compile without legacy global imports', () => {
  for (const name of ['EnderStyle', 'EnderStyle-Construction'])
    assert.ok(compile(resolve(root, 'Src', 'Scss', name + '.scss'), {
      fatalDeprecations: ['import', 'global-builtin']
    }).css.length > 1000);
});
test('existing color variables and legacy styles are preserved', () => {
  assert.match(css, /--Es-Color-Purple:\s*#6f42c1/i);
  assert.match(css, /\.GsMember\b/);
  assert.match(css, /\.spolier:hover/);
  assert.match(css, /\.flag-fr\b/);
});
test('eight Shrine Sans styles and the associated assets resolve from Dist/Css', async () => {
  const fonts = [...css.matchAll(/url\(["']?(\.\.\/Fonts\/[^"')]+\.woff2)["']?\)/g)];
  assert.equal(fonts.length, 8);
  for (const [, url] of fonts) await access(resolve(dirname(main), url));
});
test('all generated flag URL assets resolve from Dist/Css', async () => {
  const flags = [...css.matchAll(/url\(["']?(\.\.\/Images\/Flags\/[^"')]+\.svg)["']?\)/g)];
  assert.ok(flags.length >= 400, 'expected existing flag catalog');
  for (const [, url] of flags) await access(resolve(dirname(main), url));
});
test('source maps are relocatable, minified CSS retains license banner', async () => {
  for (const name of ['EnderStyle', 'EnderStyle-Construction']) {
    const min = await readFile(resolve(root, 'Dist/Css', name + '.min.css'), 'utf8');
    assert.match(min, /\/\*!/);
    const map = JSON.parse(await readFile(resolve(root, 'Dist/Css', name + '.css.map'), 'utf8'));
    for (const source of map.sources) {
      assert.ok(source.startsWith('../../Src/Scss/'));
      await access(resolve(root, 'Dist/Css', source));
    }
  }
});