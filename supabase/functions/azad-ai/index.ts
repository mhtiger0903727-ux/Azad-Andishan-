// Independent gateway: secrets are managed in Supabase, never exposed in the browser.
// @ts-nocheck
const origins=new Set(['https://azadandishan.com','https://www.azadandishan.com']);
const env=n=>Deno.env.get(n)||'';
const modes=['chat','search','image','video','music'];
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new HttpError(status,message);};
const encoder=new TextEncoder(),decoder=new TextDecoder();
function httpsUrl(value){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u:null;}catch{return null;}
}
function config(){
  const enabled=env('AZAD_AI_ENABLED')==='true'&&env('AZAD_AI_TRAINED_MODEL_READY')==='true';
  const selfUrl=httpsUrl(env('AZAD_AI_WORKER_URL'));
  const selfModes=[...new Set(env('AZAD_AI_SELF_MODES').split(',').map(s=>s.trim()).filter(s=>modes.includes(s)))];
  const signed=env('AZAD_AI_JOB_SIGNING_KEY').length>=32;
  const max=Number(env('AZAD_AI_MAX_VIDEO_SECONDS'));
  const workerReady=!!(selfUrl&&!selfUrl.search&&!selfUrl.hash&&env('AZAD_AI_WORKER_TOKEN').length>=32);
  const readyModes=enabled&&workerReady&&signed?selfModes:[];
  const memory=workerReady&&env('AZAD_AI_MEMORY_ENABLED')==='true';
  const knowledge=workerReady&&env('AZAD_AI_KNOWLEDGE_ENABLED')==='true';
  return {
    self:{modes:readyModes,planner:readyModes.length>0&&env('AZAD_AI_PLANNER_ENABLED')==='true',memory,knowledge,maxVideoSeconds:Number.isInteger(max)&&max>0?max:15},
  };
}
async function provider(url,options={},timeout=35000){
  let r;
  try{r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(timeout)});}catch{fail(502,'ارتباط با موتور برقرار نشد؛ برای درخواست‌های ساخت فایل ابتدا سوابق موتور را بررسی کنید.');}
  if(!r.ok){
    if(r.status===429)fail(429,'موتور به سقف مصرف یا تعداد درخواست رسیده است.');
    if(r.status===402)fail(502,'موتور اختصاصی پاسخ موفق نداد.');
    if(r.status===401||r.status===403)fail(503,'دسترسی موتور پردازش تأیید نشد.');
    if(r.status===400||r.status===422)fail(422,'موتور درخواست را نپذیرفت. متن و تنظیمات را بررسی کنید.');
    fail(502,'موتور پردازش پاسخ موفق نداد.');
  }
  try{return await r.json();}catch{fail(502,'پاسخ موتور نامعتبر بود.');}
}
async function owner(req){
  const token=(req.headers.get('authorization')||'').match(/^Bearer (\S+)$/i)?.[1];
  if(!token)fail(401,'ابتدا وارد حساب مدیریت شوید.');
  const url=env('SUPABASE_URL'),key=env('SUPABASE_ANON_KEY')||JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS')||'{}').default;
  if(!url||!key)fail(503,'اتصال احراز هویت پیکربندی نشده است.');
  const headers={apikey:key,Authorization:'Bearer '+token};
  const u=await fetch(url+'/auth/v1/user',{headers,redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!u.ok)fail(401,'نشست ورود معتبر نیست.');
  const user=await u.json();
  if(!user.id||!user.email_confirmed_at||user.is_anonymous)fail(403,'ایمیل تأییدشده لازم است.');
  // The user's own authenticated REST session enforces existing restrictive session RLS.
  const path='/rest/v1/staff_roles?select=role,password_only,is_owner&user_id=eq.'+encodeURIComponent(user.id);
  const check=await fetch(url+path,{headers,redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!check.ok)fail(403,'دسترسی مدیریت تأیید نشد.');
  const rows=await check.json(),role=rows[0];
  if(!role||role.role!=='admin'||role.is_owner!==true)fail(403,'این نسخه تنها برای مالک سایت فعال است.');
  // The token was verified by Auth above. Honor the existing AAL/password-only policy.
  let claims;try{claims=JSON.parse(decoder.decode(unbase64(token.split('.')[1])));}catch{fail(401,'نشست نامعتبر است.');}
  const verifiedFactor=user.factors?.some(f=>f.status==='verified');
  if(claims.aal!=='aal2'&&!(claims.aal==='aal1'&&role.password_only===true&&!verifiedFactor))fail(403,'تأیید دومرحله‌ای لازم است.');
  return user.id;
}
function base64(b){return btoa(String.fromCharCode(...b)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');}
function unbase64(s){const str=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(str+'='.repeat((4-str.length%4)%4)),c=>c.charCodeAt(0));}
async function signingKey(){
  const raw=env('AZAD_AI_JOB_SIGNING_KEY');if(raw.length<32)fail(503,'امضای درخواست‌ها تنظیم نشده است.');
  return crypto.subtle.importKey('raw',encoder.encode(raw),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
async function makeTicket(payload){
  const p=base64(encoder.encode(JSON.stringify({...payload,exp:Date.now()+86400000})));
  return p+'.'+base64(new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey(),encoder.encode(p))));
}
async function readTicket(value,uid){
  if(typeof value!=='string'||value.length>2400)fail(400,'شناسه درخواست نامعتبر است.');
  try{
    const [p,s,...rest]=value.split('.');
    if(!p||!s||rest.length||!await crypto.subtle.verify('HMAC',await signingKey(),unbase64(s),encoder.encode(p)))throw Error();
    const obj=JSON.parse(decoder.decode(unbase64(p)));
    if(obj.uid!==uid||obj.exp<Date.now()||obj.engine!=='self'||!modes.includes(obj.mode)||!/^[-_a-zA-Z0-9]{1,120}$/.test(obj.id))throw Error();
    return obj;
  }catch{fail(400,'شناسه درخواست معتبر نیست یا منقضی شده است.');}
}
function select(value,allowed,defaultValue){
  if(value===undefined||value===null||value==='')return defaultValue;
  if(!allowed.includes(value))fail(400,'یکی از تنظیمات نامعتبر است.');
  return value;
}
function integer(value,min,max,defaultValue){
  if(value===undefined||value===null||value==='')return defaultValue;
  if(!Number.isInteger(value)||value<min||value>max)fail(400,'مدت درخواست خارج از محدوده موتور است.');
  return value;
}
function input(body,engineInfo){
  const mode=body.mode;
  if(!engineInfo.modes.includes(mode))fail(503,'این قابلیت هنوز روی موتور انتخابی فعال نشده است.');
  const lyrics=typeof body.lyrics==='string'?body.lyrics.trim():'';
  const prompt=typeof body.prompt==='string'?body.prompt.trim():'';
  const max=mode==='music'?(lyrics?1024:2000):8000;
  if(!prompt||prompt.length>max||lyrics.length>5000)fail(400,'طول متن درخواست نامعتبر است.');
  if(mode==='chat'||mode==='search')return {prompt,depth:select(body.depth,['normal','deep','creative'],'normal')};
  if(mode==='image')return {prompt,image_size:select(body.imageSize,['square_hd','landscape_16_9','portrait_16_9'],'square_hd'),enable_safety_checker:true,num_images:1};
  if(mode==='video')return {prompt,duration:integer(body.duration,1,engineInfo.maxVideoSeconds,10),resolution:select(body.resolution,['480P','768P'],'768P'),aspect_ratio:select(body.ratio,['16:9','9:16','1:1'],'16:9'),enable_safety_checker:true};
  return {prompt,lyrics:lyrics||null,gender:select(body.voice,['female','male'],null),duration:integer(body.songDuration,120,300,null),output_format:select(body.format,['mp3','wav','flac'],'mp3'),enable_safety_checker:true};
}
function normalized(r,mode,memoryOptIn=false){
  const text=typeof r.text==='string'?r.text.slice(0,80000):undefined;
  const sources=Array.isArray(r.sources)?r.sources.slice(0,30).filter(s=>httpsUrl(s.url)).map(s=>({url:s.url,title:typeof s.title==='string'?s.title.slice(0,250):s.url})):[];
  const media=Array.isArray(r.media)?r.media.slice(0,8).filter(a=>['image','video','audio'].includes(a.kind)&&httpsUrl(a.url)).map(a=>({kind:a.kind,url:a.url})):[];
  if(!text&&!sources.length&&!media.length)fail(502,'موتور خروجی قابل نمایش نداد.');
  const engine=mode==='chat'&&r.engine==='azad-local-reasoning-v1'?'azad-local-reasoning-v1':undefined;
  const m=r.memory;
  const memory=memoryOptIn&&mode==='chat'&&m&&Number.isInteger(m.retrieved)&&m.retrieved>=0&&m.retrieved<=5&&Number.isInteger(m.included)&&m.included>=0&&m.included<=m.retrieved&&typeof m.saved==='boolean'?{retrieved:m.retrieved,included:m.included,saved:m.saved}:undefined;
  return {state:'completed',text,sources,media,engine,memory};
}
const workerHeaders=()=>({Authorization:'Bearer '+env('AZAD_AI_WORKER_TOKEN'),'Content-Type':'application/json'});
function workerPath(path){const u=httpsUrl(env('AZAD_AI_WORKER_URL'));if(!u||u.search||u.hash)fail(503,'موتور اختصاصی پیکربندی نشده است.');return u.href.replace(/\/$/,'')+path;}
// A plan is an advisory result, never a job or authorization to execute.
async function selfPlan(body,info){
  if(!info.planner)fail(503,'انتخاب خودکار ابزار هنوز فعال نشده است.');
  const prompt=typeof body.prompt==='string'?body.prompt.trim():'';
  if(!prompt||prompt.length>8000)fail(400,'طول متن درخواست نامعتبر است.');
  const r=await provider(workerPath('/v1/plan'),{method:'POST',headers:workerHeaders(),body:JSON.stringify({prompt,allowed_modes:info.modes})});
  const mapping=new Map([...modes.map(m=>[m,m]),['calculation','chat'],['audio','audio'],['voice_conversion',null],['clarify',null]]);
  const reasons=['explicit_intent','exact_arithmetic','informational_question','classifier_chat','ambiguous','multiple_intents','negated_request','unsupported_voice','unsupported_action','not_configured'];
  const bad=()=>fail(502,'پیشنهاد موتور تصمیم‌گیری نامعتبر است.');
  if(!r||r.version!=='azad-planner-v1'||!mapping.has(r.intent)||r.mode!==mapping.get(r.intent)||!reasons.includes(r.reason))bad();
  if(r.intent==='clarify'?r.status!=='clarify':r.intent==='voice_conversion'?r.status!=='unavailable':r.intent==='audio'?r.status!=='local':!['ready','unavailable'].includes(r.status))bad();
  if(r.status==='ready'&&!info.modes.includes(r.mode))bad();
  const confirmation=r.status==='ready'||r.status==='local';
  if(r.confirmation_required!==confirmation)bad();
  return {version:r.version,intent:r.intent,mode:r.mode,status:r.status,reason:r.reason,confirmation_required:confirmation};
}
// Only the authenticated Supabase owner ID is passed to the private memory service.
async function selfMemory(body,info,uid){
  if(!info.memory)fail(503,'حافظه اختصاصی هنوز فعال نشده است.');
  const action=body.operation,req={action,owner:uid};
  if(action==='list')req.offset=integer(body.offset,0,149,0);
  else if(action==='note'){
    if(typeof body.text!=='string'||!body.text.trim()||body.text.trim().length>2000)fail(400,'متن یادداشت نامعتبر است.');
    req.text=body.text.trim();
  }else if(action==='delete'){
    if(typeof body.id!=='string'||!/^[a-f0-9]{32}$/.test(body.id))fail(400,'شناسه یادداشت نامعتبر است.');
    req.id=body.id;
  }else if(action==='clear'){
    if(body.confirm!==true)fail(400,'تأیید حذف تمام حافظه لازم است.');
    req.confirm=true;
  }else fail(400,'درخواست حافظه نامعتبر است.');
  const r=await provider(workerPath('/v1/memory'),{method:'POST',headers:workerHeaders(),body:JSON.stringify(req)});
  const bad=()=>fail(502,'پاسخ حافظه نامعتبر است.');
  if(!r||typeof r!=='object')bad();
  if(action==='list'){
    if(!Array.isArray(r.records)||r.records.length>15||!(r.next_offset===null||(Number.isInteger(r.next_offset)&&r.next_offset===req.offset+15&&r.next_offset<150)))bad();
    const records=r.records.map(x=>{
      if(!x||typeof x.id!=='string'||!/^[a-f0-9]{32}$/.test(x.id)||!['turn','note'].includes(x.kind)||typeof x.prompt!=='string'||x.prompt.length>16000||typeof x.response!=='string'||x.response.length>16000||!Number.isSafeInteger(x.created)||x.created<0)bad();
      return {id:x.id,kind:x.kind,prompt:x.prompt,response:x.response,created:x.created};
    });
    return {records,next_offset:r.next_offset};
  }
  if(action==='note'){
    if(typeof r.id!=='string'||!/^[a-f0-9]{32}$/.test(r.id))bad();
    return {id:r.id};
  }
  if(!Number.isInteger(r.deleted)||r.deleted<0||r.deleted>(action==='delete'?1:150))bad();
  return {deleted:r.deleted};
}
// Mirror the small evidence protocol for independent response validation.
function factDigits(s){return s.replace(/[۰-۹٠-٩]/g,c=>String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(c)%10));}
function factKey(s){
  if(typeof s!=='string')return null;
  const normalized=factDigits(s.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[‌‍]/g,' ').replace(/ـ/g,'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')).trim().replace(/\s+/g,' ');
  return normalized.length>=1&&normalized.length<=60&&/^[\p{L}\p{N}_ -]+$/u.test(normalized)&&/[\p{L}\p{N}]/u.test(normalized)?normalized:null;
}
function parseFactLine(line){
  const parts=line.split('|').map(x=>x.trim());
  if(parts.length!==3||!['fact','واقعیت'].includes(parts[0].toLowerCase()))return null;
  const key=factKey(parts[1]),number=factDigits(parts[2]).replace('−','-');
  if(!key||!(/^-?[0-9]{1,7}$/).test(number)||Math.abs(Number(number))>1000000)return null;
  return {key,value:Number(number)};
}
// Knowledge uses only owner-approved local excerpts, not a neural generation job.
async function selfKnowledge(body,info,uid){
  if(!info.knowledge)fail(503,'موتور دانش اختصاصی هنوز فعال نشده است.');
  const action=body.operation,req={action,owner:uid};
  const text=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max||v.includes('\0'))fail(400,'متن منبع یا پرسش نامعتبر است.');return v.trim();};
  const idOk=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
  const digestOk=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  if(action==='list')req.offset=integer(body.offset,0,199,0);
  else if(action==='search')req.query=text(body.query,1000);
  else if(action==='analyze'){
    if(!['verify','sum'].includes(body.analysis)||!Array.isArray(body.keys)||body.keys.length!==(body.analysis==='verify'?1:2))fail(400,'نوع تحلیل یا نام داده نامعتبر است.');
    req.operation=body.analysis;req.keys=body.keys.map(v=>factKey(text(v,60)));
    if(req.keys.some(v=>!v)||new Set(req.keys).size!==req.keys.length)fail(400,'نام داده‌ها نامعتبر یا تکراری است.');
  }
  else if(action==='add'){
    if(body.confirm!==true)fail(400,'تأیید بررسی و مجوز منبع لازم است.');
    req.title=text(body.title,200);req.url=text(body.url,2000);req.rights=text(body.rights,400);req.body=text(body.body,8000);req.confirm=true;
    if(!httpsUrl(req.url)||/[\\\s]/.test(req.url))fail(400,'نشانی منبع باید HTTPS معتبر باشد.');
  }else if(action==='delete'||action==='get'){
    if(!idOk(body.id))fail(400,'شناسه منبع نامعتبر است.');
    req.id=body.id;
  }else if(action==='seed'){
    if(body.confirm!==true)fail(400,'تأیید افزودن خلاصه‌های پروژه لازم است.');
    req.confirm=true;
  }else fail(400,'درخواست موتور دانش نامعتبر است.');
  const payload=JSON.stringify(req);
  if(encoder.encode(payload).length>=25000)fail(413,'حجم متن منبع بیش از حد مجاز است.');
  const r=await provider(workerPath('/v1/knowledge'),{method:'POST',headers:workerHeaders(),body:payload});
  const bad=()=>fail(502,'پاسخ موتور دانش نامعتبر است.');
  if(!r||typeof r!=='object')bad();
  const validMeta=x=>x&&typeof x.title==='string'&&x.title.length<=400&&typeof x.url==='string'&&x.url.length<=4000&&httpsUrl(x.url)&&typeof x.rights==='string'&&x.rights.length<=800&&digestOk(x.sha256);
  if(action==='list'){
    if(!Array.isArray(r.records)||r.records.length>15||!(r.next_offset===null||(Number.isInteger(r.next_offset)&&r.next_offset===req.offset+15&&r.next_offset<200)))bad();
    return {records:r.records.map(x=>{
      if(!validMeta(x)||!idOk(x.id)||!Number.isSafeInteger(x.created)||x.created<0||!Number.isInteger(x.characters)||x.characters<1||x.characters>8000)bad();
      return {id:x.id,title:x.title,url:x.url,rights:x.rights,sha256:x.sha256,characters:x.characters,created:x.created};
    }),next_offset:r.next_offset};
  }
  if(action==='get'){
    if(r.record===null)return {record:null};
    const x=r.record;
    if(!validMeta(x)||x.id!==req.id||!Number.isSafeInteger(x.created)||x.created<0||typeof x.body!=='string'||!x.body||Array.from(x.body).length>8000)bad();
    const actualDigest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(x.body)))).map(n=>n.toString(16).padStart(2,'0')).join('');
    if(actualDigest!==x.sha256)bad();
    return {record:{id:x.id,title:x.title,url:x.url,rights:x.rights,sha256:x.sha256,created:x.created,body:x.body}};
  }
  if(action==='search'){
    if(!Array.isArray(r.matches)||r.matches.length>6||!['matches','no_match'].includes(r.status)||r.status!==(r.matches.length?'matches':'no_match'))bad();
    const matches=r.matches.map(x=>{
      if(!validMeta(x)||!idOk(x.source_id)||!Number.isInteger(x.start)||!Number.isInteger(x.end)||x.start<0||x.end>8000||x.end<=x.start||x.end-x.start>700||typeof x.excerpt!=='string'||Array.from(x.excerpt).length!==x.end-x.start||!Array.isArray(x.matched_terms)||x.matched_terms.length<1||x.matched_terms.length>32||x.matched_terms.some(v=>typeof v!=='string'||!v||v.length>128))bad();
      return {source_id:x.source_id,title:x.title,url:x.url,rights:x.rights,sha256:x.sha256,start:x.start,end:x.end,excerpt:x.excerpt,matched_terms:x.matched_terms};
    });
    const source_count=new Set(matches.map(x=>x.source_id)).size;
    if(r.source_count!==source_count)bad();
    return {status:r.status,matches,source_count};
  }
  if(action==='analyze'){
    if(r.operation!==req.operation||!Array.isArray(r.keys)||r.keys.length!==req.keys.length||r.keys.some((v,i)=>v!==req.keys[i])||
      !Array.isArray(r.matches)||r.matches.length>20||!Array.isArray(r.refs))bad();
    if(r.state==='too_many'){
      if(r.value!==null||r.refs.length||r.matches.length||r.source_count!==0)bad();
      return {state:'too_many',value:null,refs:[],matches:[],source_count:0,operation:r.operation,keys:r.keys};
    }
    const matches=r.matches.map(x=>{
      if(!validMeta(x)||!idOk(x.source_id)||!Number.isInteger(x.start)||!Number.isInteger(x.end)||x.start<0||x.end>8000||x.end<=x.start||x.end-x.start>200||typeof x.excerpt!=='string'||Array.from(x.excerpt).length!==x.end-x.start||!req.keys.includes(x.key)||!Number.isInteger(x.value)||Math.abs(x.value)>1000000)bad();
      const p=parseFactLine(x.excerpt);
      if(!p||p.key!==x.key||p.value!==x.value)bad();
      return {source_id:x.source_id,title:x.title,url:x.url,rights:x.rights,sha256:x.sha256,start:x.start,end:x.end,excerpt:x.excerpt,key:x.key,value:x.value};
    });
    const source_count=new Set(matches.map(x=>x.source_id)).size;
    const values=req.keys.map(key=>new Set(matches.filter(m=>m.key===key).map(m=>m.value)));
    const state=values.some(v=>v.size>1)?'conflict':values.some(v=>!v.size)||source_count<2?'insufficient':req.operation==='verify'?'consistent':'combined';
    const value=['consistent','combined'].includes(state)?values.reduce((sum,v)=>sum+[...v][0],0):null;
    const refs=matches.map((_,i)=>i+1);
    if(r.state!==state||r.value!==value||r.source_count!==source_count||r.refs.length!==refs.length||r.refs.some((v,i)=>v!==refs[i]))bad();
    return {state,value,refs,matches,source_count,operation:r.operation,keys:r.keys};
  }
  if(action==='add'){
    if(!idOk(r.id)||!digestOk(r.sha256)||!Number.isInteger(r.passages)||r.passages<1||r.passages>100)bad();
    return {id:r.id,sha256:r.sha256,passages:r.passages};
  }
  if(action==='seed'){
    if(!Number.isInteger(r.added)||!Number.isInteger(r.skipped)||r.added<0||r.skipped<0||r.added+r.skipped!==10)bad();
    return {added:r.added,skipped:r.skipped};
  }
  if(!Number.isInteger(r.deleted)||r.deleted<0||r.deleted>1)bad();
  return {deleted:r.deleted};
}
async function selfSubmit(mode,args,uid,memoryOptIn=false){
  const r=await provider(workerPath('/v1/jobs'),{method:'POST',headers:workerHeaders(),body:JSON.stringify({mode,input:args,...(memoryOptIn?{memory_owner:uid}:{})})});
  if(r.state==='completed')return normalized(r,mode,memoryOptIn);
  if(!['queued','running'].includes(r.state)||!/^[-_a-zA-Z0-9]{1,120}$/.test(r.id||''))fail(502,'شناسه موتور اختصاصی نامعتبر است.');
  return {state:r.state,ticket:await makeTicket({uid,engine:'self',mode,id:r.id,...(memoryOptIn?{memory:true}:{})})};
}
async function selfPoll(job){
  const r=await provider(workerPath('/v1/jobs/'+encodeURIComponent(job.id)),{headers:workerHeaders()});
  if(r.state==='completed')return normalized(r,job.mode,job.memory===true);
  if(!['queued','running'].includes(r.state))fail(422,'موتور اختصاصی پردازش را کامل نکرد.');
  return {state:r.state};
}
Deno.serve(async req=>{
  const origin=req.headers.get('origin')||'',headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info'};
  if(origins.has(origin))headers['Access-Control-Allow-Origin']=origin;
  const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(origin&&!origins.has(origin))return respond({error:'Origin not allowed'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return respond({error:'Method not allowed'},405);
  try{
    const raw=await req.text();if(raw.length>25000)fail(413,'درخواست بیش از حد بزرگ است.');
    let body;try{body=JSON.parse(raw);}catch{fail(400,'پاسخ ورودی نامعتبر است.');}
    if(!body||typeof body!=='object'||Array.isArray(body))fail(400,'درخواست نامعتبر است.');
    const engines=config();
    if(body.action==='status')return respond({engines});
    const uid=await owner(req);
    if(body.action==='access')return respond({allowed:true});
    if(body.action==='memory')return respond(await selfMemory(body,engines.self,uid));
    if(body.action==='knowledge')return respond(await selfKnowledge(body,engines.self,uid));
    if(body.action==='generate'&&body.engine!=='self')fail(400,'فقط موتور اختصاصی مجاز است.');
    if(!engines.self.modes.length)fail(503,'موتور هوش مصنوعی هنوز فعال نشده است.');
    if(body.action==='plan')return respond(await selfPlan(body,engines.self));
    if(body.action==='generate'){
      const engine='self';
      const args=input(body,engines[engine]);
      if(body.memory!==undefined&&typeof body.memory!=='boolean')fail(400,'تنظیم حافظه نامعتبر است.');
      const memoryOptIn=body.memory===true;
      if(memoryOptIn&&body.mode!=='chat')fail(400,'حافظه فقط برای گفتگو مجاز است.');
      if(memoryOptIn&&!engines.self.memory)fail(503,'حافظه اختصاصی هنوز فعال نشده است.');
      return respond(await selfSubmit(body.mode,args,uid,memoryOptIn));
    }
    if(body.action==='poll'){
      const job=await readTicket(body.ticket,uid);
      if(!engines[job.engine].modes.includes(job.mode))fail(503,'موتور در دسترس نیست.');
      return respond(await selfPoll(job));
    }
    fail(400,'عملیات نامعتبر است.');
  }catch(err){
    if(err instanceof HttpError)return respond({error:err.message},err.status);
    return respond({error:'خطای داخلی؛ دوباره تلاش کنید.'},500);
  }
});
