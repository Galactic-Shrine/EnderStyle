import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {launchRecipeBrowser} from './browser-fixture.mjs';
const root=fileURLToPath(new URL('../Site/Public/',import.meta.url));
const types={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.txt':'text/plain'};

test('real static-site Sass worker compiles full and selective distributions without external requests',async()=>{
    const server=createServer(async(Request,Response)=>{
        try{
            const Url=new URL(Request.url,'http://127.0.0.1');
            if(Url.pathname==='/EnderStyle/test.html'){
                Response.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Configurator test</title>');
                return;
            }
            if(!Url.pathname.startsWith('/EnderStyle/Assets/configurator/'))throw Error('Rejected path.');
            const File=resolve(root,'.'+decodeURIComponent(Url.pathname.slice('/EnderStyle'.length)));
            if(!File.startsWith(resolve(root,'Assets/configurator')+sep)||!types[extname(File)])throw Error('Rejected asset.');
            const Data=await readFile(File);
            Response.writeHead(200,{'Content-Type':types[extname(File)]}).end(Data);
        }catch{if(!Response.headersSent)Response.writeHead(404);Response.end();}
    });
    await new Promise(Resolve=>server.listen(0,'127.0.0.1',Resolve));
    const Origin='http://127.0.0.1:'+server.address().port;
    const browser=await launchRecipeBrowser();
    try{
        const page=await browser.newPage();
        const external=[];
        page.on('request',Request=>{if(!Request.url().startsWith(Origin))external.push(Request.url());});
        await page.goto(Origin+'/EnderStyle/test.html');
        const result=await page.evaluate(async()=>{
            const WorkerSource=new Worker('./Assets/configurator/worker.mjs',{type:'module'});
            async function Compile(Id,Configuration){
                return await new Promise((Resolve,Reject)=>{
                    const Timer=setTimeout(()=>Reject(new Error('Sass worker timeout.')),20000);
                    function Receive(Event){
                        if(Event.data.id!==Id)return;
                        clearTimeout(Timer);WorkerSource.removeEventListener('message',Receive);Resolve(Event.data);
                    }
                    WorkerSource.addEventListener('message',Receive);
                    WorkerSource.addEventListener('error',Event=>{clearTimeout(Timer);Reject(new Error(Event.message));},{once:true});
                    WorkerSource.postMessage({id:Id,configuration:Configuration});
                });
            }
            try{
                const Full=await Compile(1,{});
                const Part=await Compile(2,{groups:['Dropdown'],flags:['fr'],style:'classic',jsMode:'modules'});
                const ErrorResult=await Compile(3,{groups:['Unknown']});
                return {Full,Part,ErrorResult};
            }finally{WorkerSource.terminate();}
        });
        assert.ok(result.Full.ok,result.Full.error);assert.ok(result.Part.ok,result.Part.error);
        assert.match(result.Full.compiler,/dart-sass/);
        assert.equal(result.Full.selection.js.length,53);assert.equal(result.Full.selection.flags.length,278);
        assert.match(result.Part.css,/\.es-flag-fr\{/);assert.doesNotMatch(result.Part.css,/\.es-flag-de\{/);
        assert.match(result.Part.css,/\.es-dropdown__panel\{/);assert.doesNotMatch(result.Part.css,/\.es-carousel__slides\{/);
        assert.ok(result.Part.css.length<result.Full.css.length/2);
        assert.deepEqual(result.Part.selection.js,['Dropdown']);
        assert.equal(result.ErrorResult.ok,false);assert.match(result.ErrorResult.error,/Unknown component/);
        assert.deepEqual(external,[]);
    }finally{await browser.close();await new Promise(Resolve=>server.close(Resolve));}
});
