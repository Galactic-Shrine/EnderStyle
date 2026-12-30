// Raster audit of authored pictograms beyond their nominal 24-unit viewBox.
export async function measureIconClipping(page,assets){
 return page.evaluate(async assets=>{
  const canvas=document.createElement('canvas'),scale=4,pad=6,dim=(24+2*pad)*scale;canvas.width=canvas.height=dim;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});const list=[],boundsAll={};
  for(const {name,paths,style} of assets){
   const group=style==='outline'?'fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"':'fill="#000" fill-rule="evenodd"';
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 36 36"><g '+group+'>'+paths.map(d=>'<path d="'+d+'"/>').join('')+'</g></svg>';
   const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));const img=new Image();img.src=url;await img.decode();
   ctx.clearRect(0,0,dim,dim);ctx.drawImage(img,0,0,dim,dim);URL.revokeObjectURL(url);
   const pixels=ctx.getImageData(0,0,dim,dim).data;
   let area=0,clipped=0,minX=dim,minY=dim,maxX=-1,maxY=-1;
   for(let y=0;y<dim;y++)for(let x=0;x<dim;x++){
    if(pixels[(y*dim+x)*4+3]<128)continue;area++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
    if(x<pad*scale||y<pad*scale||x>=(pad+24)*scale||y>=(pad+24)*scale)clipped++;
   }
   const bounds=[minX/scale-pad,minY/scale-pad,(maxX+1)/scale-pad,(maxY+1)/scale-pad];boundsAll[name]=bounds;
   if(clipped)list.push({name,style,area:area/scale**2,clipped:clipped/scale**2,ratio:+(clipped/area).toFixed(5),bounds});
  }
  return {results:list.sort((a,b)=>b.ratio-a.ratio||b.clipped-a.clipped),boundsAll};
 },assets);
}
