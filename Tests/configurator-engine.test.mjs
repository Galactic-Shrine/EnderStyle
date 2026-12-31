import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as Sass from 'sass';
import {resolveSelection,buildEntry,compileSelection,buildClassic,buildModuleEntry} from '../Site/Assets/configurator/engine.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const python=process.platform==='win32'?'python':'python3';
const input=JSON.parse(execFileSync(python,['-c',`import sys,json
from pathlib import Path
sys.path.insert(0,str(Path("Site").resolve()))
import configurator
a=configurator.assets(Path.cwd())
print(json.dumps([json.loads(a["Assets/configurator/"+n]) for n in ("manifest.json","sass-sources.json","classic-sources.json")], ensure_ascii=True))`],{cwd:root,encoding:'utf8',maxBuffer:15*1024*1024}));
const [manifest,sources,classic]=input;

test('configurator covers every canonical stylesheet and JavaScript module',()=>{
    assert.equal(manifest.jsOrder.length,53);
    assert.equal(new Set(manifest.groups.flatMap(g=>g.js)).size,manifest.jsOrder.length);
    assert.equal(new Set([...manifest.coreCss,...manifest.groups.flatMap(g=>g.css)]).size,manifest.cssOrder.length);
    assert.equal(manifest.resources.flags.length,278);
    assert.ok(manifest.options.length>680);
    const all=resolveSelection(manifest);
    assert.equal(all.groups.length,manifest.groups.length);
    assert.deepEqual(all.css,manifest.cssOrder);
    assert.deepEqual(all.js,manifest.jsOrder);
    assert.equal(all.flags.length,278);
    assert.equal(all.icons.length,0);
    assert.equal(all.brands.length,0);
    assert.equal(all.fontRequested,false);
});

