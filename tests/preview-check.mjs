import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { createHash } from 'node:crypto';
const h=readFileSync('index.html','utf8'),js=readFileSync('app.js','utf8'),sw=readFileSync('sw.js','utf8');
new Script(js);new Script(sw);
assert(js.includes('musicAudioLimit=50000000,musicCoverLimit=10000000'),'music upload limit alignment');
assert(sw.includes("cache:'no-cache'")&&sw.includes('self.skipWaiting()'),'navigation cache refresh');
const retrySource=js.slice(js.indexOf('  async function reliableReadFetch('),js.indexOf('  let sdkAttempt='));
assert(retrySource.includes('async function reliableReadFetch'),'read recovery function missing');
let attempts=0,mode='read';
const retryFn=new Script(retrySource+';reliableReadFetch').runInNewContext({URL,AbortController,DOMException,config:{url:'https://test.supabase.co'},setTimeout,clearTimeout,fetch:async()=>{attempts++;return new Response('[]',{status:mode==='read'&&attempts===2?200:503})}});
assert.equal((await retryFn('https://test.supabase.co/rest/v1/posts')).status,200,'transient read retries');
assert.equal(attempts,2);
attempts=0;mode='write';await retryFn('https://test.supabase.co/rest/v1/posts',{method:'POST'});assert.equal(attempts,1,'never retry a mutation');
attempts=0;await retryFn('https://test.supabase.co/storage/v1/object/azad-music-audio/a',{method:'POST'});assert.equal(attempts,1,'never retry an upload');

const persianCore=js.split('// BEGIN PERSIAN DATE CORE (also exercised by source tests)')[1]?.split('// END PERSIAN DATE CORE')[0];assert(persianCore,'missing shared Persian date core');
const cal=new Script(persianCore+';({jalaliISO,parseJalali,isoToJalaliText,jalaliMonthLength})').runInNewContext();
assert.equal(cal.jalaliISO(1403,1,1),'2024-03-20','Nowruz 1403');
assert.equal(cal.jalaliISO(1404,1,1),'2025-03-21','Nowruz 1404');
assert.equal(cal.jalaliISO(1403,12,30),'2025-03-20','leap Esfand');
assert.equal(cal.jalaliISO(1404,12,30),null,'reject non-leap Esfand');
assert.equal(cal.parseJalali('۱۴۰۵/۰۹/۲۲').iso,'2026-12-13','Persian digits');
assert.equal(cal.parseJalali('١٤٠٥/٩/٢٢').iso,'2026-12-13','Arabic digits');
assert.equal(cal.parseJalali('14050922').iso,'2026-12-13','numeric keyboard input');
assert.equal(cal.isoToJalaliText('2026-12-13'),'۱۴۰۵/۰۹/۲۲','ISO edit roundtrip');
assert.equal(cal.parseJalali('1405/07/31'),null,'invalid autumn day');
assert.equal(cal.parseJalali('2026-12-13'),null,'reject Gregorian input');
assert.equal(cal.jalaliMonthLength(1403,12),30);
assert.equal(cal.jalaliMonthLength(1404,12),29);
for(const id of ['archiveFrom','archiveTo','musicRelease']){assert(h.includes('id="'+id+'" type="text" data-jalali-date'),'missing Persian input '+id);assert(h.includes('data-jalali-target="'+id+'"'),'missing calendar button '+id);}
assert(!/<input\b[^>]*type="(?:date|datetime-local|month|week)"/i.test(h),'unexpected native Gregorian date field');

const ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const used=[...new Set([...js.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]))];
assert.equal(new Set(ids).size,ids.length,'duplicate IDs');
assert.deepEqual(used.filter(id=>!ids.includes(id)),[],'missing HTML elements');
for(const prefix of ['dm','group'])for(const suffix of ['Files','Record','Stop','Discard','AudioStatus','Body'])assert(ids.includes(prefix+suffix),'missing chat control');
assert(h.indexOf('id="feedTitle"')<h.indexOf('id="account"'),'public feed precedes account');
for(const m of h.matchAll(/href="#([^"]+)"/g))assert(ids.includes(m[1]),'broken navigation anchor: '+m[1]);
for(const id of ['accountFeedback','accountHelp','bioCount'])assert(ids.includes(id),'missing account feedback control');
assert(js.includes('normalizeOtp'),'localized OTP normalization');
assert(!js.includes('innerHTML'),'unsafe HTML insertion');
assert(!/\bADMIN_(PASS|USER)\b/.test(h+js),'legacy admin credentials');
assert(!/sb_secret_[A-Za-z0-9_-]+/.test(h+js),'private Supabase key');
for(const flag of ['enableMedia','enableDeletion','enablePush'])assert(js.includes(flag+':false'),'preview gate must be closed: '+flag);
assert(js.includes('enableAccounts:true')&&ids.includes('memberAccountLink'),'member account route must be available');
assert(js.includes('persistSession:publicAccounts')&&js.includes('rememberVerifiedMember')&&js.includes('beginTemporaryMemberAuth'),'member persistence must isolate temporary and admin authentication');
assert(h.includes('Content-Security-Policy')&&h.includes("object-src 'none'")&&h.includes("base-uri 'none'"));
const loginForm=h.match(/<form id="loginForm"[^>]*>[\s\S]*?<\/form>/)?.[0]||'';
assert(/<form[^>]*method="post"[^>]*autocomplete="on"/.test(loginForm),'login form autocomplete and POST');
assert(/<input[^>]*id="email"[^>]*name="username"[^>]*type="email"[^>]*autocomplete="username"/.test(loginForm),'email must be identified as the login username');
assert(/<input[^>]*id="password"[^>]*name="password"[^>]*autocomplete="current-password"/.test(loginForm),'password manager current-password field');
assert(h.includes("form-action 'none'"),'prevent accidental native submission of credentials');
const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
const logo=readFileSync('icon.svg','utf8');
const embedded=logo.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
assert(embedded,'official logo asset missing');
assert.equal(createHash('sha256').update(Buffer.from(embedded[1],'base64')).digest('hex'),'f2b35b4ed72ed73f5c7add81ce26372ffbac07f14d11d0e21fb3d052b1bcac03','logo differs from prepared original');
assert(h.includes('id="siteLogo"')&&h.includes('href="./icon.svg?v=2"'),'site logo references missing');
assert(manifest.icons.some(i=>i.src==='icon.svg?v=2'&&i.purpose==='any'),'PWA logo missing');
assert.equal(manifest.scope,'./');assert.equal(manifest.display,'standalone');
assert(sw.includes("cache.add(new URL('./offline.html'"),'offline-only cache');
assert(!sw.includes('cache.put('),'no runtime user-content caching');
assert(sw.includes("showNotification('آزاد اندیشان'"));
console.log('Preview source validation passed; not an end-to-end browser or authentication test.');

