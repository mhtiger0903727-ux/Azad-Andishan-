// Independent gateway: secrets are managed in Supabase, never exposed in the browser.
// @ts-nocheck
const origins=new Set(['https://azadandishan.com','https://www.azadandishan.com']);
const env=n=>Deno.env.get(n)||'';
const modes=['chat','search','image','video','music'];
const endpoints={image:'fal-ai/flux/schnell',video:'minimax/h3-max/text-to-video',music:'mureka/v9.5/generate/song'};
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new HttpError(status,message);};
const encoder=new TextEncoder(),decoder=new TextDecoder();
function httpsUrl(value){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u:null;}catch{return null;}
}
function config(){
  const enabled=env('AZAD_AI_ENABLED')==='true';
  const selfUrl=httpsUrl(env('AZAD_AI_WORKER_URL'));
  const selfModes=env('AZAD_AI_SELF_MODES').split(',').map(s=>s.trim()).filter(s=>modes.includes(s));
  const signed=env('AZAD_AI_JOB_SIGNING_KEY').length>=32;
  const max=Number(env('AZAD_AI_MAX_VIDEO_SECONDS'));
  return {
    cloud:{modes:enabled?[...(env('OPENAI_API_KEY')&&env('AZAD_AI_OPENAI_MODEL')?['chat','search']:[]),...(env('FAL_KEY')&&signed?['image','video','music']:[])]:[],maxVideoSeconds:15},
    self:{modes:enabled&&selfUrl&&env('AZAD_AI_WORKER_TOKEN')&&signed?selfModes:[],maxVideoSeconds:Number.isInteger(max)&&max>0?max:15},
  };
}
async function provider(url,options={},timeout=35000){
  let r;
  try{r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(timeout)});}catch{fail(502,'ارتباط با موتور برقرار نشد؛ برای درخواست‌های ساخت فایل ابتدا سوابق موتور را بررسی کنید.');}
  if(!r.ok){
    if(r.status===429)fail(429,'موتور به سقف مصرف یا تعداد درخواست رسیده است.');
    if(r.status===402)fail(402,'اعتبار موتور پردازش کافی نیست.');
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
    if(obj.uid!==uid||obj.exp<Date.now()||!['self','cloud'].includes(obj.engine)||!modes.includes(obj.mode)||!/^[-_a-zA-Z0-9]{1,120}$/.test(obj.id))throw Error();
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
function normalized(r){
  const text=typeof r.text==='string'?r.text.slice(0,80000):undefined;
  const sources=Array.isArray(r.sources)?r.sources.slice(0,30).filter(s=>httpsUrl(s.url)).map(s=>({url:s.url,title:typeof s.title==='string'?s.title.slice(0,250):s.url})):[];
  const media=Array.isArray(r.media)?r.media.slice(0,8).filter(a=>['image','video','audio'].includes(a.kind)&&httpsUrl(a.url)).map(a=>({kind:a.kind,url:a.url})):[];
  if(!text&&!sources.length&&!media.length)fail(502,'موتور خروجی قابل نمایش نداد.');
  return {state:'completed',text,sources,media};
}
async function language(mode,args){
  const model=env('AZAD_AI_OPENAI_MODEL');
  const instructions='You are Azad Andishan AI. Answer in the user’s language. Be accurate, thoughtful and transparent about uncertainty. '+(mode==='search'?'Use web search and cite sources. ':args.depth==='creative'?'Offer creative and original ideas. ':args.depth==='deep'?'Provide a thorough, structured analysis and a clear conclusion. ':'');
  const request={model,instructions,input:args.prompt,store:false,max_output_tokens:args.depth==='deep'?6000:3000};
  if(mode==='search'){request.tools=[{type:'web_search'}];request.tool_choice='required';}
  const r=await provider('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+env('OPENAI_API_KEY'),'Content-Type':'application/json'},body:JSON.stringify(request)},65000);
  const parts=(r.output||[]).flatMap(o=>o.type==='message'?o.content||[]:[]).filter(c=>c.type==='output_text');
  const sources=parts.flatMap(c=>(c.annotations||[]).filter(a=>a.type==='url_citation').map(a=>({url:a.url,title:a.title})));
  return normalized({text:parts.map(c=>c.text).join('\n\n'),sources});
}
const falHeaders=()=>({Authorization:'Key '+env('FAL_KEY'),'Content-Type':'application/json'});
const falRoot=mode=>'https://queue.fal.run/'+endpoints[mode].split('/').slice(0,2).join('/');
async function cloudSubmit(mode,args,uid){
  if(mode==='chat'||mode==='search')return await language(mode,args);
  const r=await provider('https://queue.fal.run/'+endpoints[mode]+'?fal_max_queue_length=3',{method:'POST',headers:{...falHeaders(),'X-Fal-No-Retry':'1'},body:JSON.stringify(args)});
  if(!/^[-_a-zA-Z0-9]{1,120}$/.test(r.request_id||''))fail(502,'شناسه موتور نامعتبر بود.');
  return {state:'queued',ticket:await makeTicket({uid,engine:'cloud',mode,id:r.request_id})};
}
async function cloudPoll(job){
  if(!endpoints[job.mode]||!env('FAL_KEY'))fail(503,'موتور در دسترس نیست.');
  const root=falRoot(job.mode)+'/requests/'+encodeURIComponent(job.id);
  const check=await provider(root+'/status',{headers:falHeaders()});
  if(check.status!=='COMPLETED')return {state:check.status==='IN_QUEUE'?'queued':'running'};
  if(check.error)fail(422,'موتور پردازش فایل را کامل نکرد.');
  const out=await provider(root,{headers:falHeaders()});
  if(job.mode==='image')return normalized({media:(out.images||[]).map(a=>({kind:'image',url:a.url}))});
  if(job.mode==='video')return normalized({media:[{kind:'video',url:out.video?.url}]});
  return normalized({media:[{kind:'audio',url:out.wav_audio?.url||out.flac_audio?.url||out.audio?.url}]});
}
const workerHeaders=()=>({Authorization:'Bearer '+env('AZAD_AI_WORKER_TOKEN'),'Content-Type':'application/json'});
function workerPath(path){const u=httpsUrl(env('AZAD_AI_WORKER_URL'));if(!u||u.search||u.hash)fail(503,'موتور اختصاصی پیکربندی نشده است.');return u.href.replace(/\/$/,'')+path;}
async function selfSubmit(mode,args,uid){
  const r=await provider(workerPath('/v1/jobs'),{method:'POST',headers:workerHeaders(),body:JSON.stringify({mode,input:args})});
  if(r.state==='completed')return normalized(r);
  if(!['queued','running'].includes(r.state)||!/^[-_a-zA-Z0-9]{1,120}$/.test(r.id||''))fail(502,'شناسه موتور اختصاصی نامعتبر است.');
  return {state:r.state,ticket:await makeTicket({uid,engine:'self',mode,id:r.id})};
}
async function selfPoll(job){
  const r=await provider(workerPath('/v1/jobs/'+encodeURIComponent(job.id)),{headers:workerHeaders()});
  if(r.state==='completed')return normalized(r);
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
    if(!Object.values(engines).some(e=>e.modes.length))fail(503,'موتور هوش مصنوعی هنوز فعال نشده است.');
    if(body.action==='generate'){
      const engine=body.engine;if(!['self','cloud'].includes(engine))fail(400,'موتور نامعتبر است.');
      const args=input(body,engines[engine]);
      return respond(engine==='cloud'?await cloudSubmit(body.mode,args,uid):await selfSubmit(body.mode,args,uid));
    }
    if(body.action==='poll'){
      const job=await readTicket(body.ticket,uid);
      if(!engines[job.engine].modes.includes(job.mode))fail(503,'موتور در دسترس نیست.');
      return respond(job.engine==='cloud'?await cloudPoll(job):await selfPoll(job));
    }
    fail(400,'عملیات نامعتبر است.');
  }catch(err){
    if(err instanceof HttpError)return respond({error:err.message},err.status);
    return respond({error:'خطای داخلی؛ دوباره تلاش کنید.'},500);
  }
});
