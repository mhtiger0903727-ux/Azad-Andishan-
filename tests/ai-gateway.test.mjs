import {test} from 'node:test';
import assert from 'node:assert/strict';
let handler;
const settings=new Map([
 ['SUPABASE_URL','https://db.example.test'],['SUPABASE_ANON_KEY','anon'],
 ['AZAD_AI_JOB_SIGNING_KEY','test-only-secret-012345678901234567890123456789'],
]);
globalThis.Deno={env:{get:k=>settings.get(k)},serve:fn=>{handler=fn;}};
let role={role:'admin',is_owner:true,password_only:false},calls=[],workerResult={state:'completed',text:'تست'};
let memoryResult={records:[],next_offset:null};
let knowledgeResult={status:'no_match',matches:[],source_count:0};
let plannerResult={version:'azad-planner-v1',intent:'video',mode:'video',status:'ready',reason:'explicit_intent',confirmation_required:true};
globalThis.fetch=async (url,options={})=>{
  calls.push([String(url),options]);
  if(String(url).endsWith('/auth/v1/user'))return Response.json({id:'owner-id',email_confirmed_at:'2026-01-01',is_anonymous:false});
  if(String(url).includes('/rest/v1/staff_roles'))return Response.json(role?[role]:[]);
  if(String(url)==='https://worker.example/v1/knowledge'&&options.method==='POST')return Response.json(knowledgeResult);
  if(String(url)==='https://worker.example/v1/memory'&&options.method==='POST')return Response.json(memoryResult);
  if(String(url)==='https://worker.example/v1/plan'&&options.method==='POST')return Response.json(plannerResult);
  if(String(url)==='https://worker.example/v1/jobs'&&options.method==='POST')return Response.json({state:'queued',id:'local-job-123'});
  if(String(url)==='https://worker.example/v1/jobs/local-job-123')return Response.json(workerResult);
  throw new Error('Unexpected mocked request '+url);
};
await import('../supabase/functions/azad-ai/index.ts');
const token='x.'+Buffer.from(JSON.stringify({aal:'aal2'})).toString('base64url')+'.x';
const invoke=(body,{auth=true,origin='https://azadandishan.com'}={})=>handler(new Request('https://edge.example/azad-ai',{method:'POST',headers:{origin,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)}));
test('status: only independent engine exists, disabled before opt-in',async ()=>{
  settings.set('OPENAI_API_KEY','old-key');settings.set('FAL_KEY','old-key');settings.set('AZAD_AI_OPENAI_MODEL','old-model');
  const r=await invoke({action:'status'},{auth:false});
  assert.equal(r.status,200);const payload=await r.json();assert.deepEqual(Object.keys(payload.engines),['self']);assert.deepEqual(payload.engines.self.modes,[]);
  assert.equal(calls.length,0);
});
test('foreign origin, anonymous request and non-owner are blocked',async ()=>{
  assert.equal((await invoke({action:'status'},{origin:'https://evil.example'})).status,403);
  assert.equal((await invoke({action:'generate',engine:'self',mode:'chat',prompt:'test'},{auth:false})).status,401);
  role={role:'member',is_owner:false};assert.equal((await invoke({action:'access'})).status,403);
  role={role:'admin',is_owner:true,password_only:false};
});
test('cloud selection is explicitly rejected even if obsolete provider secrets exist',async ()=>{
  settings.set('AZAD_AI_ENABLED','true');
  assert.equal((await invoke({action:'generate',engine:'cloud',mode:'image',prompt:'test'})).status,400);
  assert.equal((await invoke({action:'generate',engine:'self',mode:'chat',prompt:'test'})).status,503);
  assert.ok(calls.every(c=>c[0].startsWith('https://db.example.test')));
});
test('configured worker stays disabled until owner-trained model is marked ready',async ()=>{
  settings.set('AZAD_AI_WORKER_URL','https://worker.example');
  settings.set('AZAD_AI_WORKER_TOKEN','mock-worker-token-123456789012345678901234567890');
  settings.set('AZAD_AI_SELF_MODES','chat');
  const r=await invoke({action:'status'},{auth:false});
  assert.deepEqual((await r.json()).engines.self.modes,[]);
});
test('independent queue submits, validates, and polls signed tickets',async ()=>{
  settings.set('AZAD_AI_TRAINED_MODEL_READY','true');settings.set('AZAD_AI_WORKER_URL','https://worker.example');settings.set('AZAD_AI_WORKER_TOKEN','mock-worker-token-123456789012345678901234567890');settings.set('AZAD_AI_SELF_MODES','chat,video');settings.set('AZAD_AI_MAX_VIDEO_SECONDS','20');
  assert.equal((await invoke({action:'generate',engine:'self',mode:'video',prompt:'test',duration:21})).status,400);
  assert.equal((await invoke({action:'generate',engine:'self',mode:'image',prompt:'test'})).status,503);
  const r=await invoke({action:'generate',engine:'self',mode:'chat',prompt:'hello'});
  assert.equal(r.status,200);const j=await r.json();assert.equal(j.state,'queued');assert.ok(j.ticket);
  const submit=calls.find(c=>c[0]==='https://worker.example/v1/jobs');assert.equal(JSON.parse(submit[1].body).mode,'chat');
  assert.equal((await invoke({action:'poll',ticket:j.ticket+'x'})).status,400);
  const p=await invoke({action:'poll',ticket:j.ticket});assert.equal(p.status,200);assert.equal((await p.json()).text,'تست');
  workerResult={state:'completed',text:'42',engine:'azad-local-reasoning-v1'};
  const calc=await invoke({action:'poll',ticket:j.ticket});assert.equal(calc.status,200);assert.equal((await calc.json()).engine,'azad-local-reasoning-v1');
  workerResult={state:'completed',text:'تست',engine:'unknown'};
  const unknown=await invoke({action:'poll',ticket:j.ticket});assert.equal((await unknown.json()).engine,undefined);
  workerResult={state:'completed',text:'تست'};
  assert.ok(calls.every(c=>c[0].startsWith('https://db.example.test')||c[0].startsWith('https://worker.example')));
});
test('stale or insufficient AAL is rejected',async ()=>{
  const low='x.'+Buffer.from(JSON.stringify({aal:'aal1'})).toString('base64url')+'.x';
  const r=await handler(new Request('https://edge.example/azad-ai',{method:'POST',headers:{Authorization:'Bearer '+low},body:JSON.stringify({action:'access'})}));
  assert.equal(r.status,403);
});