// Exercise only the public static fallback. No credentials or runtime responses in storage.
const scope='https://site.test/',events={},copies=new Map();
const cache={
 async add(url){copies.set(url,new Response('offline'))},
 async addAll(requests){for(const req of requests){
  assert.equal(req.credentials,'omit');
  copies.set(req.url,new Response('static '+req.url))
 }},
 async match(url){return copies.get(url)?.clone()}
};
let network=()=>Promise.reject(Error('offline'));
new Script(sw).runInNewContext({
 URL,Request,Response,AbortController,clearTimeout,setTimeout:fn=>setTimeout(fn,5),
 caches:{open:async()=>cache,keys:async()=>[]},fetch:(...args)=>network(...args),
 self:{location:new URL(scope),registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{},
 addEventListener:(name,fn)=>events[name]=fn}
});
for(const phase of ['install','activate'])await new Promise((resolve,reject)=>events[phase]({waitUntil:p=>p.then(resolve,reject)}));
assert.equal(copies.size,6);
function request(path,mode='navigate',method='GET',preloadResponse){
 let answer;
 events.fetch({request:{url:new URL(path,scope).href,method,mode},preloadResponse,respondWith:p=>answer=p});
 return answer
}
assert.equal(await (await request('/')).text(),'static '+scope+'index.html');
assert.equal(await (await request('/ai/fa-core-v1.json','cors')).text(),'static '+scope+'ai/fa-core-v1.json');
for(const path of ['/ai/index.html?open=20','/ai/','/ai/index.html','/ai/index.html?open=9']){
 assert.equal(await (await request(path)).text(),'static '+scope+'ai/index.html')
}
assert.equal(await (await request('/ai/?private=1')).text(),'offline');
assert.equal(await (await request('/?admin=1')).text(),'offline');
assert.equal(await (await request('/?post=123')).text(),'offline');
assert.equal(request('/api/private','cors'),undefined);
assert.equal(request('/','navigate','POST'),undefined);
assert.equal(request('https://other.test/'),undefined);
assert.equal(await (await request('/', 'navigate','GET',Promise.resolve(new Response('preloaded')))).text(),'preloaded');
network=async()=>new Response('fresh');
assert.equal(await (await request('/')).text(),'fresh');
network=async()=>new Response('busy',{status:503});
assert.match(await (await request('/')).text(),/^static /);
network=async()=>new Response('');
assert.match(await (await request('/')).text(),/^static /);
network=async()=>({status:200,clone:()=>({arrayBuffer:()=>new Promise(()=>{})})});
assert.match(await (await request('/index.html?retry=1')).text(),/^static /);
network=()=>new Promise(()=>{});
assert.match(await (await request('/index.html?start=8')).text(),/^static /);
assert.match(await (await request('/')).text(),/^static /);
assert.match(await (await request('/light.html')).text(),/light.html/);
assert(!h.includes('<script src="./app.js'));
assert(h.includes('<script id="homeRuntime">'+js+'</script>'),'Run node scripts/embed-home.mjs after updating app.js');
assert(h.includes("script-src 'self' 'sha256-"+createHash('sha256').update(js).digest('base64')+"'"));
console.log('Public loading fallback checks passed');

assert(js.includes('profiles!posts_author_id_fkey(display_name,avatar_media_id)'),'identify the post author explicitly');

const sdkBytes=readFileSync('vendor/supabase-2.120.0.js');
assert.equal(createHash('sha256').update(sdkBytes.subarray(0,222811)).digest('hex'),'41d8bb734a812c41b876a55beb410fe817b5f3910effa2c0cae5199efdd1e474');
assert.equal(sdkBytes.subarray(222811).toString().trim(),'const {createClient}=supabase; export {createClient};');
let slowCalls=0;
const slowRead=new Script(retrySource+';reliableReadFetch').runInNewContext({
 URL,AbortController,DOMException,config:{url:'https://test.supabase.co'},
 setTimeout:fn=>setTimeout(fn,10),clearTimeout,
 fetch:async(_,init)=>{
  slowCalls++;
  if(slowCalls===2)return new Response('[]');
  return {status:200,body:{},clone:()=>({arrayBuffer:()=>new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(init.signal.reason)))})}
 }
});
assert.equal(await (await slowRead('https://test.supabase.co/rest/v1/posts')).text(),'[]');
assert.equal(slowCalls,2);
slowCalls=0;
await assert.rejects(slowRead('https://test.supabase.co/auth/v1/token',{method:'POST'}));
assert.equal(slowCalls,1);
console.log('Stalled bodies and pinned same-origin client checks passed');
