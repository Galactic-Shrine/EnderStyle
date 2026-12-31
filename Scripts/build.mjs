import { createHash } from 'node:crypto';
import { compile } from 'sass';
import { minify } from 'terser';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { basename, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'Dist/Css');
await mkdir(output, { recursive: true });

for (const name of ['EnderStyle', 'EnderStyle-Construction', 'EnderStyle-ShrineSans']) {
  for (const [style, suffix] of [['expanded', ''], ['compressed', '.min']]) {
    const target = resolve(output, name + suffix + '.css');
    const result = compile(resolve(root, 'Src', 'Scss', name + '.scss'), {
      style, sourceMap: true, sourceMapIncludeSources: true,
      fatalDeprecations: ['import', 'global-builtin']
    });
    const map = result.sourceMap;
    map.file = basename(target);
    map.sources = map.sources.map((url) => relative(dirname(target), fileURLToPath(url)).replaceAll('\\', '/'));
    await writeFile(target + '.map', JSON.stringify(map) + '\n');
    await writeFile(target, result.css + '\n/*# sourceMappingURL=' + basename(target) + '.map */\n');
    console.log('Built ' + relative(root, target));
  }
}
const jsOutput = resolve(root, 'Dist/Js');
await mkdir(jsOutput, { recursive: true });
const moduleNames = ['Theme', 'Navigation', 'Dialog', 'Tabs', 'Status', 'Dropdown', 'Navbar', 'Drawer', 'Range', 'Syntax', 'Table', 'Spoiler', 'Overlay', 'Carousel', 'Toast', 'Accordion', 'Stepper', 'SelectSearch', 'Dropzone', 'DateRange', 'Chip', 'Password', 'ScrollSpy', 'Quantity', 'Duration', 'SplitPane', 'Filter', 'BulkSelect', 'Clipboard', 'ValidationSummary', 'InlineEdit','ContextMenu','CommandPalette','Reorder','ColorPicker','TransferList','TextField','ScrollRegion','ImageCompare','Lightbox','Repeater','SearchField','Conditional','FileField','Calendar','TagInput','Kanban','Interval','PageList','Toggler','NavOverflow','Combobox','DatePicker'];
const modules = await Promise.all(moduleNames.map(name => readFile(resolve(root, 'Src/Js', name + '.js'), 'utf8')));
const header = modules[0].match(/^\/\*![\s\S]*?\*\//)?.[0];
if (!header) throw new Error('JavaScript license banner missing.');
const bundleHeader = header.replace('EnderStyle v1.0.0 Theme', 'EnderStyle v1.0.0 JavaScript');
const withoutHeader = source => source.replace(/^\/\*![\s\S]*?\*\/\s*/, '');
// Both formats use the same guarded browser implementations. ES modules expose
// their public API, and can be loaded independently without the classic bundle.
const moduleOutput = resolve(jsOutput, 'Modules');
await mkdir(moduleOutput,{recursive:true});
const methods = {Theme:['set','init'], Status:['announce','initDismiss','initShow','initAnnounce'], Syntax:['tokenize','highlight','register'], Overlay:['initTooltip','initPopover'], Toast:['init','show','close'], Toggler:['init','toggle','refresh']};
for (const [i,name] of moduleNames.entries()) {
  const api = 'globalThis.EnderStyle.' + name.toLowerCase();
  const exports = (methods[name] ?? ['init']).map(key => 'export const ' + key + ' = Api.' + key + ';').join('\n');
  await writeFile(resolve(moduleOutput,name+'.mjs'),modules[i]+'\n;\nconst Api = '+api+';\nexport default Api;\n'+exports+'\n');
}
await writeFile(resolve(moduleOutput,'EnderStyle.mjs'),bundleHeader+'\n'+moduleNames.map(name=>`export { default as ${name} } from './${name}.mjs';`).join('\n')+'\n');
console.log('Built '+moduleNames.length+' independent ES modules and aggregate entrypoint');
const bundle = bundleHeader+'\n'+modules.map(withoutHeader).join('\n;\n') + '\n';
await writeFile(resolve(jsOutput, 'EnderStyle.js'), bundle);
const compact = await minify(bundle, { ecma: 2020, compress: true, mangle: true, format: { comments: /^!/ } });
if (!compact.code) throw new Error('Empty minified JavaScript');
await writeFile(resolve(jsOutput, 'EnderStyle.min.js'), compact.code + '\n');
console.log('Built Dist/Js/EnderStyle.min.js');
console.log('Built Dist/Js/EnderStyle.js');const iconSource = JSON.parse(await readFile(resolve(root, 'Src/Icons/catalogue.json'), 'utf8'));
const solidSource = JSON.parse((await readFile(resolve(root, 'Src/Icons/solid.json'), 'utf8')).replace(/^\uFEFF/,''));
if (Object.keys(iconSource).sort().join('|') !== Object.keys(solidSource).sort().join('|')) throw new Error('Unpaired icons');
const iconOutput = resolve(root, 'Dist/Images/Icons');
await mkdir(iconOutput, {recursive:true});
const symbols=[];
for (const name of Object.keys(iconSource).sort()) {
  const paths=iconSource[name];
  if (!/^[a-z][a-z0-9-]+$/.test(name) || !Array.isArray(paths) || !paths.length ||
    paths.some(d=>typeof d!=='string'||!/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9., +\-]+$/.test(d))) throw new Error('Invalid SVG entry '+name);
  const shapes=paths.map(d=>'<path d="'+d+'"/>').join('');
  const group='<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shapes+'</g>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+group+'</svg>\n';
  await writeFile(resolve(iconOutput,name+'.svg'),svg);
  symbols.push('<symbol id="es-'+name+'" viewBox="0 0 24 24">'+group+'</symbol>');
  const solid=solidSource[name];
  if (!Array.isArray(solid)||!solid.length||solid.some(d=>typeof d!=='string'||!/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9., +\-]+$/.test(d))) throw new Error('Invalid solid SVG '+name);
  const filled='<g fill="currentColor" fill-rule="evenodd">'+solid.map(d=>'<path d="'+d+'"/>').join('')+'</g>';
  await writeFile(resolve(iconOutput,name+'-solid.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+filled+'</svg>\n');
  symbols.push('<symbol id="es-'+name+'-solid" viewBox="0 0 24 24">'+filled+'</symbol>');
}
await writeFile(resolve(iconOutput,'EnderStyle.svg'),'<svg xmlns="http://www.w3.org/2000/svg">\n'+symbols.join('\n')+'\n</svg>\n');
console.log('Built '+symbols.length+' icons and SVG sprite');

// Original Ender identity icons: distinct from the ordinary pictogram count.
const ender = JSON.parse((await readFile(resolve(root,'Src/Icons/Brands/Ender.json'),'utf8')).replace(/^\uFEFF/,''));
const brandOutput=resolve(root,'Dist/Images/Brands');await mkdir(brandOutput,{recursive:true});
for(const [kind,suffix] of [['outline',''],['solid','-solid']]){
  const paths=ender[kind];if(!Array.isArray(paths)||!paths.length||paths.some(d=>typeof d!=='string'||!/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9., +\-]+$/.test(d)))throw new Error('Invalid Ender brand '+kind);
  const attrs=kind==='outline'?'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"':'fill="currentColor" fill-rule="evenodd"';
  await writeFile(resolve(brandOutput,'ender'+suffix+'.svg'),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g '+attrs+'>'+paths.map(d=>'<path d="'+d+'"/>').join('')+'</g></svg>\n');
}

const brands=JSON.parse(await readFile(resolve(root,'Src/Icons/Brands/catalogue.json'),'utf8'));
const brandNames=new Set(['ender','ender-solid']);
for(const brand of brands.assets){
  if(!/^[a-z][a-z0-9-]+$/.test(brand.slug)||brandNames.has(brand.slug))throw new Error('Invalid brand name');
  brandNames.add(brand.slug);
  const file=brand.slug+'.svg';const bytes=await readFile(resolve(root,'Src/Icons/Brands/Originals',file));
  if(createHash('sha256').update(bytes).digest('hex')!==brand.sha256)throw new Error('Brand origin hash differs: '+brand.slug);
  await writeFile(resolve(brandOutput,file),bytes);
}
await writeFile(resolve(brandOutput,'NOTICE.txt'),await readFile(resolve(root,'Src/Icons/Brands/NOTICE.txt')));
console.log('Brand assets: '+brandNames.size+' SVG, independent from ordinary icons');

const flatSource=resolve(root,'Src/Icons/Brands/Flat'),flatOutput=resolve(brandOutput,'Flat');await mkdir(flatOutput,{recursive:true});
const flatRecords=JSON.parse(await readFile(resolve(flatSource,'manifest.json'),'utf8'));
for(const brand of flatRecords){if(!/^[a-z][a-z0-9-]+-flat\.svg$/.test(brand.file))throw new Error('Invalid flat brand filename');const data=await readFile(resolve(flatSource,brand.file));if(createHash('sha256').update(data).digest('hex')!==brand.sha256)throw new Error('Flat brand hash differs: '+brand.file);await writeFile(resolve(flatOutput,brand.file),data);}
await writeFile(resolve(flatOutput,'NOTICE.txt'),await readFile(resolve(flatSource,'NOTICE.txt')));
console.log('Flat brand assets: '+flatRecords.length+' SVG separate from originals');
