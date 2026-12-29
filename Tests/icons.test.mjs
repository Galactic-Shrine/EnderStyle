import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const source=JSON.parse(await readFile(new URL('../Src/Icons/catalogue.json',import.meta.url),'utf8'));
const solids=JSON.parse((await readFile(new URL('../Src/Icons/solid.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
test('every original icon is generated as an individual SVG and a named symbol',async()=>{
 const folder=new URL('../Dist/Images/Icons/',import.meta.url);
 const names=await readdir(folder);assert.equal(names.length,2*Object.keys(source).length+1);assert.deepEqual(Object.keys(source).sort(),Object.keys(solids).sort());
 const sprite=await readFile(new URL('EnderStyle.svg',folder),'utf8');
 for(const [name,paths] of Object.entries(source)){
  const icon=await readFile(new URL(name+'.svg',folder),'utf8');assert.match(icon,/viewBox="0 0 24 24"/);assert.match(icon,/stroke="currentColor"/);assert.ok(sprite.includes('id="es-'+name+'"'));
  for(const d of paths)assert.ok(icon.includes('d="'+d+'"'));
  assert.doesNotMatch(icon,/<script|<foreignObject|onload=|href=/i);
  const solid=await readFile(new URL(name+'-solid.svg',folder),'utf8');assert.match(solid,/fill="currentColor" fill-rule="evenodd"/);assert.ok(sprite.includes('id="es-'+name+'-solid"'));assert.doesNotMatch(solid,/<script|<foreignObject|onload=|href=/i);for(const d of solids[name])assert.ok(solid.includes('d="'+d+'"'));
 }
});