test('planner is separately disabled, owner-only, and never starts a job',async ()=>{
  assert.equal((await (await invoke({action:'status'},{auth:false})).json()).engines.self.planner,false);
  assert.equal((await invoke({action:'plan',prompt:'فیلم بساز'})).status,503);
  settings.set('AZAD_AI_PLANNER_ENABLED','true');
  assert.equal((await (await invoke({action:'status'},{auth:false})).json()).engines.self.planner,true);
  calls=[];
  assert.equal((await invoke({action:'plan',prompt:'فیلم بساز'},{auth:false})).status,401);
  role={role:'member',is_owner:false};assert.equal((await invoke({action:'plan',prompt:'فیلم بساز'})).status,403);
  role={role:'admin',is_owner:true,password_only:false};
  assert.equal((await invoke({action:'plan',prompt:' '})).status,400);
  assert.ok(calls.every(c=>c[0].startsWith('https://db.example.test')));
  calls=[];
  const r=await invoke({action:'plan',prompt:'فیلم بساز',mode:'shell',allowed_modes:['shell']});
  assert.equal(r.status,200);assert.deepEqual(await r.json(),plannerResult);
  const post=calls.find(c=>c[0].endsWith('/v1/plan'));assert.deepEqual(JSON.parse(post[1].body),{prompt:'فیلم بساز',allowed_modes:['chat','video']});
  assert.equal(calls.filter(c=>c[0].startsWith('https://worker.example')).length,1);
  assert.equal((await invoke({action:'generate',engine:'self',mode:'auto',prompt:'hello'})).status,503);
  assert.ok(!calls.some(c=>c[0].includes('/v1/jobs')));
  settings.set('AZAD_AI_TRAINED_MODEL_READY','false');
  assert.equal((await (await invoke({action:'status'},{auth:false})).json()).engines.self.planner,false);
  assert.equal((await invoke({action:'plan',prompt:'فیلم بساز'})).status,503);
  settings.set('AZAD_AI_TRAINED_MODEL_READY','true');
});
test('planner gateway rejects tampered routes and strips unknown fields',async ()=>{
  const valid={version:'azad-planner-v1',intent:'image',mode:'image',status:'unavailable',reason:'not_configured',confirmation_required:false};
  plannerResult={...valid,classifier_margin:12,ticket:'not-a-ticket'};
  const r=await invoke({action:'plan',prompt:'عکس بساز'});assert.equal(r.status,200);assert.deepEqual(await r.json(),valid);
  for(const payload of [
    {...valid,status:'ready',confirmation_required:true},
    {...valid,mode:'shell'},
    {...valid,intent:'__proto__',mode:null},
    {...valid,version:'other'},
    {...valid,status:'local'},
    {...valid,confirmation_required:true},
    {...valid,intent:'voice_conversion',mode:null,status:'ready',confirmation_required:true},
    {...valid,intent:'audio',mode:'audio',status:'ready',confirmation_required:true},
  ]){plannerResult=payload;assert.equal((await invoke({action:'plan',prompt:'عکس بساز'})).status,502);}
  plannerResult={...valid,intent:'voice_conversion',mode:null,reason:'unsupported_voice'};
  assert.equal((await invoke({action:'plan',prompt:'تغییر صدای خواننده'})).status,200);
  plannerResult={...valid,intent:'audio',mode:'audio',status:'local',reason:'explicit_intent',confirmation_required:true};
  assert.equal((await invoke({action:'plan',prompt:'تنظیم صوت'})).status,200);
  assert.ok(!calls.some(c=>c[0].includes('/v1/jobs')));
  settings.delete('AZAD_AI_PLANNER_ENABLED');
});

