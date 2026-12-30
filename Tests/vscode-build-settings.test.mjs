import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { compile } from 'sass';

const root=fileURLToPath(new URL('../',import.meta.url));
test('VS Code Live Sass configuration compiles exactly the three public entrypoints into Dist/Css',async()=>{
 const settings=JSON.parse(await readFile(resolve(root,'.vscode/settings.json'),'utf8'));
 const prefix='liveSassCompile.settings.';
 const entries=settings[prefix+'includeItems'],formats=settings[prefix+'formats'];
 const sources=(await readdir(resolve(root,'Src/Scss'),{withFileTypes:true})).filter(e=>e.isFile()&&e.name.endsWith('.scss')&&!e.name.startsWith('_')).map(e=>'/Src/Scss/'+e.name).sort();
 assert.deepEqual([...entries].sort(),sources);
 assert.deepEqual(sources,['/Src/Scss/EnderStyle-Construction.scss','/Src/Scss/EnderStyle-ShrineSans.scss','/Src/Scss/EnderStyle.scss'].sort());
 assert.deepEqual(formats.map(({format,extensionName})=>[format,extensionName]),[['expanded','.css'],['compressed','.min.css']]);
 assert.equal(settings[prefix+'generateMap'],true);
 assert.deepEqual(settings[prefix+'partialsList'],['/**/_*.s[ac]ss']);
 const temporary=await mkdtemp(join(tmpdir(),'enderstyle-vscode-'));
 const outputs=[];
 try{
  for(const entry of entries){
   assert.match(entry,/^\/Src\/Scss\/[^/]+\.scss$/);
   const source=resolve(root,entry.slice(1));
   for(const format of formats){
    assert.equal(format.savePath,'/Dist/Css');
    assert.equal(format.savePathReplacementPairs,undefined);
    const filename=basename(source,extname(source))+format.extensionName;
    const target=join(temporary,format.savePath.slice(1),filename);
    const result=compile(source,{style:format.format,sourceMap:settings[prefix+'generateMap'],fatalDeprecations:['import','global-builtin']});
    assert.ok(result.css.length>0&&result.sourceMap.sources.length>0);
    await mkdir(dirname(target),{recursive:true});
    await writeFile(target,result.css);
    outputs.push(relative(temporary,target).replaceAll('\\','/'));
    assert.equal((await readFile(target,'utf8')),result.css);
    assert.ok((await readFile(resolve(root,'Dist/Css',filename),'utf8')).length>0);
   }
  }
  assert.deepEqual(outputs.sort(),sources.flatMap(e=>formats.map(f=>'Dist/Css/'+basename(e,'.scss')+f.extensionName)).sort());
 }finally{assert.ok(resolve(temporary).startsWith(resolve(tmpdir())+sep));await rm(temporary,{recursive:true,force:true});}
});
