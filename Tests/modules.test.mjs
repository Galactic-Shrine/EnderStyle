import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const names=['Theme','Navigation','Dialog','Tabs','Status','Dropdown','Navbar','Drawer','Range','Syntax','Table','Spoiler','Overlay','Carousel','Toast','Accordion','Stepper','SelectSearch','Dropzone','DateRange', 'Chip', 'Password', 'ScrollSpy', 'Quantity', 'Duration', 'SplitPane', 'Filter', 'BulkSelect', 'Clipboard', 'ValidationSummary', 'InlineEdit','ContextMenu','CommandPalette','Reorder','ColorPicker','TransferList','TextField','ScrollRegion','ImageCompare','Lightbox','Repeater','SearchField','Conditional','FileField','Calendar','TagInput','Kanban','Interval','PageList','Toggler','NavOverflow','Combobox','DatePicker'];
test('ES distributions use exact same guarded sources as unchanged classic bundle',async()=>{
 const sources=await Promise.all(names.map(n=>readFile(new URL('../Src/Js/'+n+'.js',import.meta.url),'utf8')));
 const header=sources[0].match(/^\/\*![\s\S]*?\*\//)[0].replace('v1.0.0 Theme','v1.0.0 JavaScript');
 const strip=source=>source.replace(/^\/\*![\s\S]*?\*\/\s*/,'');
 for(const source of sources)assert.match(source,/^\/\*!\n \* EnderStyle v1\.0\.0 [\s\S]*?\[EN\][\s\S]*?\[FR\]/);
 const classic=await readFile(new URL('../Dist/Js/EnderStyle.js',import.meta.url),'utf8');assert.equal(classic,header+'\n'+sources.map(strip).join('\n;\n')+'\n');
 const compact=await readFile(new URL('../Dist/Js/EnderStyle.min.js',import.meta.url),'utf8');assert.ok(compact.startsWith(header));assert.equal((compact.match(/\/\*!/g)||[]).length,1);
 const directory=new URL('../Dist/Js/Modules/',import.meta.url);assert.deepEqual((await readdir(directory)).sort(),[...names.map(n=>n+'.mjs'),'EnderStyle.mjs'].sort());
 for(const [i,n] of names.entries()){const module=await readFile(new URL(n+'.mjs',directory),'utf8');assert.ok(module.startsWith(sources[i]+'\n;\n'));assert.ok(module.includes('export default Api;'));assert.ok(module.includes('globalThis.EnderStyle.'+n.toLowerCase()));}
 const entry=await readFile(new URL('EnderStyle.mjs',directory),'utf8');assert.equal(entry,header+'\n'+names.map(n=>`export { default as ${n} } from './${n}.mjs';`).join('\n')+'\n');
});
