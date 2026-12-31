import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const languages=['','en','es','pt','it','ja','de'];
const path=(kind,lang)=>new URL('../'+kind+(lang?'.'+lang:'')+'.md',import.meta.url);
test('all public changelog translations preserve version order, sections and numeric data',async()=>{
 const source=await readFile(path('CHANGELOG',''),'utf8'),lines=source.split('\n');
 const versions=lines.filter(x=>/^## \[/.test(x)).map(x=>x.match(/\[(.*?)\]/)?.[1]);
 const bullets=lines.filter(x=>x.startsWith('- '));
 const sections=lines.filter(x=>x.startsWith('### ')).length;
 const numbers=s=>(s.match(/\d{1,3}(?:[ ,.\u00a0\u202f]\d{3})+|\d+(?:[.,]\d+)*/g)||[]).map(n=>/^\d{1,3}(?:[ ,.\u00a0\u202f]\d{3})+$/.test(n)?n.replace(/[ ,.\u00a0\u202f]/g,""):n);
 for(const lang of languages){
  const readme=await readFile(path('README',lang),'utf8');
  assert.match(readme,/EnderStyle/);
  const text=await readFile(path('CHANGELOG',lang),'utf8'),translated=text.split('\n');
  assert.deepEqual(translated.filter(x=>/^## \[/.test(x)).map(x=>x.match(/\[(.*?)\]/)?.[1]),versions,lang);
  assert.equal(translated.filter(x=>x.startsWith('### ')).length,sections,lang);
  const entries=translated.filter(x=>x.startsWith('- '));
  assert.equal(entries.length,bullets.length,lang);
  for(let i=0;i<bullets.length;i++){const actual=numbers(entries[i]);for(const n of numbers(bullets[i])){const index=actual.indexOf(n);assert.ok(index>=0,lang+' '+(i+1)+' missing '+n);actual.splice(index,1);}}
 }
 const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
 assert.ok(versions.includes(pkg.version));
 assert.ok(pkg.files.includes('CHANGELOG*.md')&&pkg.files.includes('README*.md'));
});

test('the generated documentation outline keeps the canonical native ScrollSpy integration',async()=>{
 const source=await readFile(new URL('../Src/Js/Documentation/EnderDocToc.js',import.meta.url));
 const generated=await readFile(new URL('../Demo/Assets/documentation.js',import.meta.url));
 assert.deepEqual(generated,source,'regenerate from the canonical documentation source, not a stale copy');
 assert.match(source.toString('utf8'),/EnderStyle\.scrollspy\.init\(Toc\)/);
});
