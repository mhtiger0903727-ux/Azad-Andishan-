import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync(new URL('../ai/index.html',import.meta.url),'utf8');
const source=readFileSync(new URL('../ai/studio.js',import.meta.url),'utf8');
function element(){return {value:'',children:[],textContent:'',events:{},dataset:{},
  setAttribute(){},addEventListener(name,fn){this.events[name]=fn;},
  append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;}
};}
async function harness(memory=false,knowledge=false){
  const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],element()]));
  const tools=[...html.matchAll(/data-mode="([^"]+)"/g)].map(m=>({...element(),dataset:{mode:m[1]}}));
  const requests=[];
  const planner={version:'azad-planner-v1',intent:'video',mode:'video',status:'ready',reason:'explicit_intent',confirmation_required:true};
  const ctx=vm.createContext({document:{getElementById:id=>nodes[id],querySelectorAll:()=>tools,createElement:()=>element()},
    AbortSignal,URL,setTimeout,fetch:async(url,options)=>{
      const body=JSON.parse(options.body);requests.push(body);
      if(body.action==='status')return Response.json({engines:{self:{planner:true,memory,knowledge,modes:['chat','video'],maxVideoSeconds:15}}});
      if(body.action==='plan')return Response.json(planner);
      if(body.action==='memory'&&body.operation==='list')return Response.json({records:[],next_offset:null});
      if(body.action==='memory'&&body.operation==='clear')return Response.json({deleted:1});
      if(body.action==='knowledge'&&body.operation==='analyze')return Response.json({state:'conflict',value:null,refs:[1,2],source_count:2,matches:[{title:'Report A',url:'https://example.test/a',excerpt:'fact | budget | 10'},{title:'Report B',url:'https://example.test/b',excerpt:'fact | budget | 12'}]});
      if(body.action==='knowledge'&&body.operation==='search')return Response.json({status:'matches',source_count:1,matches:[{title:'Project report',url:'https://example.test/report',excerpt:'Verified excerpt',matched_terms:['report'],rights:'owner'}]});
      if(body.action==='knowledge'&&body.operation==='list')return Response.json({records:[],next_offset:null});
      if(body.action==='knowledge'&&body.operation==='seed')return Response.json({added:10,skipped:0});
      if(body.action==='generate')return Response.json({state:'completed',text:'test'});

      throw new Error('Unexpected request');
    }});
  vm.runInContext(source,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  vm.runInContext("authorized=true; client={auth:{getSession:async()=>({data:{session:{access_token:'test'}}})}}; selectMode('auto');",ctx);
  return {nodes,requests,planner,ctx};
}
test('automatic selection only previews; explicit click opens tool without executing',async ()=>{
  const {nodes,requests,ctx}=await harness();
  nodes.prompt.value='فیلم بساز';
  assert.equal(nodes.generate.disabled,false);
  await nodes.generateForm.events.submit({preventDefault(){}});
  assert.deepEqual(requests.map(p=>p.action),['status','plan']);
  const button=nodes.result.children.at(-1);
  assert.equal(button.type,'button');
  nodes.prompt.value='متن دیگری';
  button.events.click();assert.equal(vm.runInContext('mode',ctx),'auto');
  assert.match(nodes.resultStatus.textContent,/تغییر کرده/);
  nodes.prompt.value='فیلم بساز';button.events.click();
  assert.equal(vm.runInContext('mode',ctx),'video');
  assert.deepEqual(requests.map(p=>p.action),['status','plan']);
});
test('unavailable planner result does not offer a button or execute',async ()=>{
  const {nodes,requests,planner}=await harness();
  Object.assign(planner,{intent:'voice_conversion',mode:null,status:'unavailable',reason:'unsupported_voice',confirmation_required:false});
  nodes.prompt.value='صدای خواننده را عوض کن';
  await nodes.generateForm.events.submit({preventDefault(){}});
  assert.equal(nodes.result.children.length,1);
  assert.match(nodes.resultStatus.textContent,/آموزش و فعال نشده/);
  assert.deepEqual(requests.map(p=>p.action),['status','plan']);
});

