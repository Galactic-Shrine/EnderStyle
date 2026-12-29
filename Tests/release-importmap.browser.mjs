import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './browser-fixture.mjs';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,readFile,writeFile,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join,sep,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
let f;before(async()=>{f=await fixture();});after(async()=>{if(f)await f.close();});
test('exact installation snippets consume verified ZIP under an HTTP subpath and separately on file URLs',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),temp=await mkdtemp(join(tmpdir(),'enderstyle-release-')),site=join(temp,'verified-site');let server;const p=await f.browser.newPage();
 try{await p.goto(f.url.replace('index.html','installation.html'));const selective=await p.locator('#code-selective').textContent(),classic=await p.locator('#code-classic').textContent();const packageJson=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
 execFileSync(process.platform==='win32'?'python':'python3',[join(root,'Scripts','emballer.py'),join(root,'Livraisons',`EnderStyle-${packageJson.version}-local.zip`),'--verify','--extract',site],{stdio:'pipe'});
 await mkdir(join(site,'Demo'));const body='<body class="es-surface"><main><div data-es-theme-switcher><button class="es-button" data-es-theme-control="light" type="button">Clair</button></div><details id="menu" class="es-dropdown" data-es-dropdown><summary>Menu</summary><div class="es-dropdown__panel"><a href="#menu">Option</a></div></details></main></body>';
 const html=snippet=>'<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8">'+snippet+'</head>'+body+'</html>';
 await writeFile(join(site,'Demo','selective.html'),html(selective));await writeFile(join(site,'Demo','classic.html'),html(classic));
 server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://127.0.0.1').pathname;if(!pathname.startsWith('/tenant/'))return res.writeHead(404).end();const path=resolve(site,decodeURIComponent(pathname.slice(8)));if(!path.startsWith(resolve(site)+sep))return res.writeHead(404).end();const type={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.mjs':'application/javascript;charset=utf-8','.woff2':'font/woff2'}[extname(path)];if(!type)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':type});res.end(await readFile(path));}catch{res.end();}});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
 const requests=[],errors=[];p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errors.push(e.message));await p.goto(origin+'/tenant/Demo/selective.html');await p.locator('#menu[data-es-dropdown-ready]').waitFor();await p.getByRole('button',{name:'Clair'}).click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'light');await p.locator('#menu summary').click();await p.keyboard.press('Escape');assert.equal(await p.locator('#menu').getAttribute('open'),null);assert.deepEqual(requests.filter(u=>u.includes('/Modules/')).map(u=>u.split('/').at(-1)).sort(),['Dropdown.mjs','Theme.mjs']);assert.ok(requests.every(u=>u.startsWith(origin+'/tenant/')));assert.ok(!requests.some(u=>/\/Dist\/Js\/EnderStyle[^/]*\.js$/.test(u)));assert.deepEqual(errors,[]);
 requests.length=0;await p.goto(pathToFileURL(join(site,'Demo','classic.html')).href);await p.locator('#menu[data-es-dropdown-ready]').waitFor();await p.getByRole('button',{name:'Clair'}).click();assert.equal(await p.locator('html').getAttribute('data-es-theme'),'light');assert.ok(await p.evaluate(()=>document.querySelector('script[src]').src.endsWith('EnderStyle.min.js')&&typeof globalThis.EnderStyle?.dropdown?.init==='function'));assert.ok(requests.every(url=>url.startsWith('file:')));assert.deepEqual(errors,[]);
 }finally{await p.close();if(server)await new Promise(ok=>server.close(ok));const resolved=await realpath(temp),base=await realpath(tmpdir());assert.ok(resolved.startsWith(base+sep)&&resolved!==base);await rm(resolved,{recursive:true,force:true});}
});
