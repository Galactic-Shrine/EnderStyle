import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const css = await readFile(new URL('../Dist/Css/EnderStyle.css', import.meta.url), 'utf8');
test('theme tokens provide light, dark and automatic selectors', () => {
  assert.match(css, /\[data-es-theme=dark\]/);
  assert.match(css, /prefers-color-scheme: dark/);
  assert.match(css, /--Es-Theme-On-Accent/);
});
test('grid has 12 columns, responsive spans and constrained children', () => {
  assert.match(css, /repeat\(12, minmax\(0, 1fr\)\)/);
  assert.match(css, /\.es-span-md-8/);
  assert.match(css, /min-width: 48rem/);
  assert.match(css, /\.es-span-lg-12/);
});
test('button states, reduced animation and utilities generated from modules', () => {
  assert.match(css, /\.es-button:focus-visible/);
  assert.match(css, /\.es-button:disabled/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.es-p-6/);
});