test('memory disabled by default, owner-scoped, explicit deletion and no model readiness requirement for management',async()=>{
  calls=[];
  assert.equal((await invoke({action:'memory',operation:'list'})).status,503);
  settings.set('AZAD_AI_MEMORY_ENABLED','true');
  settings.set('AZAD_AI_TRAINED_MODEL_READY','false');
  assert.equal((await (await invoke({action:'status'},{auth:false})).json()).engines.self.memory,true);
  assert.equal((await invoke({action:'memory',operation:'list'},{auth:false})).status,401);
  role={role:'member',is_owner:false};assert.equal((await invoke({action:'memory',operation:'list'})).status,403);
  role={role:'admin',is_owner:true,password_only:false};
  assert.equal((await invoke({action:'memory',operation:'clear'})).status,400);
  assert.equal((await invoke({action:'memory',operation:'delete',id:'shell'})).status,400);
  assert.ok(calls.every(c=>c[0].startsWith('https://db.example.test')));
  calls=[];
  const id='a'.repeat(32);
  memoryResult={records:[{id,kind:'note',prompt:'private note',response:'',created:123,owner:'should-not-return'}],next_offset:null};
  const r=await invoke({action:'memory',operation:'list',owner:'victim',offset:0});
  assert.equal(r.status,200);assert.equal((await r.json()).records[0].owner,undefined);
  assert.deepEqual(JSON.parse(calls.find(c=>c[0].endsWith('/v1/memory'))[1].body),{action:'list',owner:'owner-id',offset:0});
  memoryResult={id};assert.equal((await invoke({action:'memory',operation:'note',text:'remember it'})).status,200);
  memoryResult={deleted:1};assert.equal((await invoke({action:'memory',operation:'clear',confirm:true})).status,200);
  assert.ok(calls.every(c=>!c[0].includes('/v1/jobs')));
  settings.set('AZAD_AI_TRAINED_MODEL_READY','true');
});
test('chat consent is explicit; memory only uses authenticated identity and never goes to media',async()=>{
  settings.set('AZAD_AI_MEMORY_ENABLED','true');
  calls=[];
  const basic=await invoke({action:'generate',engine:'self',mode:'chat',prompt:'hello',memory_owner:'victim'});
  assert.equal(basic.status,200);
  assert.equal(JSON.parse(calls.find(c=>c[0].endsWith('/v1/jobs'))[1].body).memory_owner,undefined);
  workerResult={state:'completed',text:'reply',memory:{retrieved:1,included:1,saved:true}};
  assert.equal((await (await invoke({action:'poll',ticket:(await basic.json()).ticket})).json()).memory,undefined);
  calls=[];
  assert.equal((await invoke({action:'generate',engine:'self',mode:'video',prompt:'hello',memory:true})).status,400);
  assert.equal((await invoke({action:'generate',engine:'self',mode:'chat',prompt:'hello',memory:'true'})).status,400);
  assert.ok(!calls.some(c=>c[0].endsWith('/v1/jobs')));
  const r=await invoke({action:'generate',engine:'self',mode:'chat',prompt:'hello',memory:true,memory_owner:'victim'});
  assert.equal(r.status,200);
  assert.equal(JSON.parse(calls.find(c=>c[0].endsWith('/v1/jobs'))[1].body).memory_owner,'owner-id');
  const ticket=(await r.json()).ticket;
  assert.deepEqual((await (await invoke({action:'poll',ticket})).json()).memory,{retrieved:1,included:1,saved:true});
  settings.delete('AZAD_AI_MEMORY_ENABLED');
  assert.equal((await invoke({action:'generate',engine:'self',mode:'chat',prompt:'hello',memory:true})).status,503);
  workerResult={state:'completed',text:'test'};
});

