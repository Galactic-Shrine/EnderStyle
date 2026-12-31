// Match the preview server's single-range support for native media seeking.
export function sendMedia(req,res,bytes,type){
 if(!['video/webm','audio/wav'].includes(type))return false;
 let start=0,end=bytes.length-1;
 const range=req.headers.range;
 if(range){const m=/^bytes=(\d*)-(\d*)$/.exec(range);if(!m||(!m[1]&&!m[2]))start=bytes.length;else if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}else start=Math.max(0,bytes.length-Number(m[2]));}
 if(start>=bytes.length||start>end){res.writeHead(416,{'Content-Range':`bytes */${bytes.length}`,'Content-Length':0}).end();return true;}
 const headers={'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':end-start+1};if(range)headers['Content-Range']=`bytes ${start}-${end}/${bytes.length}`;
 res.writeHead(range?206:200,headers).end(req.method==='HEAD'?undefined:bytes.subarray(start,end+1));return true;
}
