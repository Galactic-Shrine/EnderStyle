// Original documentation-only media samples. No network, source music, or autoplay.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const out=fileURLToPath(new URL('../Demo/Assets/Media/',import.meta.url));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.platform==='win32'?{channel:'msedge'}:{})});
try {
 const page=await browser.newPage();
 const result=await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const c=canvas.getContext('2d');
  function draw(t){
   const gradient=c.createLinearGradient(0,0,640,360);gradient.addColorStop(0,'#161225');gradient.addColorStop(1,'#563782');c.fillStyle=gradient;c.fillRect(0,0,640,360);
   c.strokeStyle='#a78bfa';c.lineWidth=1;for(let x=0;x<=640;x+=40){c.globalAlpha=.12;c.beginPath();c.moveTo(x,0);c.lineTo(x,360);c.stroke();}for(let y=0;y<=360;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(640,y);c.stroke();}c.globalAlpha=1;
   c.strokeStyle='#ad92e7';c.lineWidth=2;c.beginPath();c.ellipse(320,180,210,95,0,0,Math.PI*2);c.stroke();
   c.fillStyle='#efe2ff';c.beginPath();c.arc(320,180,37,0,Math.PI*2);c.fill();
   const angle=t*Math.PI*2;const x=320+210*Math.cos(angle),y=180+95*Math.sin(angle);c.fillStyle='#c19afe';c.beginPath();c.arc(x,y,18,0,Math.PI*2);c.fill();
  }
  draw(0);const poster=canvas.toDataURL('image/png').split(',')[1];
  const stream=canvas.captureStream(24);if(!MediaRecorder.isTypeSupported('video/webm;codecs=vp8'))throw Error('VP8 unsupported');
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:340000});const pieces=[];recorder.ondataavailable=e=>{if(e.data.size)pieces.push(e.data);};
  const stop=new Promise(resolve=>recorder.onstop=resolve);recorder.start();const start=performance.now();
  await new Promise(resolve=>{function tick(now){const t=(now-start)/4000;draw(Math.min(1,t));if(t<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});recorder.stop();await stop;stream.getTracks().forEach(track=>track.stop());
  const blob=new Blob(pieces,{type:'video/webm'});const video=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);});return {poster,video};
 });
 await writeFile(out+'orbit.png',Buffer.from(result.poster,'base64'));await writeFile(out+'orbit.webm',Buffer.from(result.video,'base64'));
}finally{await browser.close();}
// Two quiet, non-musical mechanical taps: seeded noise with a short decay.
const rate=22050,n=rate*2,pcm=Buffer.alloc(44+2*n);pcm.write('RIFF',0);pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(n*2,40);
let seed=12345678,low=0;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;low=.65*low+.35*(seed/4294967296*2-1);const t=i/rate;let envelope=0;for(const at of [.4,1.15]){const d=t-at;if(d>=0&&d<.18)envelope+=Math.min(1,d/.003)*Math.exp(-d*38);}pcm.writeInt16LE(Math.round(low*envelope*6500),44+i*2);}
await writeFile(out+'taps.wav',pcm);console.log('Original silent video, poster and non-musical sound sample created.');
