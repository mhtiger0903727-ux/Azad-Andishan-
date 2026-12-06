// Self-service account erasure only. Disabled until retention and recovery tests pass.
const uuid=(s:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
function claims(token:string){const segment=token.split('.')[1];return JSON.parse(atob(segment.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(segment.length/4)*4,'=')));}
Deno.serve(async(req:Request)=>{
 const allowed=Deno.env.get('AZAD_ALLOWED_ORIGIN')||'',origin=req.headers.get('origin')||'';
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Origin':origin===allowed?allowed:'null','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
 const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers});
 if(!allowed||origin!==allowed)return reply(403,{error:'origin_not_allowed'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'method'});
 if(Deno.env.get('AZAD_ACCOUNT_DELETE_ENABLED')!=='true')return reply(503,{error:'deletion_not_enabled'});
 const url=Deno.env.get('SUPABASE_URL')||'',anon=Deno.env.get('SUPABASE_ANON_KEY')||'',service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
 const auth=req.headers.get('authorization')||'';
 if(!url||!anon||!service)return reply(503,{error:'configuration_missing'});
 if(!auth.startsWith('Bearer '))return reply(401,{error:'auth_required'});
 const adminFetch=(path:string,init:RequestInit={})=>fetch(url+path,{...init,headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',...(init.headers||{})},redirect:'error',signal:AbortSignal.timeout(15000)});
 try{
  const verified=await fetch(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!verified.ok)return reply(401,{error:'auth_required'});
  const user=await verified.json();if(!uuid(user.id)||!user.email_confirmed_at)return reply(403,{error:'confirmed_account_required'});
  const probe=await fetch(url+'/rest/v1/member_session_status?select=ready',{headers:{apikey:anon,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(10000)});if(!probe.ok||(await probe.json())[0]?.ready!==true)return reply(403,{error:'live_mfa_session_required'});
  // Only inspect claims after Auth has validated this exact bearer token.
  const c=claims(auth.slice(7)),now=Math.floor(Date.now()/1000);
  if(c.sub!==user.id||c.aal!=='aal2'||typeof c.exp!=='number'||c.exp<=now||!Array.isArray(c.amr)||!c.amr.some((a:{method?:string,timestamp?:number})=>['totp','mfa/totp'].includes(a.method||'')&&typeof a.timestamp==='number'&&a.timestamp<=now+5&&a.timestamp>=now-300))return reply(403,{error:'recent_mfa_required'});
  const reader=req.body?.getReader();if(!reader)return reply(400,{error:'confirmation_required'});
  const chunks:Uint8Array[]=[];let total=0;try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>256){await reader.cancel();return reply(413,{error:'request_too_large'});}chunks.push(value);}}finally{reader.releaseLock();}
  const raw=new Uint8Array(total);let offset=0;for(const x of chunks){raw.set(x,offset);offset+=x.length;}
  const data=JSON.parse(new TextDecoder().decode(raw));
  if(data.confirmation!=='DELETE'||Object.keys(data).length!==1)return reply(400,{error:'confirmation_required'});
  const uid=user.id;
  const [request,groups,media,objects,chatMedia,chatObjects]=await Promise.all([
   adminFetch('/rest/v1/account_deletion_requests?select=user_id&user_id=eq.'+uid),
   adminFetch('/rest/v1/chat_groups?select=id&owner_id=eq.'+uid+'&limit=1'),
   adminFetch('/rest/v1/post_media?select=id&uploader_id=eq.'+uid+'&limit=1'),
   adminFetch('/storage/v1/object/list/azad-media',{method:'POST',body:JSON.stringify({prefix:uid,limit:1,offset:0})}),
   adminFetch('/rest/v1/message_media?select=id&uploader_id=eq.'+uid+'&limit=1'),
   adminFetch('/storage/v1/object/list/azad-chat-media',{method:'POST',body:JSON.stringify({prefix:uid,limit:1,offset:0})})
  ]);
  if(!request.ok||!groups.ok||!media.ok||!objects.ok||!chatMedia.ok||!chatObjects.ok)return reply(503,{error:'precheck_unavailable'});
  if(!(await request.json()).length)return reply(409,{error:'deletion_request_required'});
  if((await groups.json()).length||(await media.json()).length||(await objects.json()).length||(await chatMedia.json()).length||(await chatObjects.json()).length)return reply(409,{error:'remove_owned_groups_and_media_first'});
  // The target comes only from the verified caller, never from request data.
  const deleted=await adminFetch('/auth/v1/admin/users/'+uid,{method:'DELETE',body:JSON.stringify({should_soft_delete:false})});
  if(!deleted.ok)return reply(503,{error:'deletion_failed'});
  return reply(200,{deleted:true});
 }catch{return reply(503,{error:'operation_unavailable'});}
});