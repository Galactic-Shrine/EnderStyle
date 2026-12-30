import {fixture} from '../Tests/browser-fixture.mjs';
import {measureIconClipping} from './icon-clipping.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
// Render each authored SVG with a padded viewBox, then measure ink outside the
// normal 24-unit canvas. Merely touching an edge inside the canvas is not clipping.
const out=resolve(process.argv[2]??'Historique/Recettes-PostAlpha2/Audit-Rognage');
await mkdir(out,{recursive:true});
const outline=JSON.parse(await readFile(new URL('../Src/Icons/catalogue.json',import.meta.url),'utf8'));
const solid=JSON.parse(await readFile(new URL('../Src/Icons/solid.json',import.meta.url),'utf8'));
const assets=Object.entries(outline).flatMap(([name,paths])=>[{name,paths,style:'outline'},{name:name+'-solid',paths:solid[name],style:'solid'}]);
const f=await fixture();try{
 const page=await f.browser.newPage({viewport:{width:1250,height:950}});
 const {results:result,boundsAll}=await measureIconClipping(page,assets);
 await writeFile(join(out,'clipping.json'),JSON.stringify({assets:assets.length,clipped:result.length,method:'alpha >= 128 at 4px per SVG unit; count outside 0..24 viewBox',results:result,boundsAll},null,2)+'\n');
 console.log(JSON.stringify({assets:assets.length,clipped:result.length,over1Percent:result.filter(r=>r.ratio>=.01).length,top:result.slice(0,25)},null,2));
 // Comparison sheets: nominal clipping versus full path with the box indicated.
 for(let start=0;start<Math.min(50,result.length);start+=25){
 const batch=result.slice(start,start+25).map(r=>({...r,paths:assets.find(a=>a.name===r.name).paths}));
 await page.evaluate(batch=>{
  const root=document.createElement('main');root.id='clipping-sheet';Object.assign(root.style,{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:'8px',padding:'12px',background:'#f4f1f7',color:'#21152f',font:'13px Arial'});
  for(const row of batch){
   const card=document.createElement('article');Object.assign(card.style,{padding:'9px',border:'1px solid #c7bed1',borderRadius:'6px',textAlign:'center',overflowWrap:'anywhere'});
   const g=row.style==='outline'?'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"':'fill="currentColor" fill-rule="evenodd"';
   const shapes='<g '+g+'>'+row.paths.map(d=>'<path d="'+d+'"/>').join('')+'</g>';
   const pair=document.createElement('div');pair.style.cssText='display:flex;justify-content:center;align-items:center;gap:8px;margin:6px;';pair.innerHTML='<svg width="48" height="48" viewBox="0 0 24 24">'+shapes+'</svg><svg width="72" height="72" viewBox="-6 -6 36 36"><rect width="24" height="24" fill="none" stroke="#dc5040" stroke-width=".35" stroke-dasharray="1 1"/>'+shapes+'</svg>';
   const title=document.createElement('strong');title.textContent=row.name;const info=document.createElement('div');info.textContent=(row.ratio*100).toFixed(2)+' % hors cadre';card.append(title,pair,info);root.append(card);
  }document.body.replaceChildren(root);
 },batch);
 await page.locator('#clipping-sheet').screenshot({path:join(out,'clipping-'+String(start/25+1).padStart(2,'0')+'.png')});
 }
}finally{await f.close();}
