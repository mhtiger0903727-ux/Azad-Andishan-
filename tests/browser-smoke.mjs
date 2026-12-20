import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
const sdk=`export function createClient(_url,_key,options={}){
 const uid='11111111-1111-4111-8111-111111111111';const admin=new URLSearchParams(location.search).get('admin')==='1',storageKey=options.auth?.storageKey,authStorage=options.auth?.storage;let signed=!!authStorage?.getItem(storageKey);
 const data={appearance_preferences:{theme:'violet',layout:'soft',text_size:'normal'},staff_roles:admin?{role:'admin',password_only:true,is_owner:true}:null,profiles:{id:uid,display_name:'عضو آزمون',bio:'',avatar_media_id:null},staff_records:{case_number:200001,display_name:'مدیر آزمون',avatar_media_id:null,created_at:'2026-12-01T10:00:00Z'},site_settings:{site_name:'آزاد اندیشان',tagline:'ایده‌های برتر',about_text:'آزمون'},site_health:{summary:{checked_at:'2026-12-12T10:00:00Z',public_tables:40,rls_tables:40,private_media_buckets:2,pending_push:0,recent_errors:0,error_counts:{},backup_verified:false}},site_activity:{profiles_count:0,posts_count:0,comments_count:0,posts_last_week:0,open_reports:0}};
 const list={member_stories:[{id:'33333333-3333-4333-8333-333333333333',author_id:'44444444-4444-4444-8444-444444444444',body:'QA story one',created_at:new Date().toISOString(),expires_at:new Date(Date.now()+3600000).toISOString(),hidden_by_staff:false,profiles:{display_name:'عضو آزمون'}},{id:'55555555-5555-4555-8555-555555555555',author_id:'44444444-4444-4444-8444-444444444444',body:'QA story two',created_at:new Date().toISOString(),expires_at:new Date(Date.now()+3600000).toISOString(),hidden_by_staff:false,profiles:{display_name:'عضو آزمون'}}],staff_email_directory:[{user_id:uid,email:'owner@example.invalid',email_verified:true,role:'admin',is_owner:true,case_number:200001,display_name:'مدیر آزمون'}],admin_daily_activity:[{day:'2026-12-12',new_members:0,posts:2,comments:1,support:0,reports:0,news:0}]};
 const tracks=new URLSearchParams(location.search).get('admin')==='1'?[]:[
 {id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',title:'QA latest',artist:'QA artist',album:'Album A',genre:'Pop',mood:'happy',featured:true,lyrics:'QA lyric',description:'QA description',credits:'QA credit',audio_path:'test-a.mp3',audio_original_name:'آرزوی محال - original 01.MP3',cover_path:null,published:true,download_enabled:true,audio_bytes:6424597,music_download_stats:{download_count:0},created_at:'2026-12-13T08:00:00Z'},
 {id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',title:'QA older',artist:'QA artist',album:'Album B',genre:'Pop',mood:'sad',lyrics:'[00:00.00]Second lyric\\n[00:05.50]Next lyric',audio_path:'test-b.mp3',audio_low_path:'test-b-low.mp3',audio_medium_path:'test-b-medium.mp3',cover_path:null,published:true,download_enabled:false,audio_bytes:4656566,created_at:'2026-12-12T08:00:00Z'},
 {id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',title:'QA private draft',artist:'QA artist',album:'Draft',published:false,created_at:'2026-12-13T08:00:00Z'}
 ] ,objects=new Set(),likes=new Map(),ratings=new Map(),comments=[{id:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',track_id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',display_name:'QA public',body:'QA approved comment',status:'approved'},{id:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',track_id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',display_name:'QA private',body:'QA hidden comment',status:'pending'}];
 const musicChain=(state={})=>new Proxy({}, {get(_target,key){
  const visible=()=>tracks.filter(t=>(signed||t.published)&&Object.entries(state.filters||{}).every(([k,v])=>t[k]===v));
  const next=patch=>musicChain({...state,...patch});
  const write=()=>{if(!signed)return {data:null,error:{message:'not allowed'}};if(state.insert){const v=state.insert;if(!objects.has('azad-music-audio/'+v.audio_path)||(v.cover_path&&!objects.has('azad-music-cover/'+v.cover_path)))return {data:null,error:{message:'missing asset'}};tracks.push({...v,created_at:'2026-12-13T08:00:00Z'});return {data:{id:v.id},error:null};}const t=visible()[0];if(!t)return {data:null,error:{message:'missing row'}};if(state.update)Object.assign(t,state.update);if(state.del)tracks.splice(tracks.indexOf(t),1);return {data:{id:t.id},error:null};};
  if(key==='then')return resolve=>Promise.resolve({data:visible(),error:null}).then(resolve);
  if(key==='eq')return (k,v)=>next({filters:{...state.filters,[k]:v}});
  if(key==='insert')return v=>next({insert:v});
  if(key==='update')return v=>next({update:v});
  if(key==='delete')return ()=>next({del:true});
  if(key==='maybeSingle')return ()=>Promise.resolve({data:visible()[0]||null,error:null});
  if(key==='single')return ()=>Promise.resolve(write());
  return ()=>next({});
 }});
 const storage={from:bucket=>({upload:async(path,file,options)=>{if(!signed||!file.size||options.upsert)return {data:null,error:{message:'upload rejected'}};objects.add(bucket+'/'+path);return {data:{path},error:null};},remove:async(paths)=>{for(const path of paths)objects.delete(bucket+'/'+path);return {data:[],error:null};},download:async(path)=>({data:new Blob(['mock audio'],{type:'audio/mpeg'}),error:null}),createSignedUrl:async(path,seconds,options)=>({data:{signedUrl:'https://ouqojodxcipwfmdywmsb.supabase.co/storage/v1/object/sign/'+bucket+'/'+path+'?token=mock-only'+(options?.download?'&download='+encodeURIComponent(options.download):'')},error:null})})};
 const commentChain=(filters={},patch=null)=>new Proxy({}, {get(_target,key){const rows=()=>comments.filter(c=>(signed||c.status==='approved')&&Object.entries(filters).every(([k,v])=>c[k]===v));if(key==='then')return resolve=>new Promise(done=>setTimeout(()=>done({data:rows(),error:null}),window.__qaSlowComments&&filters.status==='pending'?350:0)).then(resolve);if(key==='eq')return (k,v)=>commentChain({...filters,[k]:v},patch);if(key==='update')return v=>commentChain(filters,v);if(key==='single')return ()=>{const row=rows()[0];if(!signed||!row||!patch)return Promise.resolve({data:null,error:{message:'not allowed'}});Object.assign(row,patch);return Promise.resolve({data:{id:row.id},error:null});};return ()=>commentChain(filters,patch);}});
 const chain=table=>new Proxy({}, {get(_target,key){if(key==='then')return resolve=>Promise.resolve({data:list[table]||[],error:null}).then(resolve);if(key==='upsert')return value=>{if(table==='appearance_preferences'&&signed&&value.user_id===uid){if(window.__testAppearanceOffline)return {abortSignal:()=>Promise.resolve({data:null,error:{message:'offline'}})};data[table]={theme:value.theme,layout:value.layout,text_size:value.text_size};return {abortSignal:()=>Promise.resolve({data:null,error:null})};}return {abortSignal:()=>Promise.resolve({data:null,error:{message:'not allowed'}})};};if(key==='maybeSingle'||key==='single')return ()=>Promise.resolve({data:table==='site_settings'||signed?data[table]||null:null,error:null});return ()=>chain(table);}});
 window.__testQueries=[];return {from:table=>{window.__testQueries.push(table);return table==='music_tracks'?musicChain():table==='music_comments'?commentChain():chain(table);},rpc:async(name,args)=>{if(name==='music_upcoming_releases')return {data:[{title:'QA future song',artist:'QA artist',scheduled_at:new Date(window.__qaReleaseAt||Date.now()+3600000).toISOString()}],error:null};if(name==='music_play_counts')return {data:tracks.filter(t=>t.published&&args.p_tracks.includes(t.id)).map(t=>({track_id:t.id,play_count:7})),error:null};if(name==='music_record_play')return {data:8,error:null};if(name==='music_record_visit')return {data:true,error:null};if(name==='music_admin_stats')return {data:{daily:[{day:'2026-12-16',plays:7,downloads:3}],countries:[{country:'XX',visits:2}],ratings:[]},error:null};if(name==='music_rating_state')return {data:tracks.filter(t=>t.published&&args.p_tracks.includes(t.id)).map(t=>({track_id:t.id,vote_count:ratings.has(t.id)?1:0,average:ratings.get(t.id)||null,my_stars:ratings.get(t.id)||null})),error:null};if(name==='music_set_rating'){if(!tracks.some(t=>t.id===args.p_track&&t.published)||args.p_stars<1||args.p_stars>5)return {data:null,error:{message:'invalid rating'}};ratings.set(args.p_track,args.p_stars);return {data:{track_id:args.p_track,vote_count:1,average:args.p_stars,my_stars:args.p_stars},error:null};}if(name==='submit_music_comment'){const id=crypto.randomUUID();comments.push({id,track_id:args.p_track,display_name:args.p_name,body:args.p_body,status:'pending'});return {data:id,error:null};}if(name==='music_guest_like_state')return {data:tracks.filter(t=>t.published&&args.p_tracks.includes(t.id)).map(t=>({track_id:t.id,liked:likes.get(t.id)===true,like_count:likes.get(t.id)?1:0})),error:null};if(name==='music_set_guest_like'){const t=tracks.find(t=>t.published&&t.id===args.p_track);if(!t||!/^[0-9a-f]{64}$/.test(args.p_token))return {data:null,error:{message:'invalid like'}};likes.set(t.id,args.p_liked);return {data:{track_id:t.id,liked:args.p_liked,like_count:args.p_liked?1:0},error:null};}const t=tracks.find(t=>t.id===args.p_track&&t.published&&t.download_enabled);if(name!=='record_music_download'||!t)return {data:null,error:null};const count=(t.music_download_stats?.download_count||0)+1;t.music_download_stats={download_count:count};return {data:count,error:null};},storage,auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signInWithPassword:async()=>{signed=true;authStorage?.setItem(storageKey,JSON.stringify({mock:true}));return {data:{},error:null};},getSession:async()=>({data:{session:signed?{access_token:'mock-only'}:null},error:null}),getUser:async()=>({data:{user:signed?{id:uid,email_confirmed_at:'2026-12-01T10:00:00Z',is_anonymous:false}:null},error:null}),signOut:async()=>{signed=false;authStorage?.removeItem(storageKey);return {error:null};},mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null}),listFactors:async()=>({data:{totp:[]},error:null})}}};
}`;
const checks=`(()=>{
 const done=()=>{try{
 const $=id=>document.getElementById(id);
 if(!$('status').textContent.includes('مطالب عمومی را مشاهده می‌کنید.'))throw Error('preview boot incomplete: '+$('status').textContent);
 for(const id of ['loginBtn','signupBtn','resetRequest','mediaFiles','dmFiles','groupFiles','pushEnable'])if(!$(id).disabled)throw Error('gate open: '+id);
 for(const id of ['memberTools','composePanel','moderationPanel'])if(!$(id).hidden)throw Error('private panel visible: '+id);
 $('menuBtn').click();if($('menuBtn').getAttribute('aria-expanded')!=='true')throw Error('menu open failed');
 $('closeBtn').click();if($('menuBtn').getAttribute('aria-expanded')!=='false')throw Error('menu close failed');
 if(document.documentElement.scrollWidth>document.documentElement.clientWidth+2)throw Error('horizontal overflow');
 document.documentElement.dataset.smoke='pass';
 }catch(e){document.documentElement.dataset.smoke='fail';document.documentElement.dataset.reason=String(e.message).slice(0,200);}};
 setTimeout(done,1500);
})();`;
const files=new Map([['/music/','music/index.html'],['/music/index.html','music/index.html'],['/music/lyrics.js','music/lyrics.js'],['/music/lyrics.css','music/lyrics.css'],['/index.html','index.html'],['/app.js','app.js'],['/vendor/qrcode.min.js','vendor/qrcode.min.js'],['/sw.js','sw.js'],['/manifest.webmanifest','manifest.webmanifest'],['/icon.svg','icon.svg'],['/offline.html','offline.html']]);
const server=createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(path==='/mock-music-rest'){
  const params=new URL(req.url,'http://127.0.0.1').searchParams;
  const rows=[{id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',title:'QA latest',artist:'QA artist',album:'Album A',genre:'Pop',artist_bio:'QA artist biography',album_description:'QA album biography',seo_title:'QA latest custom SEO',lyrics:'[00:15.00]دل من کنار تو می‌ماند',description:'QA description',credits:'QA credit',published:true},{id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',title:'QA older',artist:'QA artist',album:'Album B',genre:'Pop',lyrics:'Second lyric',published:true},{id:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',title:'QA private draft',lyrics:'SECRET DRAFT',published:false}];
  const id=params.get('id');const result=rows.filter(t=>t.published&&(!id||(id.startsWith('eq.')?t.id===id.slice(3):t.id!==id.slice(4))));
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(result));
 }
 if(path==='/mock-sdk.js'||path==='/smoke-assert.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});return res.end(path==='/mock-sdk.js'?sdk:checks);}
 const file=files.get(path==='/'?'/index.html':path);if(!file){res.writeHead(404);return res.end();}
 let body=await readFile(file,'utf8');
 if(file==='music/lyrics.js')body=body.replace("api='https://ouqojodxcipwfmdywmsb.supabase.co/rest/v1/music_tracks'","api=location.origin+'/mock-music-rest'");
 if(file==='music/index.html')body=body.replace('connect-src https://','connect-src \'self\' https://');
 if(file==='app.js'){const replaced=body.replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^'"]+\/\+esm/,'./mock-sdk.js');assert.notEqual(body,replaced,'SDK mock replacement missing');body=replaced;}
 if(file==='index.html')body=body.replace(/<link rel="modulepreload"[^>]*>/,'').replace('</body>','<script src="./smoke-assert.js" defer></script></body>');
 res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.css')?'text/css; charset=utf-8':'application/manifest+json','Cache-Control':'no-store'});res.end(body);
 }catch(e){res.writeHead(500);res.end(String(e.message));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const profile=await mkdtemp(join(tmpdir(),'azad-browser-'));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let browser=null,socket=null;
try{
 const chrome=process.env.CHROME_BIN||'google-chrome';
 const target='http://127.0.0.1:'+server.address().port+'/index.html';
 const probe=await fetch(target);assert.equal(probe.status,200,'local preview HTTP response');assert((await probe.text()).includes('id="status"'),'local preview HTML missing');
 const args=['--headless=new','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--disable-background-networking','--no-proxy-server','--host-resolver-rules=EXCLUDE 127.0.0.1, EXCLUDE localhost, MAP * ~NOTFOUND','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'];
 browser=spawn(chrome,args,{stdio:['ignore','ignore','pipe']});
 let err='',launchError=null;browser.stderr.on('data',d=>err=(err+d).slice(-2000));browser.on('error',e=>launchError=e);
 let port=null;
 for(let i=0;i<300;i++){if(launchError)throw launchError;if(browser.exitCode!==null)throw Error('Chrome exited: '+err);try{const p=await readFile(join(profile,'DevToolsActivePort'),'utf8');port=Number(p.split('\n')[0]);if(port)break;}catch{}await delay(100);}
 assert(port,'Chrome DevTools did not start within 30 seconds: '+err);
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const tab=tabs.find(t=>t.type==='page');assert(tab?.webSocketDebuggerUrl,'no Chrome page');
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('DevTools connection timeout')),5000);socket.addEventListener('open',()=>{clearTimeout(timer);resolve();},{once:true});socket.addEventListener('error',()=>{clearTimeout(timer);reject(Error('DevTools connection failed'));},{once:true});});
 let seq=0;const requests=new Map(),exceptions=[];
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&requests.has(m.id)){const entry=requests.get(m.id);requests.delete(m.id);clearTimeout(entry.timer);m.error?entry.reject(Error(m.error.message)):entry.resolve(m.result);}if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails?.exception?.description?.slice(0,200)||m.params.exceptionDetails?.text);});
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{requests.delete(id);reject(Error(method+' timeout'));},5000);requests.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>(await cdp('Runtime.evaluate',{expression,returnByValue:true})).result?.value;
 await cdp('Runtime.enable');await cdp('Page.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const navigation=await cdp('Page.navigate',{url:target});
 assert(!navigation.errorText,'Chrome navigation failed: '+navigation.errorText);
 let status=null;
 for(let i=0;i<80;i++){try{status=await evaluate("({url:location.href,title:document.title,ready:document.readyState,status:document.getElementById('status')?.textContent||'',smoke:document.documentElement?.dataset.smoke||'',reason:document.documentElement?.dataset.reason||''})");if(status?.status.includes('مطالب عمومی را مشاهده می‌کنید.'))break;}catch{}await delay(200);}
 assert(status?.status.includes('مطالب عمومی را مشاهده می‌کنید.'),'preview boot did not complete: '+JSON.stringify(status)+' '+exceptions.slice(-3).join('; '));
 assert(await evaluate("!window.__testQueries&&!window.QRCode"),'landing page must not load SDK, feed or QR');
 const result=await evaluate(`(()=>{try{const $=id=>document.getElementById(id);for(const id of ['loginBtn','signupBtn','resetRequest','mediaFiles','dmFiles','groupFiles','pushEnable'])if(!$(id).disabled)throw Error('gate open: '+id);for(const id of ['memberTools','composePanel','moderationPanel'])if(!$(id).hidden)throw Error('private panel visible: '+id);$('menuBtn').click();if($('menuBtn').getAttribute('aria-expanded')!=='true')throw Error('menu open failed');$('closeBtn').click();if($('menuBtn').getAttribute('aria-expanded')!=='false')throw Error('menu close failed');if(document.documentElement.scrollWidth>document.documentElement.clientWidth+2)throw Error('horizontal overflow: '+document.documentElement.scrollWidth+'/'+document.documentElement.clientWidth);return {ok:true};}catch(e){return {ok:false,reason:e.message};}})()`);
 assert(result?.ok,result?.reason||'browser assertions incomplete');
 const logo=await evaluate("(()=>{const img=document.getElementById('siteLogo');return {loaded:img.complete&&img.naturalWidth>0,visible:img.getClientRects().length>0,width:img.clientWidth}})()");
 assert(logo?.loaded&&logo.visible&&logo.width>=64,'official homepage logo failed to load: '+JSON.stringify(logo));
 assert(await evaluate("document.getElementById('homeExplore').getClientRects().length>0&&document.querySelector('.home-identity').getClientRects().length>0&&!window.__testQueries&&!window.QRCode"),'lightweight home identity');
 assert(await evaluate("document.querySelector('.home-future .future-grid')!==null&&document.querySelectorAll('.home-future .future-orbit').length===2&&getComputedStyle(document.querySelector('.home-future')).getPropertyValue('--future-light').trim()==='#c2a5ff'"),'chosen futuristic navy violet design');
 await evaluate("document.getElementById('homeExplore').click()");
 assert(await evaluate("document.getElementById('menuBtn').getAttribute('aria-expanded')==='true'&&document.getElementById('drawer').classList.contains('open')"),'home entry opens main navigation');
 await evaluate("document.getElementById('closeBtn').click()");
 const readHeader=()=>evaluate("({clock:document.getElementById('clock').textContent,date:document.getElementById('jDate').textContent,calendar:document.getElementById('jDate').dataset.calendar,oldDate:!!document.getElementById('gDate'),credit:document.querySelector('.management-credit').textContent})");
 const initialDate=await readHeader();
 assert(initialDate?.clock&&!initialDate.oldDate&&initialDate.credit.includes('محمد حسین تقی پور'),'header layout regression: '+JSON.stringify(initialDate));
 const switches=[];let prior=initialDate.calendar;
 for(let i=0;i<60&&switches.length<2;i++){await delay(250);const d=await readHeader();assert(d?.clock&&!d.oldDate&&(d.calendar==='persian'?d.date.startsWith('شمسی: '):d.calendar==='gregorian'&&d.date.startsWith('میلادی: ')),'calendar display regression: '+JSON.stringify(d));if(d.calendar!==prior){switches.push({calendar:d.calendar,at:Date.now()});prior=d.calendar;}}
 assert(switches.length===2&&switches[0].calendar!==switches[1].calendar,'both calendars must alternate: '+JSON.stringify(switches));
 assert(Math.abs(switches[1].at-switches[0].at-5000)<=1500,'calendar switch interval must be five seconds: '+JSON.stringify(switches));
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:true});
 const narrow=await evaluate("({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})");
 assert(narrow.scroll<=narrow.width+2,'320px horizontal overflow: '+JSON.stringify(narrow));
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});

 const publicViews=await evaluate(`(()=>{const $=id=>document.getElementById(id);const visible=id=>getComputedStyle($(id)).display!=='none'&&$(id).getClientRects().length>0;return {home:document.body.dataset.view==='home',feed:visible('feedSection'),account:visible('account'),weekly:visible('weeklySection'),about:visible('about'),install:visible('installSection'),quiet:$('status').classList.contains('status-quiet'),filters:document.querySelector('.feed-filters').open};})()`);
 assert(publicViews?.home&&!publicViews.feed&&publicViews.quiet&&!publicViews.account&&!publicViews.weekly&&!publicViews.about&&!publicViews.install&&!publicViews.filters,'public home clutter regression: '+JSON.stringify(publicViews));
 const hiddenRoutes=['memberTools','notificationPanel','filesSection','clubSection','supportSection'];
 const menuLinks=await evaluate("Array.from(document.querySelectorAll('#drawer a')).map(a=>a.getAttribute('href'))");
 assert(hiddenRoutes.every(id=>!menuLinks.includes('#'+id))&&menuLinks.includes('?admin=1#account')&&['#account','#feedTitle','#musicSection','#storySection','#newsSection','#weeklySection','#installSection','#about'].every(x=>menuLinks.includes(x)),'all released modules have separate menu routes');
 for(const route of hiddenRoutes){await evaluate("location.hash="+JSON.stringify(route));await delay(160);const state=await evaluate("({hash:location.hash,view:document.body.dataset.view,visible:document.getElementById("+JSON.stringify(route)+").getClientRects().length>0})");assert(state.hash==='#home'&&state.view==='home'&&!state.visible,'retired route exposed '+route+': '+JSON.stringify(state));}
 assert(await evaluate("!document.getElementById('apkAvailability')"),'unavailable APK placeholder removed');
 await evaluate("location.hash='feedTitle'");
 let feedReady=false;for(let i=0;i<60;i++){feedReady=await evaluate("window.__testQueries?.includes('posts')&&document.body.dataset.view==='feed'");if(feedReady)break;await delay(100);}
 assert(feedReady&&await evaluate("!window.__testQueries.includes('member_stories')&&!window.__testQueries.includes('music_tracks')&&document.getElementById('feedSection').getClientRects().length>0"),'feed loads only on its own route');
 for(const [hash,view,id] of [['newsSection','news','newsSection'],['storySection','stories','storySection'],['musicSection','music','musicSection'],['installSection','install','installSection']]){
  await evaluate("location.hash="+JSON.stringify(hash));await delay(400);
  const state=await evaluate("({view:document.body.dataset.view,visible:document.getElementById("+JSON.stringify(id)+").getClientRects().length>0,feed:document.getElementById('feedSection').getClientRects().length>0,top:window.scrollY})");
  assert(state?.view===view&&state.visible&&!state.feed&&state.top===0,'navigation regression '+hash+': '+JSON.stringify(state));
 }
 await evaluate("location.hash='musicSection'");await delay(350);
 const catalog=await evaluate("({count:document.querySelectorAll('#musicList .music-card').length,featured:document.getElementById('musicFeatured').textContent,private:document.getElementById('musicList').textContent.includes('QA private draft')})");
 assert(catalog.count===2&&catalog.featured.includes('QA latest')&&!catalog.private,'modern catalog visibility: '+JSON.stringify(catalog));
 assert(await evaluate("document.querySelectorAll('#musicList [data-download-track]').length===1&&document.querySelector('#musicList .music-download-meta').textContent.includes('MP3')"),'download button permission and metadata');
 await evaluate("(()=>{const original=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__testMusicDownload={href:this.href,name:this.download};return;}return original.call(this);};document.querySelector('#musicList [data-download-track]').click()})()");
 let downloaded=false;for(let i=0;i<30;i++){downloaded=await evaluate("!!window.__testMusicDownload");if(downloaded)break;await delay(100);}
 assert(downloaded,'signed download link not opened');
 assert(await evaluate("window.__testMusicDownload.name==='آرزوی محال - original 01.MP3'&&window.__testMusicDownload.href.startsWith('blob:')&&document.querySelector('#musicList .music-download-meta').textContent.includes('۱ درخواست دانلود')"),'exact original filename and count');

 assert(await evaluate("!document.getElementById('musicHeroPlay').hidden&&document.querySelectorAll('#musicAlbumRail .music-album-chip').length===2"),'premium music hero and album rail');
 await evaluate("document.querySelector('#musicAlbumRail [data-album=\\\"Album B\\\"]').click()");
 assert(await evaluate("document.getElementById('musicAlbumFilter').value==='Album B'&&document.querySelector('#musicList h3').textContent==='QA older'"),'album collection shortcut');
 await evaluate("document.querySelector('#musicList .music-card-info').click()");
 assert(await evaluate("document.getElementById('musicDetailDialog').open&&document.getElementById('musicDetailTitle').textContent==='QA older'&&document.getElementById('musicDetailText').textContent.includes('Second lyric')"),'immersive lyrics/details');
 await evaluate("document.getElementById('musicDetailClose').click()");await delay(100);
 assert(await evaluate("!document.getElementById('musicDetailDialog').open"),'close detail dialog');
 await evaluate("document.querySelector('#musicAlbumRail [data-album=\\\"Album B\\\"]').click()");

 await evaluate("document.getElementById('musicAlbumFilter').value='Album B';document.getElementById('musicAlbumFilter').dispatchEvent(new Event('change'))");
 assert.equal(await evaluate("document.querySelectorAll('#musicList .music-card').length"),1,'album filter');
 await evaluate("document.getElementById('musicAlbumFilter').value='';document.getElementById('musicAlbumFilter').dispatchEvent(new Event('change'));document.getElementById('musicSearch').value='older';document.getElementById('musicSearch').dispatchEvent(new Event('input'))");
 assert.equal(await evaluate("document.querySelector('#musicList h3').textContent"),'QA older','music search');
 await evaluate("document.getElementById('musicSearch').value='';document.getElementById('musicSearch').dispatchEvent(new Event('input'));document.getElementById('musicViewMode').click()");
 assert(await evaluate("document.getElementById('musicList').classList.contains('is-list')"),'list view switch');
 await evaluate("document.getElementById('musicViewMode').click();document.getElementById('musicSort').value='old';document.getElementById('musicSort').dispatchEvent(new Event('change'))");
 assert.equal(await evaluate("document.querySelector('#musicList h3').textContent"),'QA older','music sort');
 await evaluate("document.querySelector('#musicFeatured [data-favorite-track]').click();document.getElementById('musicFavoritesToggle').click()");
 assert(await evaluate("document.querySelectorAll('#musicList [data-track-id]').length===1&&document.querySelector('#musicList h3').textContent==='QA latest'&&JSON.parse(localStorage.getItem('azad-music-favorites-v1')).length===1"),'favorite saved locally and filtered');
 await evaluate("document.querySelector('#musicList [data-favorite-track]').click()");
 assert(await evaluate("document.querySelectorAll('#musicList [data-track-id]').length===0&&JSON.parse(localStorage.getItem('azad-music-favorites-v1')).length===0"),'favorite removal updates filtered list');
 await evaluate("document.getElementById('musicFavoritesToggle').click()");
 assert(await evaluate("document.querySelectorAll('#musicList [data-track-id]').length===2"),'restore all tracks');
 assert(await evaluate("document.getElementById('musicCountdown').textContent.includes('QA future song')&&document.getElementById('musicDiscovery').textContent.includes('آثار ویژه')&&document.querySelector('#musicList [data-play-count]').textContent.includes('۷')"),'discovery countdown and play count');
 await evaluate("window.__qaReleaseAt=Date.now()+700;document.getElementById('musicSearchForm').requestSubmit()");await delay(250);
 const beforeDue=await evaluate("window.__testQueries.filter(t=>t==='music_tracks').length");
 let refreshedDue=false;for(let i=0;i<30;i++){await delay(100);refreshedDue=await evaluate("window.__testQueries.filter(t=>t==='music_tracks').length>"+beforeDue+"&&document.getElementById('musicCountdown').hidden");if(refreshedDue)break;}
 assert(refreshedDue,'expired release automatically refreshes catalog');
 await evaluate("window.__qaReleaseAt=Date.now()+3600000");
 await evaluate("(()=>{const m=document.getElementById('musicMoodFilter');m.value='sad';m.dispatchEvent(new Event('change'))})()");
 assert(await evaluate("document.querySelectorAll('#musicList [data-track-id]').length===1&&document.querySelector('#musicList h3').textContent==='QA older'"),'mood filtering');
 await evaluate("(()=>{const m=document.getElementById('musicMoodFilter');m.value='';m.dispatchEvent(new Event('change'));document.getElementById('musicPlaylistOpen').click();document.getElementById('musicPlaylistName').value='QA playlist';document.getElementById('musicPlaylistForm').requestSubmit()})()");
 assert(await evaluate("document.getElementById('musicPlaylistList').textContent.includes('QA playlist')"),'create personal playlist');
 await evaluate("document.getElementById('musicPlaylistClose').click();document.querySelector('#musicList [data-track-id] .music-card-actions button').click()");
 await evaluate("[...document.querySelectorAll('#musicDetailDialog button')].find(b=>b.textContent==='افزودن به پلی‌لیست').click()");await delay(100);
 await evaluate("[...document.querySelectorAll('#musicPlaylistList button')].find(b=>b.textContent==='افزودن آهنگ').click()");
 assert(await evaluate("JSON.parse(localStorage.getItem('azad-music-playlists-v1'))[0].ids.length===1&&document.getElementById('musicPlaylistList').textContent.includes('QA older')"),'playlist track persisted');
 await evaluate("location.hash='home'");await delay(180);
 assert(await evaluate("!document.getElementById('musicPlaylistDialog').open"),'playlist closes on navigation');
 await evaluate("location.hash='musicSection'");await delay(350);
 await evaluate("document.getElementById('musicPlaylistOpen').click()");
 await evaluate("document.getElementById('musicPlaylistClose').click()");
 assert(await evaluate("document.querySelector('#musicFeatured [data-like-track]').getAttribute('aria-pressed')==='false'"),'guest like initial state');
 await evaluate("document.querySelector('#musicFeatured [data-like-track]').click()");await delay(200);
 assert(await evaluate("(()=>{const b=document.querySelector('#musicFeatured [data-like-track]');const peers=[...document.querySelectorAll('[data-like-track]')].filter(x=>x.dataset.likeTrack===b.dataset.likeTrack);return peers.length>=2&&peers.every(x=>x.getAttribute('aria-pressed')==='true'&&x.textContent.includes('۱'))&&/^[0-9a-f]{64}$/.test(localStorage.getItem('azad-music-visitor-v1'))})()"),'guest like count and duplicate UI synchronized');
 await evaluate("document.querySelector('#musicFeatured [data-like-track]').click()");await delay(200);
 assert(await evaluate("document.querySelector('#musicFeatured [data-like-track]').getAttribute('aria-pressed')==='false'&&document.querySelector('#musicFeatured [data-like-track]').textContent.includes('۰')"),'guest can remove like');
 await evaluate("(()=>{const a=document.getElementById('musicAudioPlayer');a.play=async()=>{};a.load=()=>{};document.querySelector('#musicFeatured button').click()})()");
 await delay(250);
 assert(await evaluate("!document.getElementById('musicPlayer').hidden&&document.getElementById('musicNowTitle').textContent==='QA latest'&&document.getElementById('musicAudioPlayer').src.includes('test-a.mp3')"),'single music player selection');
 await evaluate("document.getElementById('musicPrev').click()");await delay(200);
 assert.equal(await evaluate("document.getElementById('musicNowTitle').textContent"),'QA older','previous track navigation');
 assert(await evaluate("!document.querySelector('#musicQuality option[value=low]').disabled&&!document.querySelector('#musicQuality option[value=medium]').disabled"),'available quality variants enabled');
 await evaluate("(()=>{const a=document.getElementById('musicAudioPlayer');Object.defineProperty(a,'currentTime',{configurable:true,value:12,writable:true});Object.defineProperty(a,'duration',{configurable:true,value:60});const q=document.getElementById('musicQuality');q.value='low';q.dispatchEvent(new Event('change'))})()");await delay(200);
 await evaluate("document.getElementById('musicAudioPlayer').dispatchEvent(new Event('loadedmetadata'))");
 assert(await evaluate("document.getElementById('musicAudioPlayer').src.includes('test-b-low.mp3')&&document.getElementById('musicAudioPlayer').currentTime===12&&localStorage.getItem('azad-music-quality')==='low'"),'quality switches actual source and preserves position');
 await evaluate("(()=>{const q=document.getElementById('musicQuality');q.value='original';q.dispatchEvent(new Event('change'))})()");await delay(200);
 await evaluate("(()=>{const a=document.getElementById('musicAudioPlayer');a.dispatchEvent(new Event('loadedmetadata'));delete a.currentTime;delete a.duration})()");
 assert(await evaluate("document.getElementById('musicAudioPlayer').src.includes('test-b.mp3')"),'original audio restored');
 await evaluate("document.getElementById('musicShuffle').click()");
 assert(await evaluate("document.getElementById('musicShuffle').getAttribute('aria-pressed')==='true'&&document.getElementById('musicPrev').disabled&&!document.getElementById('musicNext').disabled"),'shuffle starts at current track');
 await evaluate("document.getElementById('musicNext').click()");await delay(200);
 assert(await evaluate("document.getElementById('musicNowTitle').textContent==='QA latest'&&document.getElementById('musicNext').disabled"),'shuffle visits remaining track without immediate repeat');
 await evaluate("document.getElementById('musicPrev').click()");await delay(200);
 assert.equal(await evaluate("document.getElementById('musicNowTitle').textContent"),'QA older','shuffle previous uses stable history');
 await evaluate("document.getElementById('musicShuffle').click()");
 assert(await evaluate("document.getElementById('musicShuffle').getAttribute('aria-pressed')==='false'"),'shuffle can be disabled');
 await evaluate("document.getElementById('musicRepeat').click();window.__repeatPlays=0;document.getElementById('musicAudioPlayer').play=async()=>{window.__repeatPlays++};document.getElementById('musicAudioPlayer').dispatchEvent(new Event('ended'))");await delay(200);
 assert(await evaluate("document.getElementById('musicRepeat').dataset.mode==='one'&&document.getElementById('musicNowTitle').textContent==='QA older'&&window.__repeatPlays===1"),'single track repeats on ended');
 await evaluate("document.getElementById('musicRepeat').click();document.getElementById('musicAudioPlayer').dispatchEvent(new Event('ended'))");await delay(200);
 assert(await evaluate("document.getElementById('musicRepeat').dataset.mode==='album'&&document.getElementById('musicNowTitle').textContent==='QA older'&&window.__repeatPlays===2"),'album repeat does not cross into another album');
 await evaluate("document.getElementById('musicRepeat').click()");
 assert(await evaluate("document.getElementById('musicRepeat').dataset.mode==='off'&&document.getElementById('musicRepeat').getAttribute('aria-pressed')==='false'"),'repeat returns to off');
 await evaluate("document.getElementById('musicPlayerExpand').click()");
 assert(await evaluate("document.getElementById('musicDetailDialog').open&&document.getElementById('musicDetailTitle').textContent==='QA older'"),'now playing expanded details');
 assert(await evaluate("!window.QRCode"),'QR library remains lazy until requested');
 await evaluate("[...document.querySelectorAll('#musicDetailDialog button')].find(b=>b.textContent==='QR Code').click()");
 for(let i=0;i<30;i++){if(await evaluate("!!document.querySelector('#musicDetailDialog .music-qr canvas, #musicDetailDialog .music-qr img')"))break;await delay(100);}
 assert(await evaluate("document.querySelector('#musicDetailDialog .music-qr canvas, #musicDetailDialog .music-qr img')!==null"),'local QR rendered');
 await evaluate("window.__testMusicDownload=null;[...document.querySelectorAll('#musicDetailDialog button')].find(b=>b.textContent==='ساخت پوستر').click()");
 let posterReady=false;for(let i=0;i<30;i++){posterReady=await evaluate("window.__testMusicDownload?.name==='music-bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.png'&&window.__testMusicDownload.href.startsWith('blob:')");if(posterReady)break;await delay(100);}
 assert(posterReady,'automatic PNG poster export');
 assert(await evaluate("document.querySelector('#musicDetailDialog a[href*=artist]').href.includes('artist=QA%20artist')&&document.querySelector('#musicDetailDialog a[href*=album]').href.includes('album=Album%20B')"),'dedicated artist and album links');
 assert(await evaluate("document.querySelectorAll('#musicDetailDialog [data-stars]').length===5"),'five rating buttons');
 await evaluate("document.querySelector('#musicDetailDialog [data-stars=\"5\"]').click()");await delay(200);
 assert(await evaluate("document.querySelector('#musicDetailDialog [data-stars=\"5\"]').getAttribute('aria-pressed')==='true'&&document.querySelector('#musicDetailDialog .music-rating-summary').textContent.includes('۵ از ۵ (۱ رأی)')"),'guest rating recorded');
 await evaluate("document.querySelector('#musicDetailDialog [data-stars=\"3\"]').click()");await delay(200);
 assert(await evaluate("(()=>{const root=document.querySelector('#musicDetailDialog [data-rating-track]');return root.querySelector('[data-stars=\"3\"]').getAttribute('aria-pressed')==='true'&&[...document.querySelectorAll('[data-rating-track]')].filter(x=>x.dataset.ratingTrack===root.dataset.ratingTrack).every(x=>x.querySelector('.music-rating-summary').textContent.includes('۳ از ۵ (۱ رأی)'))})()"),'rating update does not add duplicate vote');
 await delay(100);
 assert(await evaluate("document.querySelector('.music-comments').textContent.includes('QA approved comment')&&!document.querySelector('.music-comments').textContent.includes('QA hidden comment')"),'only approved comments visible');
 await evaluate("(()=>{const f=document.querySelector('.music-comments form');f.querySelector('input').value='QA guest';f.querySelector('textarea').value='QA new comment';f.requestSubmit()})()");await delay(200);
 assert(await evaluate("document.querySelector('.music-comments [role=status]').textContent.includes('در انتظار تأیید')&&!document.querySelector('.music-comments').textContent.includes('QA new comment')"),'guest comment awaits moderation');
 assert(await evaluate("document.querySelectorAll('.music-lyric-line').length===2&&document.querySelector('.music-lyric-line[aria-current=true]')?.textContent==='Second lyric'"),'timed lyrics show first line');
 await evaluate("(()=>{const a=document.getElementById('musicAudioPlayer');Object.defineProperty(a,'currentTime',{configurable:true,value:6,writable:true});a.dispatchEvent(new Event('timeupdate'))})()");
 assert(await evaluate("document.querySelector('.music-lyric-line[aria-current=true]')?.textContent==='Next lyric'"),'timed lyrics follow playback position');
 await evaluate("(()=>{const a=document.getElementById('musicAudioPlayer');a.currentTime=1;a.dispatchEvent(new Event('seeked'));delete a.currentTime})()");
 assert(await evaluate("document.querySelector('.music-lyric-line[aria-current=true]')?.textContent==='Second lyric'"),'timed lyrics follow backwards seek');
 await evaluate("document.getElementById('musicDetailClose').click()");

 assert(await evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+2"),'music page mobile overflow');
 // Music 01: retain the same audio element/source during SPA navigation.
 await evaluate("window.__backgroundAudio=document.getElementById('musicAudioPlayer');window.__backgroundSource=window.__backgroundAudio.src;location.hash='home'");
 await delay(350);
 assert(await evaluate("document.body.dataset.view==='home'&&document.getElementById('musicAudioPlayer')===window.__backgroundAudio&&window.__backgroundAudio.src===window.__backgroundSource&&!document.getElementById('musicPlayer').hidden&&document.getElementById('musicPlayer').getClientRects().length===0"),'background audio survives while home remains uncluttered');
 assert(await evaluate("!('mediaSession' in navigator)||typeof MediaMetadata!=='function'||navigator.mediaSession.metadata?.title==='QA older'"),'phone media session track metadata');
 await evaluate("location.hash='newsSection'");await delay(350);
 assert(await evaluate("document.getElementById('musicPlayer').getClientRects().length>0"),'mini player available on other modules');
 await evaluate("document.getElementById('musicPlayerExpand').click()");
 await delay(350);
 assert(await evaluate("document.body.dataset.view==='music'&&document.getElementById('musicDetailDialog').open&&document.getElementById('musicDetailTitle').textContent==='QA older'"),'expand player from another public page');
 await evaluate("document.getElementById('musicDetailClose').click()");
 await evaluate("document.getElementById('musicPlayerClose').click()");
 assert(await evaluate("document.getElementById('musicPlayer').hidden&&!document.getElementById('musicAudioPlayer').hasAttribute('src')"),'player close cleanup');
 assert(await evaluate("!('mediaSession' in navigator)||navigator.mediaSession.metadata===null"),'phone media session cleared on close');
 await evaluate("(()=>{const buttons=[...document.querySelectorAll('#musicList [data-queue-track]')];buttons[0].click();buttons[0].click();buttons[1].click();document.getElementById('musicQueueLibrary').click()})()");
 assert(await evaluate("document.getElementById('musicQueueDialog').open&&document.querySelectorAll('.music-queue-row').length===2"),'personal queue prevents duplicate additions');
 await evaluate("document.querySelectorAll('.music-queue-row')[1].querySelector('button').click()");
 assert(await evaluate("document.querySelector('.music-queue-row strong').textContent==='QA latest'"),'queue reorder');
 await evaluate("document.getElementById('musicQueueStart').click()");await delay(200);
 assert(await evaluate("document.getElementById('musicNowTitle').textContent==='QA latest'&&!document.getElementById('musicQueueDialog').open"),'start personal queue');
 await evaluate("document.getElementById('musicAudioPlayer').dispatchEvent(new Event('ended'))");await delay(200);
 assert(await evaluate("document.getElementById('musicNowTitle').textContent==='QA older'"),'queue advances in personal order');
 await evaluate("document.getElementById('musicPrev').click()");await delay(200);
 assert(await evaluate("document.getElementById('musicNowTitle').textContent==='QA latest'"),'queue returns to previous track');
 await evaluate("document.getElementById('musicQueueOpen').click();document.getElementById('musicQueueClear').click()");
 assert(await evaluate("document.querySelectorAll('.music-queue-row').length===0"),'queue clear');
 await evaluate("document.getElementById('musicQueueClose').click();document.getElementById('musicPlayerClose').click()");
 await evaluate("location.hash='home'");await delay(200);
 assert(await evaluate("!document.getElementById('homeStoryBar')&&!document.getElementById('homeStoryPeople')&&!document.getElementById('feedSection').getClientRects().length"),'landing excludes all story and feed content');
 const storyReadsBefore=await evaluate("window.__testQueries.filter(t=>t==='member_stories').length");
 await evaluate("location.hash='storySection'");await delay(350);
 assert(await evaluate("window.__testQueries.filter(t=>t==='member_stories').length>"+storyReadsBefore+"&&document.querySelectorAll('#storyList .story-person').length===1"),'stories load on their own page and group by author');
 await evaluate("document.querySelector('#storyList .story-person').click()");
 assert(await evaluate("document.getElementById('storyViewer').open && document.getElementById('storyViewerBody').textContent==='QA story one'"),'story viewer failed');
 await evaluate("document.getElementById('storyNext').click()");
 assert(await evaluate("document.getElementById('storyViewerBody').textContent==='QA story two'"),'next story failed');
 await evaluate("document.getElementById('storyNext').click()");await delay(100);
 assert(await evaluate("!document.getElementById('storyViewer').open && document.querySelector('#storyList .story-person').dataset.seen==='true'"),'story completion failed');
 await evaluate("location.hash='myStories'");await delay(250);
 assert(await evaluate("location.hash==='#storySection'&&document.body.dataset.view==='stories'&&document.getElementById('storyForm').hidden&&document.getElementById('storyGuestHelp').hidden&&!document.getElementById('myStories').getClientRects().length"),'retired personal story route must open public stories');
 const privateFiles=await evaluate("document.getElementById('fileMemberTools').hidden");
 assert(privateFiles,'private file panel visible to guest');
 const openAppearance=()=>evaluate("document.getElementById('menuBtn').click();document.getElementById('appearanceOpen').click()");
 const appearanceState=()=>evaluate("({theme:document.documentElement.dataset.theme,layout:document.documentElement.dataset.layout,size:document.documentElement.dataset.textSize,open:document.getElementById('appearanceDialog').open,private:document.getElementById('moderationPanel').hidden,width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})");
 await openAppearance();
 let appearance=await appearanceState();assert(appearance.open&&appearance.theme==='neon','appearance open failed');
 for(const theme of ['light','forest','violet','ocean','sand','neon','system']){
  await evaluate("document.querySelector('[data-theme-option="+theme+"]').click()");
  appearance=await appearanceState();assert(theme==='system'?['light','neon'].includes(appearance.theme):appearance.theme===theme,'theme preview failed: '+theme);
  assert(appearance.private&&appearance.scroll<=appearance.width+2,'theme changed protected view or overflowed');
 }
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:true});
 await evaluate("document.querySelector('[data-size-option=larger]').click()");
 const dialogFit=await evaluate("({width:document.getElementById('appearanceDialog').clientWidth,scroll:document.getElementById('appearanceDialog').scrollWidth})");
 assert(dialogFit.scroll<=dialogFit.width+2,'appearance dialog horizontal overflow at 320px');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await evaluate("document.querySelector('[data-theme-option=forest]').click();document.querySelector('[data-layout-option=compact]').click();document.querySelector('[data-size-option=large]').click();document.getElementById('appearanceSave').click()");
 appearance=await appearanceState();assert(!appearance.open&&appearance.theme==='forest'&&appearance.layout==='compact'&&appearance.size==='large','save appearance failed');
 await openAppearance();await evaluate("document.querySelector('[data-theme-option=sand]').click();document.getElementById('appearanceClose').click()");await delay(100);
 appearance=await appearanceState();assert(appearance.theme==='forest'&&!appearance.open,'cancel must restore saved appearance');
 await openAppearance();await evaluate("document.getElementById('appearanceReset').click()");appearance=await appearanceState();assert(appearance.theme==='neon'&&appearance.layout==='classic'&&appearance.size==='normal','reset preview failed');await evaluate("document.getElementById('appearanceClose').click()");await delay(100);
 const directMusic=await cdp('Page.navigate',{url:target+'?direct=1#musicSection'});assert(!directMusic.errorText,'direct music navigation failed');
 let directReady=false;for(let i=0;i<60;i++){directReady=await evaluate("document.querySelectorAll('#musicList .music-card').length===2");if(directReady)break;await delay(100);}
 assert(directReady,'direct music did not load');
 assert(await evaluate("window.__testQueries.includes('music_tracks')&&!window.__testQueries.includes('posts')&&!window.__testQueries.includes('weekly_ideas')&&!window.__testQueries.includes('member_stories')"),'direct music boot must not request home feed, weekly or stories');
 const lyricsBase=target.replace('/index.html','/music/');
 await cdp('Page.navigate',{url:lyricsBase});
 let lyricsReady=false;for(let i=0;i<60;i++){lyricsReady=await evaluate("document.getElementById('query')&&!document.getElementById('query').disabled");if(lyricsReady)break;await delay(100);}
 assert(lyricsReady,'lyrics catalog failed to load');
 assert(await evaluate("document.querySelectorAll('#tracks article').length===2&&!document.getElementById('tracks').textContent.includes('QA private draft')"),'lyrics catalog public only');
 await evaluate("document.getElementById('query').value='كنار تو مي ماند';document.getElementById('query').dispatchEvent(new Event('input'))");
 assert(await evaluate("document.querySelectorAll('#tracks article').length===1&&document.getElementById('tracks').textContent.includes('QA latest')"),'Persian lyrics search normalization');
 await cdp('Page.navigate',{url:lyricsBase+'?track=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'});
 let lyricReady=false;for(let i=0;i<60;i++){lyricReady=await evaluate("document.getElementById('words')?.textContent.includes('دل من')");if(lyricReady)break;await delay(100);}
 assert(lyricReady,'direct song lyrics did not load');
 assert(await evaluate("document.getElementById('words').textContent==='دل من کنار تو می‌ماند'&&JSON.parse(document.getElementById('trackSchema').textContent).recordingOf.lyrics.text==='دل من کنار تو می‌ماند'"),'public lyrics and SEO omit timing tags');
 assert(await evaluate("document.title.includes('QA latest')&&document.querySelector('link[rel=canonical]').href.endsWith('?track=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')&&JSON.parse(document.getElementById('trackSchema').textContent)['@type']==='MusicRecording'"),'track-specific SEO metadata');
 assert.equal(await evaluate("document.title"),'QA latest custom SEO','custom SEO title');
 assert(await evaluate("document.getElementById('listen').getAttribute('href')==='/?song=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa#musicSection'"),'track player deep link');
 const shortToken=Buffer.from('aaaaaaaaaaaa4aaa8aaaaaaaaaaaaaaa','hex').toString('base64url');
 await cdp('Page.navigate',{url:lyricsBase+'?t='+shortToken});
 let shortReady=false;for(let i=0;i<60;i++){shortReady=await evaluate("document.getElementById('words')?.textContent.includes('دل من')");if(shortReady)break;await delay(100);}
 assert(shortReady&&await evaluate("document.querySelector('link[rel=canonical]').href.endsWith('?track=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')"),'compact link canonicalized');
 await cdp('Page.navigate',{url:lyricsBase+'?artist=QA%20artist'});
 let artistReady=false;for(let i=0;i<60;i++){artistReady=await evaluate("document.getElementById('catalog')?.querySelector('.intro p').textContent==='QA artist biography'");if(artistReady)break;await delay(100);}
 assert(artistReady&&await evaluate("document.querySelectorAll('#tracks article').length===2"),'artist biography page');
 await cdp('Page.navigate',{url:lyricsBase+'?album=Album%20A'});
 let albumReady=false;for(let i=0;i<60;i++){albumReady=await evaluate("document.getElementById('catalog')?.querySelector('.intro p').textContent==='QA album biography'");if(albumReady)break;await delay(100);}
 assert(albumReady&&await evaluate("document.querySelectorAll('#tracks article').length===1"),'dedicated album page');
 await cdp('Page.navigate',{url:lyricsBase+'?track=cccccccc-cccc-4ccc-8ccc-cccccccccccc'});
 let noindex=false;for(let i=0;i<60;i++){noindex=await evaluate("document.querySelector('meta[name=robots]')?.content==='noindex'");if(noindex)break;await delay(100);}
 assert(noindex&&await evaluate("!document.body.textContent.includes('SECRET DRAFT')&&document.getElementById('track').hidden"),'unpublished track excluded');
 await cdp('Page.navigate',{url:target+'?song=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa#musicSection'});
 let linkedSong=false;for(let i=0;i<60;i++){linkedSong=await evaluate("document.getElementById('musicDetailDialog')?.open&&document.getElementById('musicDetailTitle').textContent==='QA latest'");if(linkedSong)break;await delay(100);}
 assert(linkedSong,'direct link opens correct track player');
 // Exercise member login, full document reload, and explicit logout with the mock SDK.
 await cdp('Page.navigate',{url:target+'#account'});
 let memberReady=false;for(let i=0;i<60;i++){try{memberReady=await evaluate("document.body.dataset.view==='account'&&!document.getElementById('loginBtn').disabled&&!document.getElementById('signupBtn').disabled");if(memberReady)break;}catch{}await delay(200);}
 assert(memberReady,'public account route and controls enabled');
 assert(await evaluate("['email','password','loginBtn','signupBtn'].every(id=>document.getElementById(id).getClientRects().length>0)"),'member sign-in fields must actually be visible');
 await evaluate("document.getElementById('email').value='member@example.invalid';document.getElementById('password').value='mock-password-123';document.getElementById('loginForm').requestSubmit()");
 let memberSigned=false;for(let i=0;i<60;i++){memberSigned=await evaluate("document.getElementById('authPanel').hidden&&!document.getElementById('profilePanel').hidden&&!!localStorage.getItem('azad-member-auth-v2')");if(memberSigned)break;await delay(200);}
 assert(memberSigned,'verified member session persisted');
 await cdp('Page.reload',{ignoreCache:true});
 let memberRestored=false;for(let i=0;i<60;i++){try{memberRestored=await evaluate("document.getElementById('authPanel').hidden&&!document.getElementById('profilePanel').hidden&&document.getElementById('accountName').textContent==='عضو آزمون'");if(memberRestored)break;}catch{}await delay(200);}
 assert(memberRestored,'member session restored after full reload');
 assert(await evaluate("document.getElementById('profilePanel').getClientRects().length>0"),'restored member profile visible');
 await evaluate("document.getElementById('signOut').click()");
 let memberOut=false;for(let i=0;i<60;i++){memberOut=await evaluate("!document.getElementById('authPanel').hidden&&!localStorage.getItem('azad-member-auth-v2')");if(memberOut)break;await delay(200);}
 assert(memberOut,'logout clears persistent member session');
 const adminNav=await cdp('Page.navigate',{url:target+'?admin=1#account'});
 assert(!adminNav.errorText,'admin navigation failed: '+adminNav.errorText);
 let admin=null;
 for(let i=0;i<80;i++){try{admin=await evaluate("({ready:document.readyState,mode:document.body?.classList.contains('admin-mode'),status:document.getElementById('status')?.textContent||'',login:document.getElementById('loginBtn')?.disabled,signup:document.getElementById('signupBtn')?.disabled,reset:document.getElementById('resetRequest')?.disabled,panel:document.getElementById('moderationPanel')?.hidden,member:document.getElementById('memberTools')?.hidden})");if(admin?.mode&&admin.status.includes('ورود مدیریت آماده است'))break;}catch{}await delay(200);}
 assert(admin?.mode&&admin.status.includes('ورود مدیریت آماده است'),'admin boot failed: '+JSON.stringify(admin));
 assert.equal(admin.login,false,'staff login unavailable');
 assert.equal(admin.signup,true,'public signup enabled');
 assert.equal(admin.reset,true,'public recovery enabled');
 assert.equal(admin.panel,true,'admin data visible before sign-in');
 assert.equal(admin.member,true,'member tools visible');
 appearance=await appearanceState();assert(appearance.theme==='forest'&&appearance.layout==='compact'&&appearance.size==='large','guest appearance must persist after navigation');
 const passwordState=id=>evaluate("(()=>{const input=document.getElementById("+JSON.stringify(id)+");const toggle=document.querySelector('[data-password-toggle="+id+"]');return {type:input.type,value:input.value,pressed:toggle.getAttribute('aria-pressed'),buttonType:toggle.type,autocomplete:input.autocomplete,visible:toggle.getClientRects().length>0}})()");
 let pw=await passwordState('password');assert(pw.type==='password'&&pw.pressed==='false'&&pw.visible&&pw.buttonType==='button'&&pw.autocomplete==='current-password','initial login password controls');
 await evaluate("document.getElementById('password').value='mock-only-password';document.querySelector('[data-password-toggle=password]').click()");
 pw=await passwordState('password');assert(pw.type==='text'&&pw.pressed==='true'&&pw.value==='mock-only-password','show login password');
 await evaluate("document.querySelector('[data-password-toggle=password]').click()");
 pw=await passwordState('password');assert(pw.type==='password'&&pw.pressed==='false'&&pw.value==='mock-only-password','hide login password');
 await evaluate("document.querySelector('[data-password-toggle=password]').click()");
 await evaluate("document.getElementById('email').value='owner@example.invalid';document.getElementById('password').value='mock-only-password';document.getElementById('loginForm').requestSubmit()");
 let signedIn=null;
 const adminState=()=>evaluate("({panel:!document.getElementById('moderationPanel').hidden,dashboard:!document.getElementById('adminDashboard').hidden,view:document.body.dataset.adminView,visible:[...document.querySelectorAll('[data-admin-page]')].filter(e=>e.getClientRects().length).map(e=>e.dataset.adminPage),tiles:[...document.querySelectorAll('[data-admin-target]')].filter(e=>!e.hidden).length,account:document.getElementById('account').getClientRects().length>0,member:document.getElementById('memberTools').hidden})");
 for(let i=0;i<80;i++){signedIn=await adminState();if(signedIn?.panel&&signedIn.dashboard)break;await delay(200);}
 assert(signedIn?.panel&&signedIn.dashboard&&signedIn.tiles===15&&signedIn.visible.length===0&&!signedIn.account&&signedIn.member,'admin dashboard must display only navigation: '+JSON.stringify(signedIn));
 for(const page of ['invites','support','points','files','deletions']){
  assert(await evaluate("!document.querySelector('[data-admin-target="+page+"]')"),'unreleased admin tile still visible: '+page);
  await evaluate("location.hash="+JSON.stringify('admin-'+page));await delay(180);
  const state=await adminState();assert(state.dashboard&&state.view==='dashboard'&&state.visible.length===0,'retired admin route exposed: '+page);
 }
 const navigateAdminTest=async page=>{await evaluate("document.querySelector('[data-admin-target="+page+"]').click()");await delay(180);const state=await adminState();assert(state.view===page&&!state.dashboard&&(page==='security'?state.account&&state.visible.length===0:!state.account&&state.visible.length===1&&state.visible[0]===page),'admin page isolation: '+JSON.stringify(state));assert((await evaluate("location.hash"))==='#admin-'+page,'admin URL route');};
 const backAdminTest=async()=>{await evaluate("document.getElementById('adminBack').click()");await delay(100);const state=await adminState();assert(state.dashboard&&state.visible.length===0&&!state.account,'return to dashboard failed');};
 for(const page of ['profile','stories','notifications','archive','settings','staff','members','music','news','health','analytics','suspensions','reports','audit','security']){
  await navigateAdminTest(page);
  if(page==='archive'){
    assert(await evaluate("document.getElementById('archiveFrom').value.includes('/')&&document.getElementById('archiveTo').value.includes('/')"),'archive defaults to Persian today');
    await evaluate("document.querySelector('[data-jalali-target=archiveFrom]').click()");
    assert(await evaluate("!document.getElementById('jalaliDialog').hidden&&!document.getElementById('jalaliClear').getClientRects().length"),'required Persian calendar');
    await evaluate("document.getElementById('jalaliYear').value='1403';document.getElementById('jalaliYear').dispatchEvent(new Event('change'));document.getElementById('jalaliMonth').value='12';document.getElementById('jalaliMonth').dispatchEvent(new Event('change'))");
    assert.equal(await evaluate("document.querySelectorAll('#jalaliDays button').length"),30,'leap month days');
    await evaluate("document.querySelectorAll('#jalaliDays button')[29].click()");
    assert.equal(await evaluate("document.getElementById('archiveFrom').value"),'۱۴۰۳/۱۲/۳۰','Persian picker selection');
    await evaluate("document.getElementById('archiveFrom').value='۱۴۰۳/۱۲/۳۰';document.getElementById('archiveTo').value='۱۴۰۴/۰۱/۰۱';document.getElementById('archiveForm').requestSubmit()");
    await delay(120);
  }
  if(page==='music'){
    assert((await evaluate("document.getElementById('musicAdminList').textContent")).includes('هنوز آهنگی ثبت نشده'),'music manager load failed');
    assert.equal(await evaluate("document.getElementById('musicArtist').value"),'محمد حسین تقی پور');
    assert(await evaluate("document.getElementById('musicStatsPanel').textContent.includes('۳۰ روز گذشته')&&document.getElementById('musicStatsPanel').textContent.includes('نامشخص')"),'owner music analytics panel');
    await evaluate("(()=>{window.__qaSlowComments=true;const f=document.getElementById('musicCommentStatusFilter');f.value='pending';f.dispatchEvent(new Event('change'));f.value='approved';f.dispatchEvent(new Event('change'));})()");await delay(500);
    assert(await evaluate("document.getElementById('musicCommentAdminList').textContent.includes('QA approved comment')&&!document.getElementById('musicCommentAdminList').textContent.includes('QA hidden comment')"),'stale moderation response cannot replace current filter');
    await evaluate("window.__qaSlowComments=false;document.getElementById('musicCommentStatusFilter').value='pending'");
    await evaluate("document.querySelector('[data-jalali-target=musicRelease]').click()");
    assert(await evaluate("!document.getElementById('jalaliDialog').hidden&&!document.getElementById('jalaliClear').hidden"),'optional music date calendar');
    await evaluate("document.getElementById('jalaliYear').value='1405';document.getElementById('jalaliYear').dispatchEvent(new Event('change'));document.getElementById('jalaliMonth').value='9';document.getElementById('jalaliMonth').dispatchEvent(new Event('change'));document.querySelectorAll('#jalaliDays button')[21].click()");
    assert.equal(await evaluate("document.getElementById('musicRelease').value"),'۱۴۰۵/۰۹/۲۲','music date selection');
    assert(await evaluate("document.getElementById('jalaliDialog').hidden"),'calendar closes after selection');
    await evaluate("document.getElementById('musicRelease').value='14050922';document.getElementById('musicRelease').dispatchEvent(new Event('input',{bubbles:true}))");
    assert.equal(await evaluate("document.getElementById('musicRelease').value"),'1405/09/22','auto date separators');
    await evaluate("document.getElementById('musicRelease').value='۱۴۰۵٫۰۹٫۲۲';document.getElementById('musicRelease').dispatchEvent(new Event('blur'))");
    assert.equal(await evaluate("document.getElementById('musicRelease').value"),'۱۴۰۵/۰۹/۲۲','decimal separators normalized');
    await evaluate("document.getElementById('musicRelease').click()");
    assert(await evaluate("!document.getElementById('jalaliDialog').hidden&&document.getElementById('musicForm').contains(document.getElementById('jalaliDialog'))&&document.getElementById('jalaliDialog').getBoundingClientRect().height>0"),'date field opens visible inline calendar');
    await evaluate("document.getElementById('jalaliClose').click()");


    await evaluate("(()=>{document.getElementById('musicTitle').value='QA track';document.getElementById('musicLyrics').value='Synthetic lyric';const a=new DataTransfer(),c=new DataTransfer();a.items.add(new File([new Uint8Array(25000000)],'test.mp3',{type:'audio/mpeg'}));c.items.add(new File([new Uint8Array(4000000)],'test.jpg',{type:'image/jpeg'}));document.getElementById('musicAudio').files=a.files;document.getElementById('musicCover').files=c.files;document.getElementById('musicForm').requestSubmit()})()");
    let musicText='';for(let i=0;i<30;i++){musicText=await evaluate("document.getElementById('musicAdminList').textContent");if(musicText.includes('QA track'))break;await delay(100);}
    assert(musicText.includes('QA track')&&musicText.includes('پیش‌نویس'),'mock draft save failed: '+musicText);
    await evaluate("[...document.getElementById('musicAdminList').querySelectorAll('button')].find(b=>b.textContent==='ویرایش').click()");
    assert.equal(await evaluate("document.getElementById('musicRelease').value"),'۱۴۰۵/۰۹/۲۲','stored date roundtrip through editor');
    assert(await evaluate("document.getElementById('musicDownloadEnabled').checked"),'download permission defaults to enabled and persists');
    assert(await evaluate("!document.getElementById('musicOriginalNameEdit').hidden&&document.getElementById('musicOriginalName').value==='test.mp3'"),'original file name persists through upload');



    await evaluate("window.confirm=()=>true;[...document.getElementById('musicAdminList').querySelectorAll('button')].find(b=>b.textContent==='انتشار').click()");
    for(let i=0;i<30;i++){musicText=await evaluate("document.getElementById('musicAdminList').textContent");if(musicText.includes('منتشرشده'))break;await delay(100);}
    assert(musicText.includes('منتشرشده'),'mock publication failed: '+musicText);
    await evaluate("[...document.getElementById('musicAdminList').querySelectorAll('button')].find(b=>b.textContent==='لغو انتشار').click()");
    for(let i=0;i<30;i++){musicText=await evaluate("document.getElementById('musicAdminList').textContent");if(musicText.includes('پیش‌نویس'))break;await delay(100);}
    assert(musicText.includes('پیش‌نویس'),'mock unpublish failed');
    await evaluate("[...document.getElementById('musicAdminList').querySelectorAll('button')].find(b=>b.textContent==='حذف آهنگ').click()");
    for(let i=0;i<30;i++){musicText=await evaluate("document.getElementById('musicAdminList').textContent");if(musicText.includes('هنوز آهنگی ثبت نشده'))break;await delay(100);}
    assert(musicText.includes('هنوز آهنگی ثبت نشده'),'mock deletion failed');
  }
  if(page==='profile')assert((await evaluate("document.getElementById('staffCase').textContent")).includes('200001'),'staff profile failed');
  if(page==='staff')assert((await evaluate("document.getElementById('staffEmailList').textContent")).includes('owner@example.invalid'),'staff directory failed');
  if(page==='analytics')assert.equal(await evaluate("document.getElementById('dashboardStats').children.length"),6,'dashboard stats failed');
  if(page==='security'){
   let pw=await passwordState('newPassword');assert(pw.type==='password'&&pw.visible&&pw.autocomplete==='new-password','new password starts hidden');
   await evaluate("document.getElementById('newPassword').value='mock-new-password';document.querySelector('[data-password-toggle=newPassword]').click()");
   pw=await passwordState('newPassword');assert(pw.type==='text'&&pw.pressed==='true'&&pw.value==='mock-new-password','new password reveal failed');
   assert((await passwordState('password')).type==='password','password reveal must be independent');
   await backAdminTest();
   assert((await passwordState('newPassword')).type==='password','navigation must remask new password');
   await evaluate("document.getElementById('newPassword').value=''");
   continue;
  }
  await backAdminTest();
 }
 await navigateAdminTest('news');await backAdminTest();await evaluate("history.back()");await delay(250);assert.equal((await adminState()).view,'news','browser back route failed');await backAdminTest();
 appearance=await appearanceState();assert(appearance.theme==='violet'&&appearance.layout==='soft','account appearance did not load');
 await openAppearance();await evaluate("document.querySelector('[data-theme-option=ocean]').click();document.querySelector('[data-layout-option=magazine]').click();document.getElementById('appearanceSave').click()");await delay(300);
 appearance=await appearanceState();assert(!appearance.open&&appearance.theme==='ocean'&&appearance.layout==='magazine','account appearance save failed');
 const stored=await evaluate("JSON.parse(localStorage.getItem('azad.appearance.v1.account.11111111-1111-4111-8111-111111111111'))");assert(stored.theme==='ocean','account local fallback missing');
 await openAppearance();await evaluate("window.__testAppearanceOffline=true;document.querySelector('[data-theme-option=sand]').click();document.getElementById('appearanceSave').click()");await delay(200);
 const pending=await evaluate("localStorage.getItem('azad.appearance.v1.account.11111111-1111-4111-8111-111111111111.pending')");assert.equal(pending,'1','failed sync must keep pending selection');
 await evaluate("document.getElementById('adminLogout').click()");
 let signedOut=null;for(let i=0;i<40;i++){signedOut=await evaluate("({panel:document.getElementById('moderationPanel').hidden,owner:document.getElementById('ownerTools').hidden,mail:document.getElementById('staffEmailList').textContent,caseText:document.getElementById('staffCase').textContent})");if(signedOut?.panel&&signedOut.owner&&!signedOut.mail&&!signedOut.caseText)break;await delay(200);}
 assert(signedOut?.panel&&signedOut.owner&&!signedOut.mail&&!signedOut.caseText,'staff signout did not clear private data: '+JSON.stringify(signedOut));
 appearance=await appearanceState();assert(appearance.theme==='forest'&&appearance.layout==='compact','guest appearance not restored on logout');
 await evaluate("document.getElementById('email').value='owner@example.invalid';document.getElementById('password').value='mock-only-password';document.getElementById('loginForm').requestSubmit()");
 for(let i=0;i<80;i++){appearance=await appearanceState();if(!appearance.private&&appearance.theme==='sand')break;await delay(200);}
 assert(!appearance.private&&appearance.theme==='sand','unsynced selection was overwritten at next login');
 await openAppearance();await evaluate("window.__testAppearanceOffline=false;document.getElementById('appearanceSave').click()");await delay(300);
 assert.equal(await evaluate("localStorage.getItem('azad.appearance.v1.account.11111111-1111-4111-8111-111111111111.pending')"),null,'retry did not clear pending status');
 await evaluate("document.getElementById('adminLogout').click()");
 console.log('Public and staff login/logout mobile smoke passed with mock SDK; no live account, email, media, or push tests.');
}finally{
 if(socket)socket.close();
 if(browser&&browser.exitCode===null){browser.kill('SIGTERM');await Promise.race([new Promise(resolve=>browser.once('close',resolve)),delay(2000)]);if(browser.exitCode===null)browser.kill('SIGKILL');}
 await new Promise(resolve=>server.close(resolve));await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});
}
