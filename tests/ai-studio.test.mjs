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
async function harness(memory=false){
  const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],element()]));
  const tools=[...html.matchAll(/data-mode="([^"]+)"/g)].map(m=>({...element(),dataset:{mode:m[1]}}));
  const requests=[];
  const planner={version:'azad-planner-v1',intent:'video',mode:'video',status:'ready',reason:'explicit_intent',confirmation_required:true};
  const ctx=vm.createContext({document:{getElementById:id=>nodes[id],querySelectorAll:()=>tools,createElement:()=>element()},
    AbortSignal,URL,setTimeout,fetch:async(url,options)=>{
      const body=JSON.parse(options.body);requests.push(body);
      if(body.action==='status')return Response.json({engines:{self:{planner:true,memory,modes:['chat','video'],maxVideoSeconds:15}}});
      if(body.action==='plan')return Response.json(planner);
      if(body.action==='memory'&&body.operation==='list')return Response.json({records:[],next_offset:null});
      if(body.action==='memory'&&body.operation==='clear')return Response.json({deleted:1});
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
