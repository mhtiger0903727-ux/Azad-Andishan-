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
  const readyModes=enabled&&selfUrl&&!selfUrl.search&&!selfUrl.hash&&env('AZAD_AI_WORKER_TOKEN').length>=32&&signed?selfModes:[];
  return {
    self:{modes:readyModes,planner:readyModes.length>0&&env('AZAD_AI_PLANNER_ENABLED')==='true',maxVideoSeconds:Number.isInteger(max)&&max>0?max:15},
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
function normalized(r,mode){
  const text=typeof r.text==='string'?r.text.slice(0,80000):undefined;
  const sources=Array.isArray(r.sources)?r.sources.slice(0,30).filter(s=>httpsUrl(s.url)).map(s=>({url:s.url,title:typeof s.title==='string'?s.title.slice(0,250):s.url})):[];
  const media=Array.isArray(r.media)?r.media.slice(0,8).filter(a=>['image','video','audio'].includes(a.kind)&&httpsUrl(a.url)).map(a=>({kind:a.kind,url:a.url})):[];
  if(!text&&!sources.length&&!media.length)fail(502,'موتور خروجی قابل نمایش نداد.');
  const engine=mode==='chat'&&r.engine==='azad-local-reasoning-v1'?'azad-local-reasoning-v1':undefined;
  return {state:'completed',text,sources,media,engine};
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
async function selfSubmit(mode,args,uid){
  const r=await provider(workerPath('/v1/jobs'),{method:'POST',headers:workerHeaders(),body:JSON.stringify({mode,input:args})});
  if(r.state==='completed')return normalized(r,mode);
  if(!['queued','running'].includes(r.state)||!/^[-_a-zA-Z0-9]{1,120}$/.test(r.id||''))fail(502,'شناسه موتور اختصاصی نامعتبر است.');
  return {state:r.state,ticket:await makeTicket({uid,engine:'self',mode,id:r.id})};
}
async function selfPoll(job){
  const r=await provider(workerPath('/v1/jobs/'+encodeURIComponent(job.id)),{headers:workerHeaders()});
  if(r.state==='completed')return normalized(r,job.mode);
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
    if(body.action==='generate'&&body.engine!=='self')fail(400,'فقط موتور اختصاصی مجاز است.');
    if(!engines.self.modes.length)fail(503,'موتور هوش مصنوعی هنوز فعال نشده است.');
    if(body.action==='plan')return respond(await selfPlan(body,engines.self));
    if(body.action==='generate'){
      const engine='self';
      const args=input(body,engines[engine]);
      return respond(await selfSubmit(body.mode,args,uid));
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
