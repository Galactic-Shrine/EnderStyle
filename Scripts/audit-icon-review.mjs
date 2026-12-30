import {fixture} from '../Tests/browser-fixture.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
// Full visual QA sheets of the actual individual SVGs, not just the sprite.
// Each card shows both variants at 48, 24 and 16 px on light, dark and Ender surfaces.
const root=fileURLToPath(new URL('../',import.meta.url));
const out=resolve(process.argv[2]??'Historique/Recettes-PostAlpha2/Revue-Icones-30Dec');
await mkdir(out,{recursive:true});
const categories=JSON.parse(await readFile(join(root,'Src/Icons/categories.json'),'utf8'));
const all=categories.flatMap(c=>c.icons.map(name=>({name,category:c.id,label:c.label})));
const filter=process.argv.find(arg=>arg.startsWith('--names='))?.slice(8).split(',');
const records=filter?filter.map(name=>{const rec=all.find(r=>r.name===name);if(!rec)throw new Error('Unknown icon: '+name);return rec;}):all;
const strip=svg=>svg.replace(/^\s*<\?xml[^?]*\?>\s*/,'').trim();
for(const rec of records)rec.svgs=await Promise.all(['','-solid'].map(async suffix=>strip(await readFile(join(root,'Dist/Images/Icons',rec.name+suffix+'.svg'),'utf8'))));
const css=await readFile(join(root,'Dist/Css/EnderStyle.css'),'utf8');
const f=await fixture();const manifest=[];
try{
 const p=await f.browser.newPage({viewport:{width:1250,height:1700},deviceScaleFactor:1});
 await p.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style><style>body{margin:0!important;background:#fff!important}#review{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;padding:8px;font:12px Arial,sans-serif;background:#d9dce1;color:#15161a}.card{border:1px solid #aeb2b8;border-radius:4px;overflow:hidden;background:white;min-width:0}.label{padding:3px 4px;height:29px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:13px}.label small{display:block;color:#444;font:10px Arial,sans-serif}.samples{display:flex;align-items:center;justify-content:center;gap:4px;background:var(--Es-Theme-Surface);color:var(--Es-Theme-Text);height:51px}.samples svg{display:block;flex:none}.samples svg[data-size="48"]{width:48px;height:48px}.samples svg[data-size="24"]{width:24px;height:24px}.samples svg[data-size="16"]{width:16px;height:16px}</style><main id="review"></main>');
 for(let start=0;start<records.length;start+=40){
  const batch=records.slice(start,start+40);
  await p.evaluate(batch=>{
   const main=document.querySelector('#review');main.replaceChildren();
   for(const rec of batch){
    const card=document.createElement('article');card.className='card';const label=document.createElement('div');label.className='label';const name=document.createElement('strong');name.textContent=rec.name;const category=document.createElement('small');category.textContent=rec.label;label.append(name,category);card.append(label);
    for(const theme of ['light','dark','ender']){const row=document.createElement('div');row.className='samples';row.dataset.esTheme=theme;
     for(const size of [48,24,16])for(const src of rec.svgs){const wrapper=document.createElement('template');wrapper.innerHTML=src;const svg=wrapper.content.querySelector('svg');if(!svg)throw new Error('Bad SVG '+rec.name);svg.dataset.size=size;row.append(svg);}
     card.append(row);
    }main.append(card);
   }
  },batch);
  const filename='review-'+String(start/40+1).padStart(2,'0')+'.png';
  await p.locator('#review').screenshot({path:join(out,filename)});
  manifest.push({filename,first:start+1,last:start+batch.length,names:batch.map(r=>({name:r.name,category:r.category}))});
 }
 await writeFile(join(out,'manifest.json'),JSON.stringify({motifs:records.length,assets:records.length*2,themes:['light','dark','ender'],sizes:[48,24,16],sheets:manifest},null,2)+'\n');
 console.log('Revue: '+records.length+' motifs, '+manifest.length+' planches.');
}finally{await f.close();}
