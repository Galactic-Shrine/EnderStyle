import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile, compileString } from 'sass';

const root = fileURLToPath(new URL('../', import.meta.url));
const main = resolve(root, 'Dist/Css/EnderStyle.css');
const css = await readFile(main, 'utf8');

test('both Sass entrypoints compile without legacy global imports', () => {
  for (const name of ['EnderStyle', 'EnderStyle-Construction', 'EnderStyle-ShrineSans'])
    assert.ok(compile(resolve(root, 'Src', 'Scss', name + '.scss'), {
      fatalDeprecations: ['import', 'global-builtin']
    }).css.length > 1000);
});
test('existing color variables and legacy styles are preserved', () => {
  assert.match(css, /--Es-Color-Purple:\s*#6f42c1/i);
  assert.match(css, /\.GsMember\b/);
  assert.match(css, /\.spolier:hover/);
  assert.match(css, /\.es-flag-fr\b/);
});
test('Shrine Sans is optional, with eight styles and licensed assets', async () => {
  assert.doesNotMatch(css, /@font-face|ShrineSans.*\.woff2/);
  assert.match(css, /--Es-Font-Family:\s*system-ui/);
  const optional = await readFile(resolve(root, 'Dist/Css/EnderStyle-ShrineSans.css'), 'utf8');
  assert.match(optional, /--Es-Font-Family:\s*"Shrine Sans"/);
  await access(resolve(root, 'Dist/Fonts/ShrineSans/LICENSE.txt'));
  const fonts = [...optional.matchAll(/url\(["']?(\.\.\/Fonts\/[^"')]+\.woff2)["']?\)/g)];
  assert.equal(fonts.length, 8);
  for (const [, url] of fonts) await access(resolve(dirname(main), url));
});
test('all generated flag URL assets resolve from Dist/Css', async () => {
  const flags = [...css.matchAll(/url\(["']?(\.\.\/Images\/Flags\/[^"')]+\.svg)["']?\)/g)];
  assert.ok(flags.length >= 400, 'expected existing flag catalog');
  for (const [, url] of flags) await access(resolve(dirname(main), url));
});
test('source maps are relocatable, minified CSS retains license banner', async () => {
  for (const name of ['EnderStyle', 'EnderStyle-Construction', 'EnderStyle-ShrineSans']) {
    for (const suffix of ['', '.min']) {
      const css = await readFile(resolve(root, 'Dist/Css', name + suffix + '.css'), 'utf8');
      const body=css.replace(/^﻿/,'').replace(/^@charset "UTF-8";\s*/,'');
      assert.match(body, /^\/\*!/);
      assert.match(body.slice(0,body.indexOf('*/')), /\[EN\]/);
      assert.match(body.slice(0,body.indexOf('*/')), /\[FR\]/);
      assert.equal((css.match(/EnderStyle v/g)||[]).length,1);
    }
    const map = JSON.parse(await readFile(resolve(root, 'Dist/Css', name + '.css.map'), 'utf8'));
    for (const source of map.sources) {
      assert.ok(source.startsWith('../../Src/Scss/'));
      await access(resolve(root, 'Dist/Css', source));
    }
  }
});
test('SCSS font stack is configurable without a font download', () => {
  const result = compileString('@use "EnderStyle" with ($config-font-family: (Georgia, serif));', {loadPaths:[resolve(root,'Src/Scss')]}).css;
  assert.match(result,/--Es-Font-Family:\s*Georgia, serif/);
  assert.match(result,/font-family:\s*var\(--Es-Font-Family\)/);
  assert.doesNotMatch(result, /@font-face/);
});
