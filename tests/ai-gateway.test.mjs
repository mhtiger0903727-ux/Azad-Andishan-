import {test} from 'node:test';
import assert from 'node:assert/strict';
let handler;
const settings=new Map([
 ['SUPABASE_URL','https://db.example.test'],['SUPABASE_ANON_KEY','anon'],
 ['AZAD_AI_JOB_SIGNING_KEY','test-only-secret-012345678901234567890123456789'],
]);
globalThis.Deno={env:{get:k=>settings.get(k)},serve:fn=>{handler=fn;}};
const realFetch=globalThis.fetch;
let role={role:'admin',is_owner:true,password_only:false},calls=[];
globalThis.fetch=async (url,options={})=>{
  calls.push([String(url),options]);
  if(String(url).endsWith('/auth/v1/user'))return Response.json({id:'owner-id',email_confirmed_at:'2026-01-01',is_anonymous:false});
  if(String(url).includes('/rest/v1/staff_roles'))return Response.json(role?[role]:[]);
  if(String(url).startsWith('https://queue.fal.run/')&&String(url).endsWith('/status'))return Response.json({status:'COMPLETED'});
  if(String(url).startsWith('https://queue.fal.run/')&&String(url).includes('/requests/'))return Response.json({images:[{url:'https://example.test/image.png'}]});
  if(String(url).startsWith('https://queue.fal.run/'))return Response.json({request_id:'abc-123'});
  if(String(url).startsWith('https://worker.example/'))return Response.json({state:'completed',text:'تست'});
  throw new Error('Unexpected mocked request '+url);
};
await import('../supabase/functions/azad-ai/index.ts');
const token='x.'+Buffer.from(JSON.stringify({aal:'aal2'})).toString('base64url')+'.x';
const invoke=(body,{auth=true,origin='https://azadandishan.com'}={})=>handler(new Request('https://edge.example/azad-ai',{method:'POST',headers:{origin,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}));
test('status is safely disabled when no explicit opt-in',async ()=>{
  const r=await invoke({action:'status'},{auth:false});
  assert.equal(r.status,200);assert.deepEqual((await r.json()).engines.cloud.modes,[]);
  assert.equal(calls.length,0);
});
test('foreign origin, anonymous request and non-owner are blocked',async ()=>{
  assert.equal((await invoke({action:'status'},{origin:'https://evil.example'})).status,403);
  assert.equal((await invoke({action:'generate',engine:'cloud',mode:'image',prompt:'test'},{auth:false})).status,401);
  role={role:'member',is_owner:false};assert.equal((await invoke({action:'access'})).status,403);
  role={role:'admin',is_owner:true,password_only:false};
});
test('queue submission validates inputs and signed polling',async ()=>{
  settings.set('AZAD_AI_ENABLED','true');settings.set('FAL_KEY','mock-key');
  assert.equal((await invoke({action:'generate',engine:'cloud',mode:'video',prompt:'test',duration:16})).status,400);
  const r=await invoke({action:'generate',engine:'cloud',mode:'image',prompt:'mountains',imageSize:'square_hd'});
  assert.equal(r.status,200);const j=await r.json();assert.equal(j.state,'queued');assert.ok(j.ticket);
  const submit=calls.find(c=>c[0].includes('fal-ai/flux/schnell'));assert.equal(JSON.parse(submit[1].body).enable_safety_checker,true);
  assert.equal((await invoke({action:'poll',ticket:j.ticket+'x'})).status,400);
  const p=await invoke({action:'poll',ticket:j.ticket});assert.equal(p.status,200);assert.deepEqual((await p.json()).media,[{kind:'image',url:'https://example.test/image.png'}]);
});
test('independent worker is opt-in and does not fall back',async ()=>{
  settings.set('AZAD_AI_WORKER_URL','https://worker.example');settings.set('AZAD_AI_WORKER_TOKEN','mock-token');settings.set('AZAD_AI_SELF_MODES','chat');
  const r=await invoke({action:'generate',engine:'self',mode:'chat',prompt:'hello'});
  assert.equal(r.status,200);assert.equal((await r.json()).text,'تست');
  assert.equal((await invoke({action:'generate',engine:'self',mode:'image',prompt:'test'})).status,503);
});
test('stale or insufficient AAL is rejected',async ()=>{
  const low='x.'+Buffer.from(JSON.stringify({aal:'aal1'})).toString('base64url')+'.x';
  const r=await handler(new Request('https://edge.example',{method:'POST',headers:{Authorization:'Bearer '+low},body:JSON.stringify({action:'access'})}));
  assert.equal(r.status,403);
});
