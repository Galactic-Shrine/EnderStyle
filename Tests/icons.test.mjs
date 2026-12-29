import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
const source=JSON.parse(await readFile(new URL('../Src/Icons/catalogue.json',import.meta.url),'utf8'));
test('every original icon is generated as an individual SVG and a named symbol',async()=>{
 const folder=new URL('../Dist/Images/Icons/',import.meta.url);
 const names=await readdir(folder);assert.equal(names.length,Object.keys(source).length+1);
 const sprite=await readFile(new URL('EnderStyle.svg',folder),'utf8');
 for(const [name,paths] of Object.entries(source)){
  const icon=await readFile(new URL(name+'.svg',folder),'utf8');assert.match(icon,/viewBox="0 0 24 24"/);assert.match(icon,/stroke="currentColor"/);assert.ok(sprite.includes('id="es-'+name+'"'));
  for(const d of paths)assert.ok(icon.includes('d="'+d+'"'));
  assert.doesNotMatch(icon,/<script|<foreignObject|onload=|href=/i);
 }
});