test('memory checkbox defaults off and must be explicitly selected for each chat',async ()=>{
  const {nodes,requests,ctx}=await harness(true);
  vm.runInContext("selectMode('chat')",ctx);
  assert.equal(nodes.memoryPanel.hidden,false);
  assert.equal(nodes.memoryChoice.hidden,false);
  assert.notEqual(nodes.useMemory.checked,true);
  nodes.prompt.value='مرحله بعد';
  await nodes.generateForm.events.submit({preventDefault(){}});
  assert.equal(requests.at(-1).memory,undefined);
  nodes.useMemory.checked=true;
  await nodes.generateForm.events.submit({preventDefault(){}});
  assert.equal(requests.at(-1).memory,true);
  assert.equal(nodes.useMemory.checked,false);
  const count=requests.length;
  await nodes.memoryClear.events.click();
  assert.equal(requests.length,count);
  nodes.memoryConfirm.checked=true;
  await nodes.memoryClear.events.click();
  assert.deepEqual(requests.at(-2),{action:'memory',operation:'clear',confirm:true});
  assert.equal(nodes.memoryConfirm.checked,false);
});

test('knowledge searches local evidence, not generation, and seeds only with confirmation',async()=>{
  const {nodes,requests,ctx}=await harness(false,true);
  vm.runInContext("selectMode('knowledge')",ctx);
  assert.equal(nodes.knowledgePanel.hidden,false);
  assert.equal(nodes.generate.disabled,false);
  nodes.prompt.value='report';
  await nodes.generateForm.events.submit({preventDefault(){}});
  assert.deepEqual(requests.at(-1),{action:'knowledge',operation:'search',query:'report'});
  assert.equal(nodes.result.children[0].children[0].href,'https://example.test/report');
  assert.equal(nodes.result.children[0].children[1].textContent,'Verified excerpt');
  const count=requests.length;
  await nodes.seedAdd.events.click();
  assert.equal(requests.length,count);
  nodes.seedConfirm.checked=true;await nodes.seedAdd.events.click();
  assert.deepEqual(requests.at(-2),{action:'knowledge',operation:'seed',confirm:true});
  assert.equal(nodes.seedConfirm.checked,false);
  assert.ok(requests.every(p=>p.action!=='generate'));
});

test('structured analysis displays contradiction and source lines without generating a response',async()=>{
  const {nodes,requests,ctx}=await harness(false,true);
  vm.runInContext("selectMode('knowledge')",ctx);
  nodes.evidenceOperation.value='verify';nodes.evidenceKeyA.value='budget';
  await nodes.evidenceForm.events.submit({preventDefault(){}});
  assert.deepEqual(requests.at(-1),{action:'knowledge',operation:'analyze',analysis:'verify',keys:['budget']});
  assert.match(nodes.resultStatus.textContent,/متناقض/);
  assert.equal(nodes.result.children.length,2);
  assert.equal(nodes.result.children[0].children[2].textContent,'fact | budget | 10');
  assert.ok(requests.every(p=>p.action!=='generate'));
});

test('local numerical analysis requires no account, preserves the input and never posts data',async()=>{
 const {nodes,requests,ctx}=await harness();
 vm.runInContext(readFileSync(new URL('../ai/reason.js',import.meta.url),'utf8'),ctx);
 vm.runInContext("authorized=false; selectMode('numbers')",ctx);
 const n=requests.length;
 nodes.numberExample.events.click();
 nodes.numberForm.events.submit({preventDefault(){}});
 assert.equal(nodes.result.children[0].textContent,'120 + 90 = 210');
 nodes.numberFacts.value+='\nگزارش سوم | فروش شنبه | ۴۲';
 nodes.numberFacts.events.input();
 assert.equal(nodes.result.children.length,0);
 nodes.numberForm.events.submit({preventDefault(){}});
 assert.match(nodes.resultStatus.textContent,/متفاوت/);
 assert.equal(requests.length,n);
});
