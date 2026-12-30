// node training/pqa-wide.cjs pqa_train.json output.txt [worker] [workers]
// Use the original reader's selected sentence, including unanswerable cases.
const fs=require('node:fs')
const {passage,passageFeatures,votePool}=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const input=JSON.parse(fs.readFileSync(file))
if(input.data.length!==901)throw Error("Expected pqa_train.json")
// node training/pqa-wide.cjs pqa_train.json --compare model.json
// Compare on unresolved development questions only. Neither arm changes production answers.
if(out==='--compare'){
 const source=fs.readFileSync(require.resolve('../ai/reader'),'utf8')
 const narrow=JSON.parse(source.match(/const voteModel=(\[.*\])/)[1])
 const wide=JSON.parse(fs.readFileSync(worker))
 const score=(model,x)=>{
  let sum=model[0]
  for(let i=1;i<model.length;i++){
   let t=model[i]
   while(Array.isArray(t))t=t[x[t[0]]<=t[1]?2:3]
   sum+=t
  }
  return 1/(1+Math.exp(-sum))
 }
 const arms=[5,15].map(limit=>({limit,questions:0,available:0,exact:0,offers:0,correct:0,falseDirect:0}))
 for(const article of input.data.slice(780))for(const p of article.paragraphs)for(const q of p.qas){
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const result=passage(p.context,question)
  if(!result?.sentence||result.answer)continue
  const refs=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,question)
  for(const arm of arms){
   const pool=votePool(rows,question,result,arm.limit)
   if(!pool.length)continue
   arm.questions++
   for(const z of pool)z.value=score(arm.limit===5?narrow:wide,z.features)
   pool.sort((a,b)=>b.value-a.value)
   arm.available+=Number(pool.some(z=>refs.has(norm(z.answer))))
   const hit=Number(refs.has(norm(pool[0].answer)))
   arm.exact+=hit
   if(pool[0].value>=.5&&pool[0].value-(pool[1]?.value||0)>=.25){
    arm.offers++
    arm.correct+=hit
    arm.falseDirect+=Number(!refs.size)
   }
  }
 }
 console.log(JSON.stringify(arms))
 process.exit(0)
}
const fd=fs.openSync(out,'w')
for(const [id,article] of input.data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const result=passage(p.context,question,true)
  if(!result?.sentence||result.answer)continue
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,question)
  for(const {answer,features} of votePool(rows,question,result,15)){
   if(!features.every(Number.isFinite))throw Error('Non-finite phrase features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(6))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