test('selection resolves dependencies and compiles actual subset, preserving flags and palette',()=>{
    const options={groups:['Dropdown'],flags:['fr'],style:'3d',palettes:{light:{Accent:'#123456', 'On-Accent':'#ffffff'}},jsMode:'modules'};
    const result=compileSelection(Sass,manifest,sources,options);
    assert.deepEqual(result.selection.js,['Dropdown']);
    assert.ok(result.selection.dependencies.includes('Button')&&result.selection.dependencies.includes('Form'));
    assert.match(result.css,/\.es-flag-fr\{/);
    assert.doesNotMatch(result.css,/\.es-flag-de\{/);
    assert.match(result.css,/\.es-dropdown__panel\{/);
    assert.doesNotMatch(result.css,/\.es-carousel__slides\{/);
    assert.match(result.css,/--Es-Theme-Accent:\s*#123456/);
    assert.match(result.css,/--es-visual-shadow:\s*inset/);
    assert.ok(result.sources.includes('Components/_Dropdown.scss'));
    assert.ok(!result.sources.includes('Components/_Media.scss'));
    assert.ok(result.selection.resources.includes('Dist/Images/Flags/1x1/fr.svg'));
    assert.ok(!result.selection.resources.some(path=>path.includes('/de.svg')));
    assert.match(buildModuleEntry(result.selection),/^\/\*!\n \* EnderStyle v1\.0\.0 JavaScript/);
    assert.equal(buildModuleEntry(result.selection).replace(/^\/\*![\s\S]*?\*\/\s*/,""),"export { default as Dropdown } from './Dropdown.mjs';\n");
    assert.match(buildClassic(result.selection,classic),/\.dropdown/);
});

test('complete build and optional resources maintain explicit contracts',()=>{
    const result=compileSelection(Sass,manifest,sources,{});
    assert.match(result.css,/\.es-flag-fr\{/);
    assert.match(result.css,/\.es-flag-de\{/);
    assert.match(result.css,/\.es-carousel__slides\{/);
    assert.match(result.css,/\.es-kanban__column\{/);
    const canonical=Sass.compileString('@use "EnderStyle";',{loadPaths:[fileURLToPath(new URL('../Src/Scss/',import.meta.url))],style:'compressed'}).css;
    const stripHeader=Css=>Css.replace(/^﻿?/,'').replace(/^\/\*![\s\S]*?\*\//,'').trim();
    assert.equal(stripHeader(result.css),stripHeader(canonical),'complete configuration matches the canonical distribution except its banner');

    assert.ok(result.sources.includes('Components/_DatePicker.scss'));
    const choice=resolveSelection(manifest,{groups:[],flags:false,icons:[manifest.resources.icons[0]],font:true,jsMode:'none'});
    assert.deepEqual(choice.js,[]);
    assert.ok(choice.groups.includes('Icon'));
    assert.equal(choice.icons.length,1);
    assert.equal(choice.fontRedistributable,false);
    assert.ok(choice.resources.includes('Dist/Fonts/ShrineSans/LICENSE.txt'));
    assert.ok(!choice.resources.some(path=>path.endsWith('.woff2')));
    const independent=resolveSelection(manifest,{groups:['Media'],javascript:['Toggler'],flags:false,jsMode:'modules'});
    assert.deepEqual(independent.js,['Toggler']);assert.ok(independent.groups.includes('Dialog'));assert.ok(independent.groups.includes('Media'));
    assert.throws(()=>buildEntry(manifest,{groups:['Nonexistent']}),/Unknown component/);
    assert.throws(()=>buildEntry(manifest,{options:{'config-flag-path':'"wrong"'}}),/managed Sass option/);
    assert.throws(()=>buildEntry(manifest,{options:{'config-button-radius':'; @use "forbidden"'}}),/Invalid Sass value/);
});

test('component-specific visual defaults and Sass options are real exported SCSS',()=>{
    const result=compileSelection(Sass,manifest,sources,{groups:['Card','Button'],flags:false,style:'classic',options:{'config-button-radius':'17px'},componentVisuals:{Button:{style:'3d',accent:'#006633',onAccent:'#ffffff'},Card:{style:'classic',panel:'#d2e3f4',text:'#000000'}}});
    assert.match(result.css,/border-radius:17px/);
    assert.match(result.css,/--Es-Theme-Accent: #006633|--Es-Theme-Accent:#006633/);
    assert.match(result.css,/--Es-Theme-Panel: #d2e3f4|--Es-Theme-Panel:#d2e3f4/);
    assert.match(result.scss,/VisualStyles\.three-dimensional/);assert.match(result.scss,/VisualStyles\.classic/);
    assert.match(result.scss,/:not\(\[data-es-style\]\)/);assert.match(result.scss,/@media \(forced-colors: none\)/);
    assert.throws(()=>buildEntry(manifest,{style:'flat'}),/Unknown visual family/);
    assert.throws(()=>compileSelection(Sass,manifest,sources,{componentVisuals:{Button:{style:'flat'}}}),/Unknown visual family/);
    assert.throws(()=>compileSelection(Sass,manifest,sources,{componentVisuals:{Unknown:{style:'3d'}}}),/Unknown visual component/);
    assert.throws(()=>compileSelection(Sass,manifest,sources,{componentVisuals:{Button:{accent:'red; color: red'}}}),/Invalid component color/);
    const all=compileSelection(Sass,manifest,sources,{componentVisuals:Object.fromEntries(manifest.groups.filter(g=>g.visualSelectors?.length).map(g=>[g.id,{style:'3d'}]))});assert.match(all.css,/forced-colors:\s*none/);assert.ok(all.scss.includes('.es-navbar:not'));
});


test('named custom themes are independent Sass palettes and each group maps real options',()=>{
 const base=manifest.themePalettes.light;assert.equal(Object.keys(base).length,21);assert.equal(base.Primary,'#6f42c1');
 const options=new Set(manifest.options.map(x=>x.name));for(const g of manifest.groups)assert.ok(g.sassOptions.every(x=>options.has(x)));
 assert.ok(manifest.groups.find(g=>g.id==='Button').sassOptions.includes('config-button-radius'));
 assert.ok(manifest.groups.find(g=>g.id==='Grid').sassOptions.includes('grid-columns'));
 const customThemes={'custom-ocean':{name:'Ocean',scheme:'dark',palette:{...base,Primary:'#2468ac',Secondary:'#885522',Surface:'#091221'}}};
 const result=compileSelection(Sass,manifest,sources,{customThemes,groups:['Button'],flags:false,expanded:true});
 assert.match(result.scss,/\[data-es-theme="custom-ocean"\]/);assert.match(result.css,/\[data-es-theme=custom-ocean\]\s*\{[^}]*--Es-Theme-Accent: #2468ac;[^}]*color-scheme: dark/s);
 assert.match(result.css,/--Es-Theme-Primary: #6f42c1/);assert.match(result.css,/--Es-Theme-Secondary: #885522/);
 assert.throws(()=>buildEntry(manifest,{customThemes:{'light':customThemes['custom-ocean']}}),/Invalid custom theme identifier/);
 assert.throws(()=>buildEntry(manifest,{customThemes:{'custom-test':{name:'X',scheme:'dark',palette:{Accent:'#112233'}}}}),/Incomplete custom theme palette/);
 assert.throws(()=>buildEntry(manifest,{customThemes:{'custom-test':{name:'X',scheme:'dark',palette:{...base,Primary:'red;@use'}}}}),/Invalid custom theme color/);
});


test('global coloration and component zones are configurable and exported with safe reusable Sass mixins',()=>{
 const result=compileSelection(Sass,manifest,sources,{groups:['Card','Table'],flags:false,globalTone:{tone:'primary',mode:'soft'},componentTones:{Card:{header:{tone:'danger',mode:'filled'},body:{tone:'custom',mode:'glass',color:'#235678',onColor:'#ffffff',surface:'#dceffd'}},Table:{header:{tone:'secondary',mode:'filled'}}},expanded:true});
 assert.match(result.scss,/VisualStyles\.tone\(Danger\)/);assert.match(result.scss,/VisualStyles\.tone-mode\(glass\)/);assert.match(result.scss,/\.es-card__header/);assert.match(result.scss,/\.es-table > thead > tr > \*/);assert.match(result.css,/backdrop-filter/);
 assert.throws(()=>buildEntry(manifest,{globalTone:{tone:'primary',mode:'unrecognized'}}),/Invalid coloration mode/);assert.throws(()=>buildEntry(manifest,{componentTones:{Card:{unknown:{tone:'primary',mode:'filled'}}}}),/Unknown coloration zone/);
});


test('combined style is a classic base with 3D buttons and editable component overrides',()=>{
 const result=compileSelection(Sass,manifest,sources,{groups:['Card','Button'],flags:false,style:'mixed',expanded:true});
 assert.match(result.scss,/\$visual-default-style: "classic"/);assert.match(result.scss,/VisualStyles\.three-dimensional/);assert.doesNotMatch(result.scss,/\$visual-default-style: "mixed"/);
 const edited=compileSelection(Sass,manifest,sources,{groups:['Card','Button'],flags:false,style:'mixed',componentVisuals:{Button:{style:'classic'},Card:{style:'3d'}}});assert.match(edited.scss,/VisualStyles\.classic/);assert.match(edited.scss,/VisualStyles\.three-dimensional/);
});

test('modular Sass palette generates and exports real customized shades',()=>{
    const result=compileSelection(Sass,manifest,sources,{groups:['Button'],flags:false,options:{'config-palette-colors':'("Blue": #123456, "Slate": #60758d, "Magenta": null)','config-palette-tints':'("100": 50%)','config-palette-shades':'("900": 50%)'}});
    assert.match(result.css,/--Es-Color-Blue-500:\s*rgb\(18,\s*52,\s*86\)/);
    assert.match(result.css,/--Es-Color-Blue-100:\s*rgb\(137,\s*154,\s*171\)/);
    assert.match(result.css,/--Es-Color-Blue-900:\s*rgb\(9,\s*26,\s*43\)/);
    assert.match(result.css,/--Es-Color-Slate-500:\s*rgb\(96,\s*117,\s*141\)/);
    assert.doesNotMatch(result.css,/--Es-Color-Magenta-500:/);
    assert.doesNotMatch(result.css,/--Es-Color-Blue-025:/);
    assert.ok(result.sources.includes('Configuration/Variables/_Palette.scss'));
    assert.ok(result.sources.includes('Configuration/Variables/_Button.scss'));
    assert.match(result.scss,/palette-colors/);
});
