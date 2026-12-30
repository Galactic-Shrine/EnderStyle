import {fixture} from '../Tests/browser-fixture.mjs';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Audit binary alpha silhouettes of all authored pictograms at actual 24 px.
// Similarity suggests manual review; semantic variants are not automatically deleted.
const out=resolve(process.argv[2]??'Historique/Recettes-PostAlpha2/Audit-Icones');
await mkdir(out,{recursive:true});
const root=fileURLToPath(new URL('../',import.meta.url));
const categories=JSON.parse(await readFile(join(root,'Src/Icons/categories.json'),'utf8'));
const records=categories.flatMap(c=>c.icons.map(name=>({name,category:c.id})));
const f=await fixture();
const pop=n=>{n>>>=0;n=n-((n>>>1)&0x55555555);n=(n&0x33333333)+((n>>>2)&0x33333333);return (((n+(n>>>4))&0x0F0F0F0F)*0x01010101)>>>24;};
const score=(a,b)=>{let inter=0,union=0;for(let i=0;i<a.length;i++){inter+=pop(a[i]&b[i]);union+=pop(a[i]|b[i]);}return union?inter/union:0;};
try{
 const page=await f.browser.newPage({viewport:{width:1250,height:950}});
 await page.goto(f.url.replace('index.html','icons.html'));
 const masks=await page.evaluate(async(records)=>{
  const canvas=document.createElement('canvas'),result=[];
  canvas.width=canvas.height=24;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  for(const record of records)for(const style of ['outline','solid']){
    const name=record.name+(style==='solid'?'-solid':''),img=new Image();img.src='../Dist/Images/Icons/'+name+'.svg';await img.decode();
    ctx.clearRect(0,0,24,24);ctx.drawImage(img,0,0,24,24);const data=ctx.getImageData(0,0,24,24).data,bits=new Uint32Array(18);let area=0,minX=24,minY=24,maxX=-1,maxY=-1;
    for(let i=0;i<576;i++)if(data[i*4+3]>=110){bits[i>>>5]|=1<<(i&31);area++;const x=i%24,y=Math.floor(i/24);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
    result.push({...record,asset:name,style,bits:[...bits],area,bounds:[minX,minY,maxX,maxY]});
  }
  return result;
 },records);
 const comparisons=[],pairScores=[];
 for(const style of ['outline','solid']){
  const rows=masks.filter(x=>x.style===style);
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j];if(Math.min(a.area,b.area)/Math.max(a.area,b.area)<.83)continue;
    const similarity=score(a.bits,b.bits);if(similarity>=.83)comparisons.push({a:a.asset,b:b.asset,style,similarity:Math.round(similarity*1000)/1000,sameFamily:a.category===b.category});
  }
 }
 for(let i=0;i<masks.length;i+=2){const a=masks[i],b=masks[i+1];pairScores.push({name:a.name,category:a.category,similarity:Math.round(score(a.bits,b.bits)*1000)/1000,outlineInk:a.area,solidInk:b.area,boundsOutline:a.bounds,boundsSolid:b.bounds});}
 comparisons.sort((a,b)=>b.similarity-a.similarity||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
 pairScores.sort((a,b)=>a.similarity-b.similarity);
 const report={motifs:records.length,assets:masks.length,threshold:.83,similarity:'Jaccard index of alpha>=110 at 24px',nearMatches:comparisons,lowestPairOverlap:pairScores.slice(0,60),edgeTouches:masks.filter(x=>x.bounds.some((v,i)=>i<2?v===0:v===23)).map(x=>x.asset)};
 await writeFile(join(out,'similarity.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({motifs:records.length,assets:masks.length,near:comparisons.length,top:comparisons.slice(0,30),lowest:pairScores.slice(0,12),edgeTouches:report.edgeTouches.length},null,2));
 const show=comparisons.slice(0,50);
 for(let start=0;start<show.length;start+=25){
  await page.evaluate(({chunk,start})=>{
   const main=document.createElement('main');main.id='similarity-sheet';Object.assign(main.style,{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:'8px',padding:'12px',background:'#f4f1f7',color:'#21152f',font:'13px Arial'});
   for(const {a,b,similarity,style} of chunk){
    const card=document.createElement('article');Object.assign(card.style,{padding:'8px',border:'1px solid #c7bed1',borderRadius:'6px',textAlign:'center',minWidth:'0',overflowWrap:'anywhere'});
    const h=document.createElement('strong');h.textContent=Math.round(similarity*100)+'% · '+style;card.append(h);
    for(const size of [48,24,16]){const row=document.createElement('div');Object.assign(row.style,{display:'flex',justifyContent:'center',gap:'14px',padding:'3px'});
      for(const name of [a,b]){const img=document.createElement('img');img.src='../Dist/Images/Icons/'+name+'.svg';img.width=img.height=size;img.alt=name;row.append(img);}card.append(row);}
    const label=document.createElement('span');label.textContent=a+' / '+b;card.append(label);main.append(card);
   }document.body.replaceChildren(main);
  },{chunk:show.slice(start,start+25),start});
  await page.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())));
  await page.locator('#similarity-sheet').screenshot({path:join(out,'near-'+String(start/25+1).padStart(2,'0')+'.png')});
 }
}finally{await f.close();}
