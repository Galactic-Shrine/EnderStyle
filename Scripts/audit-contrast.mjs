// Diagnostic audit of solid-background text in the current local documentation.
// This is not a full WCAG certification: gradients, imagery, filters, disabled
// controls and complex compositing are reported as omitted, not assumed valid.
import {chromium} from 'playwright';
import {readdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const base='http://127.0.0.1:8123/';
const pages=(await readdir(fileURLToPath(new URL('../Site/Public/',import.meta.url)))).filter(f=>f.endsWith('.html')).sort();
const output=process.argv[2];
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})});
const findings=[];let tested=0,total=0,skipped=0;
try{
 const p=await browser.newPage({viewport:{width:1440,height:950},reducedMotion:'reduce'});
 await p.goto(base+'index.html');
 for(const theme of ['light','dark','ender']){
  // Dedicated isolated Playwright context, never the user's browser profile.
  await p.evaluate(t=>localStorage.setItem('enderstyle.demo.theme.v1',t),theme);
  for(const page of pages){
   await p.goto(base+page);await p.evaluate(async t=>{document.documentElement.dataset.esTheme=t;await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},theme);
   const data=await p.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),cache=new Map(),styles=new Map();
    const style=e=>{if(!styles.has(e))styles.set(e,getComputedStyle(e));return styles.get(e);};
    const rgba=v=>{if(cache.has(v))return cache.get(v);ctx.clearRect(0,0,1,1);ctx.fillStyle=v;ctx.fillRect(0,0,1,1);const [r,g,b,a]=ctx.getImageData(0,0,1,1).data,out=[r,g,b,a/255];cache.set(v,out);return out;};
    const over=(f,b)=>{const a=f[3]+b[3]*(1-f[3]);if(!a)return [0,0,0,0];return [0,1,2].map(i=>(f[i]*f[3]+b[i]*b[3]*(1-f[3]))/a).concat(a);};
    const lum=v=>v.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
    const root=document.querySelector('main');if(!root)return {count:0,skipped:0,findings:[]};let count=0,skip=0;const out=[],seen=new Set(),walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    for(let n=walker.nextNode();n;n=walker.nextNode()){
     const e=n.parentElement,text=n.textContent.trim();if(!text||!e||!/[\p{L}\p{N}]/u.test(text)||e.closest('script,style,svg,[hidden],[inert],[aria-hidden=true],:disabled,[aria-disabled=true],.es-visually-hidden,.es-sr-only'))continue;
     const s=style(e);if(!e.getClientRects().length||s.visibility!=='visible'||s.fontSize==='0px')continue;
     const range=document.createRange();range.selectNodeContents(n);if(![...range.getClientRects()].some(r=>r.width>1&&r.height>1))continue;
     let bg=[0,0,0,0],unknown=false;
     for(let a=e;a;a=a.parentElement){const cs=style(a);if(+cs.opacity<.999||cs.filter!=='none'||cs.mixBlendMode!=='normal'){unknown=true;break;}if(cs.backgroundImage!=='none'&&bg[3]<.999){unknown=true;break;}bg=over(bg,rgba(cs.backgroundColor));if(bg[3]>=.999)break;}
     if(unknown||bg[3]<.999){skip++;continue;}const fg=over(rgba(s.color),bg),r=ratio(fg,bg),size=parseFloat(s.fontSize),weight=parseFloat(s.fontWeight),threshold=size>=24||size>=18.67&&weight>=700?3:4.5;count++;if(r+0.02>=threshold)continue;
     const selector=e.tagName+'.'+String(e.className).slice(0,110),section=e.closest('[data-doc-preview]')?.dataset.docPreview||e.closest('section')?.id||'page';const key=[section,selector,s.color,bg.join(','),threshold].join('|');if(seen.has(key))continue;seen.add(key);out.push({section,selector,text:text.slice(0,70),foreground:s.color,background:bg.slice(0,3).map(Math.round),ratio:Math.round(r*100)/100,threshold});
    }return {count,skipped:skip,findings:out};
   });tested++;total+=data.count;skipped+=data.skipped;findings.push(...data.findings.map(x=>({theme,page,...x})));if(tested%50===0)console.log(tested,'/',pages.length*3,'views',findings.length,'candidates');
  }
 }
 const result={tested,total,skipped,findings};if(output)await writeFile(output,JSON.stringify(result,null,2));console.log('Views',tested,'solid-background text nodes',total,'complex/omitted',skipped,'candidates',findings.length);console.log(JSON.stringify(findings.slice(0,100),null,2));
}finally{await browser.close();}
