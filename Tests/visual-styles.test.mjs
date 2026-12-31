import {test} from 'node:test';
import {compileString} from 'sass';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../Src/Scss/',import.meta.url));
test('visual style and palette Sass options compile with independent theme overrides',()=>{
 const css=compileString(`@use "EnderStyle" with (
    $config-visual-default-style: "3d",
    $config-visual-3d-shadow: (inset 0 1px 0 white, 0 4px 3px black),
    $config-theme-light-overrides: (Accent: #123456, On-Accent: white),
    $config-theme-dark-overrides: (Success: #abcdef),
    $config-theme-ender-overrides: (Accent: #654321)
 );`,{loadPaths:[root],style:'expanded',fatalDeprecations:['import','global-builtin']}).css;
 assert.match(css,/:where\(:root\)\s*\{[^}]*--es-visual-shadow:\s*inset 0 1px 0 white, 0 4px 3px black/s);
 assert.match(css,/:root, \[data-es-theme=light\], \[data-es-theme=auto\]\s*\{[^}]*--Es-Theme-Accent: #123456/s);
 const ender=css.match(/\[data-es-theme=ender\]\s*\{([^}]+)\}/s)[1];
 assert.match(ender,/--Es-Theme-Accent: #654321/);assert.doesNotMatch(ender,/#abcdef/);
 assert.throws(()=>compileString('@use "EnderStyle" with ($config-theme-light-overrides: (Unknown-Token: red));',{loadPaths:[root]}),/Unknown EnderStyle theme token/);
});