test('knowledge is separately disabled, owner-only, and never starts a model job',async()=>{
  calls=[];
  assert.equal((await invoke({action:'knowledge',operation:'search',query:'test'})).status,503);
  settings.set('AZAD_AI_KNOWLEDGE_ENABLED','true');
  settings.set('AZAD_AI_TRAINED_MODEL_READY','false');
  assert.equal((await (await invoke({action:'status'},{auth:false})).json()).engines.self.knowledge,true);
  assert.equal((await invoke({action:'knowledge',operation:'search',query:'test'},{auth:false})).status,401);
  role={role:'member',is_owner:false};assert.equal((await invoke({action:'knowledge',operation:'search',query:'test'})).status,403);
  role={role:'admin',is_owner:true,password_only:false};
  const source={action:'knowledge',operation:'add',title:'source',url:'https://example.test',rights:'owner',body:'text'};
  assert.equal((await invoke(source)).status,400);
  assert.equal((await invoke({...source,url:'file:///etc/passwd',confirm:true})).status,400);
  assert.equal((await invoke({action:'knowledge',operation:'seed'})).status,400);
  assert.ok(calls.every(c=>c[0].startsWith('https://db.example.test')));
  calls=[];
  knowledgeResult={id:'a'.repeat(32),sha256:'b'.repeat(64),passages:1};
  assert.equal((await invoke({...source,confirm:true,owner:'victim'})).status,200);
  assert.deepEqual(JSON.parse(calls.find(c=>c[0].endsWith('/v1/knowledge'))[1].body),
    {action:'add',owner:'owner-id',title:'source',url:'https://example.test',rights:'owner',body:'text',confirm:true});
  knowledgeResult={status:'no_match',matches:[],source_count:0};
  assert.deepEqual(await (await invoke({action:'knowledge',operation:'search',query:'unrelated',owner:'victim'})).json(),knowledgeResult);
  assert.ok(calls.every(c=>!c[0].includes('/v1/jobs')));
  settings.set('AZAD_AI_TRAINED_MODEL_READY','true');
  assert.equal((await invoke({action:'generate',engine:'self',mode:'knowledge',prompt:'test'})).status,503);
});
test('knowledge validates exact source excerpts and removes unknown fields',async()=>{
  const entry={source_id:'a'.repeat(32),title:'source',url:'https://example.test',rights:'owner',sha256:'b'.repeat(64),start:0,end:3,excerpt:'a🚀b',matched_terms:['test']};
  const valid={status:'matches',matches:[entry],source_count:1};
  knowledgeResult={...valid,matches:[{...entry,owner:'private',script:'untrusted'}]};
  const r=await invoke({action:'knowledge',operation:'search',query:'test'});
  assert.equal(r.status,200);assert.deepEqual(await r.json(),valid);
  for(const payload of [
    {...valid,source_count:2},
    {...valid,status:'no_match'},
    {...valid,matches:[{...entry,excerpt:'longer text'}]},
    {...valid,matches:[{...entry,url:'javascript:alert(1)'}]},
    {...valid,matches:[{...entry,sha256:'bad'}]},
    {...valid,matches:[{...entry,start:-1}]}
  ]){knowledgeResult=payload;assert.equal((await invoke({action:'knowledge',operation:'search',query:'test'})).status,502);}
  const body='a🚀b';const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body)))).map(n=>n.toString(16).padStart(2,'0')).join('');
  knowledgeResult={record:{id:entry.source_id,title:entry.title,url:entry.url,rights:entry.rights,sha256,created:123,body,owner:'not-returned'}};
  const get=await invoke({action:'knowledge',operation:'get',id:entry.source_id,owner:'victim'});
  assert.equal(get.status,200);assert.equal((await get.json()).record.owner,undefined);
  knowledgeResult.record.body='tampered';assert.equal((await invoke({action:'knowledge',operation:'get',id:entry.source_id})).status,502);
  settings.delete('AZAD_AI_KNOWLEDGE_ENABLED');
});

