import {fixture} from '../Tests/browser-fixture.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

// A real Chromium rendering of both variants at 16, 24 and 48 px, on theme surfaces.
// Usage: node Scripts/audit-icones.mjs <output-directory> [--names=key,search] [--themes=dark,light,ender]
const args=process.argv.slice(2);
if(!args[0]||args[0].startsWith('--'))throw new Error('Specify an output directory.');
const out=resolve(args[0]);
const root=fileURLToPath(new URL('../',import.meta.url));
const categories=JSON.parse(await readFile(join(root,'Src/Icons/categories.json'),'utf8'));
const all=categories.flatMap(c=>c.icons.map(name=>({name,category:c.label})));
const filter=args.find(a=>a.startsWith('--names='))?.slice(8).split(',');
const names=filter?filter.map(name=>{const x=all.find(c=>c.name===name);if(!x)throw new Error('Unknown icon: '+name);return x;}):all;
const themes=(args.find(a=>a.startsWith('--themes='))?.slice(9)||'dark,light').split(',');
if(themes.some(t=>!['dark','light','ender'].includes(t)))throw new Error('Invalid audit theme');
await mkdir(out,{recursive:true});
const f=await fixture();
const result=[];
try{
 const p=await f.browser.newPage({viewport:{width:1250,height:950}});
 for(const theme of themes){for(let start=0;start<names.length;start+=25){
  const batch=names.slice(start,start+25);
  await p.goto(f.url.replace('index.html','icons.html'));
  await p.evaluate(({theme,batch})=>{
   document.documentElement.setAttribute('data-es-theme',theme);
   const main=document.createElement('main');main.id='audit-sheet';
   Object.assign(main.style,{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:'10px',padding:'20px',background:'var(--Es-Theme-Surface)',color:'var(--Es-Theme-Text)',font:'14px Arial'});
   for(const {name,category} of batch){
    const source=[...document.querySelectorAll('[data-icon-name]')].find(e=>e.dataset.iconName===name);
    if(!source)throw new Error('Missing gallery card '+name);
    const svgs=[...source.querySelectorAll('svg')];if(svgs.length<2)throw new Error('Missing variants '+name);
    const card=document.createElement('article');Object.assign(card.style,{border:'1px solid var(--Es-Theme-Border)',borderRadius:'8px',padding:'10px',textAlign:'center',background:'var(--Es-Theme-Panel)'});
    const label=document.createElement('strong');label.textContent=name;card.append(label);
    const small=document.createElement('small');small.textContent=category;small.style.display='block';small.style.color='var(--Es-Theme-Muted)';card.append(small);
    for(const size of [48,24,16]){const row=document.createElement('div');Object.assign(row.style,{display:'flex',justifyContent:'center',gap:'12px',padding:'5px',color:'var(--Es-Theme-Accent)'});
     for(const original of svgs){const svg=original.cloneNode(true);Object.assign(svg.style,{width:size+'px',height:size+'px',display:'block',flex:'none'});row.append(svg);}card.append(row);
    }main.append(card);
   }document.body.replaceChildren(main);
  },{theme,batch});
  await p.evaluate(()=>document.fonts.ready);
  const filename=`icones-${theme}-${String(start/25+1).padStart(2,'0')}.png`;
  await p.locator('#audit-sheet').screenshot({path:join(out,filename)});
  result.push({theme,filename,names:batch.map(x=>x.name)});
 }}
 await writeFile(join(out,'audit.json'),JSON.stringify({concepts:names.length,variants:names.length*2,dimensions:[16,24,48],sheets:result},null,2)+'\n');
 console.log(`${names.length} concepts, ${result.length} planches à examiner visuellement.`);
}finally{await f.close();}
