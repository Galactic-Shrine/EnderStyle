import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {launchRecipeBrowser} from './browser-fixture.mjs';
import * as Sass from 'sass';
import {zipFiles} from '../Site/Assets/configurator/archive.mjs';
const root=fileURLToPath(new URL('../Site/Public/',import.meta.url));
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.txt':'text/plain','.svg':'image/svg+xml','.css':'text/css'};
const python=process.platform==='win32'?'python':'python3';

test('ZIP32 validates traversal, duplicate case, empty names and is deterministic',async()=>{
    const a=zipFiles([['a.txt','hello'],['é.txt','bonjour']]);
    const b=zipFiles([['é.txt','bonjour'],['a.txt','hello']]);
    assert.deepEqual(new Uint8Array(await a.arrayBuffer()),new Uint8Array(await b.arrayBuffer()));
    for(const path of ['../test','a/../../test','/test','a\\test','a//test','C:/test','CON.txt','a.','a/'])assert.throws(()=>zipFiles([[path,'x']]),/Unsafe archive path/);
    assert.throws(()=>zipFiles([['Foo','1'],['foo','2']]),/Duplicate/);
});

test('browser exports a real independently usable selective ZIP, plus complete asset selection',async()=>{
    const fixture=await mkdtemp(join(tmpdir(),'EnderStyle-0260-'));
    const server=createServer(async(req,res)=>{
        try{
            const Url=new URL(req.url,'http://127.0.0.1');
            if(Url.pathname==='/EnderStyle/test.html')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta charset="utf-8"><title>Export</title>');
            const match=Url.pathname.match(/^\/(EnderStyle|consumer)\/(.+)$/);if(!match)throw Error('Unknown path');
            const directory=match[1]==='EnderStyle'?root:join(fixture,'subset');
            const File=resolve(directory,decodeURIComponent(match[2]));
            if(!File.startsWith(resolve(directory)+sep))throw Error('Invalid path.');
            const data=await readFile(File);res.writeHead(200,{'Content-Type':types[extname(File)]??'application/octet-stream'}).end(data);
        }catch{if(!res.headersSent)res.writeHead(404);res.end();}
    });
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    const origin='http://127.0.0.1:'+server.address().port;
    const browser=await launchRecipeBrowser();
    try{
        const page=await browser.newPage({acceptDownloads:true});const external=[];
        page.on('request',req=>{if(!req.url().startsWith(origin)&&!req.url().startsWith('blob:'))external.push(req.url());});
        await page.goto(origin+'/EnderStyle/test.html');
        for(const [name,config] of [['subset',{groups:['Dropdown'],flags:['fr'],icons:['Dist/Images/Icons/abacus.svg'],font:true,style:'3d',jsMode:'both'}],['full',{groups:[],flags:true,icons:true,brands:true,jsMode:'none'}]]){
            const downloadPromise=page.waitForEvent('download');
            const paths=await page.evaluate(async({name,config})=>{
                const base='./Assets/configurator/';
                const {createArchive}=await import(base+'archive.mjs');
                const [manifest,sources,classic]=await Promise.all(['manifest.json','sass-sources.json','classic-sources.json'].map(n=>fetch(base+n).then(r=>r.json())));
                if(name==='subset')config.customThemes={'custom-ocean':{name:'Ocean',scheme:'dark',palette:{...manifest.themePalettes.dark,Primary:'#2468ac',Secondary:'#bb8844'}}};
                const worker=new Worker(base+'worker.mjs',{type:'module'});
                const result=await new Promise((ok,fail)=>{worker.onmessage=e=>e.data.ok?ok(e.data):fail(Error(e.data.error));worker.onerror=e=>fail(Error(e.message));worker.postMessage({id:1,configuration:config});}).finally(()=>worker.terminate());
                const archive=await createArchive(manifest,result,config,sources,classic);
                const a=document.createElement('a');a.href=URL.createObjectURL(archive.blob);a.download=name+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
                return archive.paths;
            },{name,config});
            const download=await downloadPromise;const zip=join(fixture,name+'.zip');await download.saveAs(zip);
            const inventory=join(fixture,name+'.json');await writeFile(inventory,JSON.stringify(paths));
            execFileSync(python,['-c',`import zipfile,sys,json,pathlib\nwith zipfile.ZipFile(sys.argv[1]) as z:\n assert z.testzip() is None\n assert z.namelist()==sorted(json.loads(pathlib.Path(sys.argv[3]).read_text(encoding="utf-8")))\n z.extractall(sys.argv[2])`,zip,join(fixture,name),inventory]);
            assert.ok(paths.includes('LICENSE.txt'));assert.ok(!paths.some(p=>p.endsWith('.woff2')));
            if(name==='subset'){
                assert.ok(paths.includes('Dist/Js/Modules/Dropdown.mjs'));assert.ok(paths.includes('Dist/Js/EnderStyle.js'));
                assert.ok(!paths.some(p=>(p.includes('Carousel')&&!p.startsWith('Src/Scss/Configuration/Variables/'))||p.endsWith('/de.svg')));
                assert.ok(paths.includes('Src/Scss/Configuration/Variables/_Palette.scss')); // shared definitions, not a component implementation
                assert.ok(paths.includes('Dist/Images/Flags/1x1/fr.svg'));assert.ok(paths.includes('Dist/Images/Flags/4x3/fr.svg'));
                assert.ok(paths.includes('Dist/Fonts/ShrineSans/LICENSE.txt'));
                assert.deepEqual(await readFile(join(fixture,name,'Dist/Images/Flags/1x1/fr.svg')),await readFile(join(root,'Dist/Images/Flags/1x1/fr.svg')));
                const rebuilt=Sass.compile(join(fixture,name,'Src/Scss/EnderStyle.scss'),{style:'compressed'}).css;
                assert.equal(rebuilt,await readFile(join(fixture,name,'Dist/Css/EnderStyle.css'),'utf8'));assert.match(rebuilt,/\[data-es-theme=custom-ocean\]/);assert.match(await readFile(join(fixture,name,'README.md'),'utf8'),/data-es-theme="custom-ocean"/);
            }else{
                assert.equal(paths.filter(p=>p.includes('/Flags/')&&p.endsWith('.svg')).length,556);
                assert.equal(paths.filter(p=>p.includes('/Icons/')&&p.endsWith('.svg')).length,2103);
                assert.equal(paths.filter(p=>p.includes('/Brands/')&&p.endsWith('.svg')).length,18);
                assert.ok(!paths.some(p=>p.startsWith('Dist/Js/')));
                assert.deepEqual(await readFile(join(fixture,name,'Dist/Images/Flags/1x1/fr.svg')),await readFile(join(root,'Dist/Images/Flags/1x1/fr.svg')));
            }
        }
        await writeFile(join(fixture,'subset','index.html'),`<!doctype html><html data-es-theme="custom-ocean"><meta charset="utf-8"><link rel="stylesheet" href="Dist/Css/EnderStyle.css"><span class="es-flag es-flag-fr es-flag--square" style="font-size:40px"></span><details class="es-dropdown" data-es-dropdown><summary class="es-button">Menu</summary><div class="es-dropdown__panel"><button>Action</button></div></details><script type="module" src="Dist/Js/Modules/EnderStyle.mjs"></script>`);
        const failures=[],svg=[];page.on('pageerror',e=>failures.push(e.message));page.on('response',r=>{if(r.url().endsWith('.svg'))svg.push([r.url(),r.status()]);});
        await page.goto(origin+'/consumer/index.html');await page.locator('details[data-es-dropdown-ready]').waitFor();assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--Es-Theme-Accent').trim()),'#2468ac');
        const flag=await page.locator('.es-flag').evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,background:getComputedStyle(e).backgroundImage}));
        assert.equal(flag.width,40);assert.equal(flag.height,40);assert.match(flag.background,/\/consumer\/Dist\/Images\/Flags\/1x1\/fr.svg/);assert.ok(svg.some(([url,status])=>flag.background.includes(url)&&status===200),JSON.stringify(svg));
        await page.locator('summary').focus();await page.keyboard.press('Enter');assert.ok(await page.locator('details').evaluate(e=>e.open));await page.keyboard.press('Escape');assert.equal(await page.locator('details').evaluate(e=>e.open),false);
        assert.deepEqual(failures,[]);assert.deepEqual(external,[]);
    }finally{await browser.close();await new Promise(r=>server.close(r));await rm(fixture,{recursive:true,force:true});}
});
