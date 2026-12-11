// Media endpoint. Fail closed unless owner-controlled scanner and deployment settings are configured.
// No user-controlled outbound URL, no secret keys or file contents in logs.
const MAX=20*1024*1024;
const types=new Set(['image/jpeg','image/png','image/webp','video/mp4','audio/mpeg','audio/mp4','audio/ogg','audio/webm','application/pdf']);
const uuid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function ascii(b:Uint8Array,start:number,len:number){return String.fromCharCode(...b.slice(start,start+len));}
function signature(b:Uint8Array,t:string){
 if(b.length<12)return false;
 if(t==='image/jpeg')return b[0]===255&&b[1]===216&&b[2]===255;
 if(t==='image/png')return [137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v);
 if(t==='image/webp')return ascii(b,0,4)==='RIFF'&&ascii(b,8,4)==='WEBP';
 if(t==='video/mp4'||t==='audio/mp4')return ascii(b,4,4)==='ftyp';
 if(t==='audio/webm')return b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3;
 if(t==='audio/ogg')return ascii(b,0,4)==='OggS';
 if(t==='audio/mpeg')return ascii(b,0,3)==='ID3'||(b[0]===255&&(b[1]&224)===224);
 if(t==='application/pdf')return ascii(b,0,5)==='%PDF-';
 return false;
}
async function bounded(body:ReadableStream<Uint8Array>|null,max:number){
 if(!body)throw new Error('empty');const reader=body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw new Error('size');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}return bytes;
}
Deno.serve(async(req:Request)=>{
 const allowed=Deno.env.get('AZAD_ALLOWED_ORIGIN')||'';
 const origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Origin':origin===allowed?allowed:'null','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type, x-post-id, x-action, x-media-kind','Access-Control-Allow-Methods':'POST, OPTIONS'};
 const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers});
 if(!allowed||origin!==allowed)return reply(403,{error:'origin_not_allowed'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'method'});
 if(Deno.env.get('AZAD_MEDIA_ENABLED')!=='true')return reply(503,{error:'media_not_enabled'});
 const url=Deno.env.get('SUPABASE_URL')||'',anon=Deno.env.get('SUPABASE_ANON_KEY')||'',service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
 const scanner=Deno.env.get('AZAD_SCANNER_URL')||'',scannerToken=Deno.env.get('AZAD_SCANNER_TOKEN')||'';
 if(!url||!anon||!service||!scanner.startsWith('https://')||!scannerToken)return reply(503,{error:'media_configuration_missing'});
 const auth=req.headers.get('authorization')||'';
 if(!auth.startsWith('Bearer '))return reply(401,{error:'auth_required'});
 const postId=req.headers.get('x-post-id')||'';
 const kind=req.headers.get('x-media-kind')||'post';if(!['post','direct','group'].includes(kind))return reply(400,{error:'invalid_kind'});
 const bucket=kind==='post'?'azad-media':'azad-chat-media',table=kind==='post'?'posts':kind==='direct'?'direct_messages':'group_messages',ownerColumn=kind==='post'?'author_id':'sender_id',metaTable=kind==='post'?'post_media':'message_media';
 if(!uuid(postId))return reply(400,{error:'invalid_post'});
 const svc={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
 const adminFetch=(path:string,init:RequestInit={})=>fetch(url+path,{...init,headers:{...svc,...(init.headers||{})},redirect:'error',signal:AbortSignal.timeout(20000)});
 const cleanObject=async(path:string)=>adminFetch('/storage/v1/object/'+bucket,{method:'DELETE',body:JSON.stringify({prefixes:[path]})});
 let uploadedPath='';
 try{
  const verified=await fetch(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!verified.ok)return reply(401,{error:'auth_required'});
  const user=await verified.json();if(!uuid(user.id)||!user.email_confirmed_at)return reply(403,{error:'confirmed_account_required'});
  const probe=await fetch(url+'/rest/v1/member_session_status?select=ready',{headers:{apikey:anon,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!probe.ok||(await probe.json())[0]?.ready!==true)return reply(403,{error:'live_mfa_session_required'});
  const uid=user.id,action=req.headers.get('x-action')||'upload';
  const postRes=await adminFetch('/rest/v1/'+table+'?select=id,'+ownerColumn+'&id=eq.'+postId);
  if(!postRes.ok)return reply(503,{error:'database_unavailable'});
  const posts=await postRes.json();if(posts.length&&posts[0][ownerColumn]!==uid)return reply(403,{error:'not_owner'});
  if(action==='cleanup'){
   if(posts.length)return reply(409,{error:'delete_post_before_cleanup'});
   // Only the authenticated user's own deleted-post prefix, and only unreferenced objects.
   const rate=await adminFetch('/rest/v1/rpc/consume_media_upload',{method:'POST',body:JSON.stringify({p_actor:uid})});
   if(!rate.ok||await rate.json()!==true)return reply(429,{error:'rate_limit'});
   const prefix=uid+'/'+postId;
   const listing=await adminFetch('/storage/v1/object/list/'+bucket,{method:'POST',body:JSON.stringify({prefix,limit:100,offset:0})});
   if(!listing.ok)return reply(503,{error:'storage_unavailable'});
   const objects=await listing.json();let removed=0;
   for(const obj of objects){if(!uuid(obj.name))continue;const path=prefix+'/'+obj.name;
     const check=await adminFetch('/rest/v1/'+metaTable+'?select=id&object_path=eq.'+encodeURIComponent(path));
     if(!check.ok)return reply(503,{error:'database_unavailable'});
     if((await check.json()).length===0){const del=await cleanObject(path);if(del.ok)removed++;}
   }
   return reply(200,{removed});
  }
  if(action!=='upload'||posts.length!==1)return reply(403,{error:'not_owner'});
  const visible=await fetch(url+'/rest/v1/'+table+'?select=id&id=eq.'+postId,{headers:{apikey:anon,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(10000)});if(!visible.ok||(await visible.json()).length!==1)return reply(403,{error:'parent_unavailable'});
  const type=(req.headers.get('content-type')||'').split(';')[0].toLowerCase();
  if(!types.has(type)||(kind==='post'&&type==='audio/webm'))return reply(415,{error:'type_not_allowed'});
  const declared=Number(req.headers.get('content-length')||0);if(declared>MAX)return reply(413,{error:'file_too_large'});
  const rate=await adminFetch('/rest/v1/rpc/consume_media_upload',{method:'POST',body:JSON.stringify({p_actor:uid})});
  if(!rate.ok||await rate.json()!==true)return reply(429,{error:'rate_limit'});
  const suspension=await adminFetch('/rest/v1/suspensions?select=user_id&user_id=eq.'+uid+'&until_at=gt.'+encodeURIComponent(new Date().toISOString()));
  if(!suspension.ok||(await suspension.json()).length)return reply(403,{error:'account_unavailable'});
  let bytes:Uint8Array;try{bytes=await bounded(req.body,MAX);}catch{return reply(413,{error:'invalid_size'});}
  if(!signature(bytes,type))return reply(415,{error:'signature_mismatch'});
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
  // Scanner must be an owner-approved HTTPS service. Fail closed on all errors.
  const scan=await fetch(scanner,{method:'POST',headers:{Authorization:'Bearer '+scannerToken,'Content-Type':type,'X-Content-SHA256':digest},body:bytes,redirect:'error',signal:AbortSignal.timeout(25000)});
  if(!scan.ok)return reply(503,{error:'scan_unavailable'});
  const verdict=JSON.parse(new TextDecoder().decode(await bounded(scan.body,4096)));
  if(verdict.clean!==true||verdict.sha256!==digest)return reply(422,{error:'file_rejected'});
  const path=uid+'/'+postId+'/'+crypto.randomUUID();
  const upload=await adminFetch('/storage/v1/object/'+bucket+'/'+path,{method:'POST',headers:{'Content-Type':type,'x-upsert':'false','cache-control':'60'},body:bytes});
  if(!upload.ok)return reply(503,{error:'storage_unavailable'});
  uploadedPath=path;
  const relation=kind==='post'?{post_id:postId,scan_status:'clean'}:kind==='direct'?{direct_message_id:postId}:{group_message_id:postId};
  const meta=await adminFetch('/rest/v1/'+metaTable,{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({...relation,uploader_id:uid,object_path:path,mime_type:type,bytes:bytes.length})});
  if(!meta.ok){const check=await adminFetch('/rest/v1/'+metaTable+'?select=id&object_path=eq.'+encodeURIComponent(path));if(check.ok&&(await check.json()).length===0)await cleanObject(path);return reply(409,{error:'quota_or_post_unavailable'});}
  uploadedPath='';return reply(201,{uploaded:true});
 }catch{if(uploadedPath){try{const check=await adminFetch('/rest/v1/'+metaTable+'?select=id&object_path=eq.'+encodeURIComponent(uploadedPath));if(check.ok&&(await check.json()).length===0)await cleanObject(uploadedPath);}catch{/* inaccessible orphan remains for maintenance */}}return reply(503,{error:'operation_unavailable'});}
});