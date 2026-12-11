import webpush from "npm:web-push@3.6.7";
const hosts=new Set(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']);
const bytes=(s:string)=>new TextEncoder().encode(s);
async function sameSecret(a:string,b:string){if(!a||!b)return false;const key=await crypto.subtle.importKey('raw',bytes(b),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);const mac=await crypto.subtle.sign('HMAC',key,bytes('azad-dispatch'));const supplied=await crypto.subtle.importKey('raw',bytes(a),{name:'HMAC',hash:'SHA-256'},false,['verify']);return crypto.subtle.verify('HMAC',supplied,mac,bytes('azad-dispatch'));}
Deno.serve(async(req:Request)=>{
 const reply=(status:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(req.method!=='POST')return reply(405,{error:'method'});
 if(Deno.env.get('AZAD_PUSH_ENABLED')!=='true')return reply(503,{error:'push_disabled'});
 const token=Deno.env.get('AZAD_PUSH_DISPATCH_TOKEN')||'';
 if(!await sameSecret(req.headers.get('x-dispatch-token')||'',token))return reply(403,{error:'forbidden'});
 const url=Deno.env.get('SUPABASE_URL')||'',service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'',publicKey=Deno.env.get('AZAD_VAPID_PUBLIC')||'',privateKey=Deno.env.get('AZAD_VAPID_PRIVATE')||'',subject=Deno.env.get('AZAD_VAPID_SUBJECT')||'';
 if(!url||!service||!publicKey||!privateKey||!subject)return reply(503,{error:'configuration_missing'});
 const headers={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
 try{
  webpush.setVapidDetails(subject,publicKey,privateKey);
  const batch=await fetch(url+'/rest/v1/rpc/claim_push_jobs',{method:'POST',headers,body:'{}',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!batch.ok)return reply(503,{error:'queue_unavailable'});
  const jobs=await batch.json();let sent=0,failed=0;
  // Never transmit message text, names, account ids or links in push payloads.
  await Promise.all(jobs.map(async(j:{subscription_id:string,endpoint:string,p256dh:string,auth_secret:string})=>{
    try{const u=new URL(j.endpoint);if(u.protocol!=='https:'||!hosts.has(u.hostname)||u.port||u.username||u.password||u.hash)throw Error('endpoint');
      await webpush.sendNotification({endpoint:j.endpoint,keys:{p256dh:j.p256dh,auth:j.auth_secret}},JSON.stringify({kind:'new_activity'}),{TTL:60,timeout:8000});sent++;
    }catch(e){failed++;const status=(e as {statusCode?:number})?.statusCode;if((status===404||status===410)&&/^[0-9a-f-]{36}$/.test(j.subscription_id))await fetch(url+'/rest/v1/push_subscriptions?id=eq.'+j.subscription_id,{method:'DELETE',headers,redirect:'error',signal:AbortSignal.timeout(8000)}).catch(()=>{});}
  }));
  return reply(200,{sent,failed});
 }catch{return reply(503,{error:'dispatch_unavailable'});}
});