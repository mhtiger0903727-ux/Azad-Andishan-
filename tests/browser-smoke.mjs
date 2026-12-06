import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
const sdk=`export function createClient(){
 const chain=()=>new Proxy({}, {get(_target,key){if(key==='then')return resolve=>Promise.resolve({data:[],error:null}).then(resolve);if(key==='maybeSingle'||key==='single')return ()=>Promise.resolve({data:null,error:null});return ()=>chain();}});
 return {from:()=>chain(),auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}};
}`;
const checks=`(()=>{
 const done=()=>{try{
 const $=id=>document.getElementById(id);
 if(!$('status').textContent.includes('پیش‌نمایش متصل'))throw Error('preview boot incomplete: '+$('status').textContent);
 for(const id of ['loginBtn','signupBtn','resetRequest','mediaFiles','dmFiles','groupFiles','pushEnable'])if(!$(id).disabled)throw Error('gate open: '+id);
 for(const id of ['memberTools','composePanel','moderationPanel'])if(!$(id).hidden)throw Error('private panel visible: '+id);
 $('menuBtn').click();if($('menuBtn').getAttribute('aria-expanded')!=='true')throw Error('menu open failed');
 $('closeBtn').click();if($('menuBtn').getAttribute('aria-expanded')!=='false')throw Error('menu close failed');
 if(document.documentElement.scrollWidth>document.documentElement.clientWidth+2)throw Error('horizontal overflow');
 document.documentElement.dataset.smoke='pass';
 }catch(e){document.documentElement.dataset.smoke='fail';document.documentElement.dataset.reason=String(e.message).slice(0,200);}};
 setTimeout(done,1500);
})();`;
const files=new Map([['/index.html','index.html'],['/app.js','app.js'],['/sw.js','sw.js'],['/manifest.webmanifest','manifest.webmanifest'],['/icon.svg','icon.svg'],['/offline.html','offline.html']]);
const server=createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(path==='/mock-sdk.js'||path==='/smoke-assert.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});return res.end(path==='/mock-sdk.js'?sdk:checks);}
 const file=files.get(path==='/'?'/index.html':path);if(!file){res.writeHead(404);return res.end();}
 let body=await readFile(file,'utf8');
 if(file==='app.js'){const replaced=body.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^'"]+\/\+esm/,'./mock-sdk.js');assert.notEqual(body,replaced,'SDK mock replacement missing');body=replaced;}
 if(file==='index.html')body=body.replace('</body>','<script src="./smoke-assert.js" defer></script></body>');
 res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.svg')?'image/svg+xml':'application/manifest+json','Cache-Control':'no-store'});res.end(body);
 }catch(e){res.writeHead(500);res.end(String(e.message));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const profile=await mkdtemp(join(tmpdir(),'azad-browser-'));
try{
 const chrome=process.env.CHROME_BIN||'google-chrome';
 const target='http://127.0.0.1:'+server.address().port+'/';
 const args=['--headless=new','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--user-data-dir='+profile,'--window-size=390,844','--virtual-time-budget=8000','--dump-dom',target];
 const result=await new Promise((resolve,reject)=>{let out='',err='';const p=spawn(chrome,args);const timer=setTimeout(()=>{p.kill('SIGKILL');reject(Error('Chrome smoke timeout'));},40000);p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.on('error',e=>{clearTimeout(timer);reject(e);});p.on('close',code=>{clearTimeout(timer);resolve({code,out,err});});});
 assert.equal(result.code,0,result.err.slice(-1200));
 const failure=result.out.match(/data-reason="([^"]+)"/)?.[1];
 assert(result.out.includes('data-smoke="pass"'),failure||'browser smoke did not complete');
 console.log('Mobile browser smoke passed with a local mock SDK; no live account, email, media, or push tests.');
}finally{await new Promise(resolve=>server.close(resolve));await rm(profile,{recursive:true,force:true});}
