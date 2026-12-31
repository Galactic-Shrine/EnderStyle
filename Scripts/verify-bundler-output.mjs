import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

if(!process.argv[2])throw new Error('Supply the consumer fixture directory with dist-vite and dist-parcel.');
const fixture=resolve(process.argv[2]);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
    try{
        const match=new URL(req.url,'http://127.0.0.1').pathname.match(/^\/consumer\/(vite|parcel)\/(.+)$/);
        if(!match)throw new Error('Unknown fixture path.');
        const root=resolve(fixture,'dist-'+match[1]),file=resolve(root,decodeURIComponent(match[2]));
        if(!file.startsWith(root+sep))throw new Error('Invalid asset path.');
        const bytes=await readFile(file);
        res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'});
        res.end(bytes);
    }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({...(process.platform==='win32'?{channel:'msedge'}:{}),headless:true});
try{
    for(const name of ['vite','parcel']){
        const page=await browser.newPage({viewport:{width:320,height:900}});
        const failures=[],svg=[];
        page.on('pageerror',e=>failures.push(e.message));
        page.on('requestfailed',r=>failures.push(r.url()));
        page.on('response',r=>{if(r.url().endsWith('.svg'))svg.push([r.url(),r.status()]);});
        await page.goto('http://127.0.0.1:'+server.address().port+'/consumer/'+name+'/index.html');
        await page.locator('details[data-es-dropdown-ready]').waitFor();
        const flag=await page.locator('.es-flag').evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,background:getComputedStyle(e).backgroundImage}));
        assert.equal(flag.width,40);
        assert.equal(flag.height,40);
        assert.match(flag.background,/\/consumer\/(vite|parcel)\/.+\.svg/);
        assert.ok(svg.some(([url,status])=>flag.background.includes(url)&&status===200),JSON.stringify(svg));
        await page.locator('summary').focus();
        await page.keyboard.press('Enter');
        assert.ok(await page.locator('details').evaluate(e=>e.open));
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('details').evaluate(e=>e.open),false);
        assert.ok(await page.locator('summary').evaluate(e=>document.activeElement===e));
        assert.deepEqual(failures,[]);
        console.log(name,'production result: 40px square flag, SVG HTTP 200, ESM keyboard and nested path verified');
        await page.close();
    }
}finally{await browser.close();await new Promise(r=>server.close(r));}