test('structured evidence gateway recomputes value and conflict from exact claims',async()=>{
  settings.set('AZAD_AI_KNOWLEDGE_ENABLED','true');calls=[];
  const id='a'.repeat(32),id2='b'.repeat(32),sha='c'.repeat(64);
  const match=(source_id,key,value,excerpt)=>({source_id,title:'Reviewed source',url:'https://example.test/'+source_id,rights:'owner',sha256:sha,start:0,end:Array.from(excerpt).length,excerpt,key,value});
  const one=match(id,'بودجه',12,'واقعیت | بودجه | ۱۲');const two=match(id2,'هزینه',5,'fact | هزینه | 5');
  const valid={state:'combined',value:17,refs:[1,2],matches:[one,two],source_count:2,operation:'sum',keys:['بودجه','هزینه']};
  knowledgeResult=valid;
  const req={action:'knowledge',operation:'analyze',analysis:'sum',keys:['بودجه','هزینه'],owner:'victim'};
  const r=await invoke(req);assert.equal(r.status,200);assert.deepEqual(await r.json(),valid);
  assert.deepEqual(JSON.parse(calls.find(c=>c[0].endsWith('/v1/knowledge'))[1].body),{action:'analyze',owner:'owner-id',operation:'sum',keys:['بودجه','هزینه']});
  for(const payload of [{...valid,value:18},{...valid,refs:[1,1]},{...valid,state:'consistent'},{...valid,matches:[one,{...two,value:8}]},{...valid,source_count:1}]){
    knowledgeResult=payload;assert.equal((await invoke(req)).status,502);
  }
  knowledgeResult={...valid,state:'too_many',value:null,refs:[],matches:[],source_count:0};
  assert.equal((await invoke(req)).status,200);
  assert.equal((await invoke({...req,keys:['بودجه','بودجه']})).status,400);
  const conflict=match(id2,'بودجه',13,'fact | بودجه | 13');
  knowledgeResult={state:'conflict',value:null,refs:[1,2],matches:[one,conflict],source_count:2,operation:'verify',keys:['بودجه']};
  assert.equal((await invoke({...req,analysis:'verify',keys:['بودجه']})).status,200);
  assert.ok(calls.every(c=>!c[0].includes('/v1/jobs')));
  settings.delete('AZAD_AI_KNOWLEDGE_ENABLED');
});
