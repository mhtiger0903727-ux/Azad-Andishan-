// Inputs: v85 pqa-adjacent export and its fitted span ranker.
// node training/pqa-switch.cjs spans.txt > sentences.txt
// python training/pqa-phrases.py sentences.txt > switch.json
// node training/pqa-switch.cjs spans.txt model.json switch.json
const fs=require('node:fs')
function summarize(group){
 const x=group.map(z=>z.x)
 // 15 adjacent features precede the three ranker scores and their ranks.
 return [x.length,...[15,16,17,24].map(i=>Math.max(...x.map(t=>t[i]))),
  x[0][25],x[0][26],...x[0].slice(34)]
}
function makePair(group){
 const current=group.filter(z=>z.x[0]===0),next=group.filter(z=>z.x[0]===1)
 if(!current.length||!next.length)return null
 const a=summarize(current),b=summarize(next)
 const features=[...group[0].x.slice(1,15),...a,...b,...a.map((v,i)=>v-b[i])]
 return {current,next,features}
}
function score(model,x){
 let sum=model[0]
 for(const tree of model.slice(1)){
  let t=tree
  while(Array.isArray(t))t=t[x[t[0]]<=t[1]?2:3]
  sum+=t
 }
 return 1/(1+Math.exp(-sum))
}
async function run(){
 const [file,rankPath,switchPath]=process.argv.slice(2)
 const models=rankPath?[rankPath,switchPath].map(p=>JSON.parse(fs.readFileSync(p))):null
 const stats=[.25,.5,.75].map(cut=>({cut,questions:0,currentExact:0,selectedExact:0,switches:0,gained:0,lost:0,missing:0,offers:0,correct:0,falseDirect:0}))
 let group=[]
 function emit(){
  if(!group.length)return
  const {id,serial,positive}=group[0]
  const pair=makePair(group)
  if(!pair)return
  const {current,next,features}=pair
  if(!features.every(Number.isFinite))throw Error('Nonfinite pair')
  if(!models){
   // Learn a relative preference only where exactly one sentence contains an exact option.
   const a=current.some(z=>z.exact),b=next.some(z=>z.exact)
   if(a!==b)fs.writeSync(1,[id,serial,+b,positive,...features].join(' ')+'\n')
   return
  }
  if(id<780)return
  const preference=score(models[1],features)
  for(const z of group)z.prob=score(models[0],z.x)
  for(const pool of [current,next])pool.sort((a,b)=>b.prob-a.prob)
  for(const s of stats){
   s.questions++
   s.currentExact+=current[0].exact
   if(preference<s.cut){s.selectedExact+=current[0].exact;continue}
   s.switches++
   s.missing+=1-positive
   s.selectedExact+=next[0].exact
   s.gained+=Number(next[0].exact&&!current[0].exact)
   s.lost+=Number(!next[0].exact&&current[0].exact)
   if(next[0].prob>=.2&&next[0].prob-(next[1]?.prob||0)>=.1){
    s.offers++
    s.correct+=next[0].exact
    s.falseDirect+=1-positive
   }
  }
 }
 for await(const line of require('node:readline').createInterface({input:fs.createReadStream(file)})){
  const [id,serial,exact,positive,...x]=line.split(' ').map(Number)
  if(group.length&&(id!==group[0].id||serial!==group[0].serial)){emit();group=[]}
  group.push({id,serial,exact,positive,x})
 }
 emit()
 if(models)console.log(JSON.stringify(stats))
}
module.exports={makePair}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
