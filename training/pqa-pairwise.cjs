// Generate signed candidate differences from the v78 wide training export.
// node training/pqa-pairwise.cjs wide.txt > pairs.txt
// python training/pqa-phrases.py pairs.txt > pair.json
// node training/pqa-pairwise.cjs pqa_train.json wide.json pair.json
const fs=require('node:fs')
const {passage,passageFeatures,votePool}=require('../ai/reader')
const [file,base,reranker]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
function delta(a,b){
 // Features 0..18 describe the candidate. Remaining sentence features are shared.
 return a.slice(0,19).map((v,i)=>+(v-b[i]).toFixed(6))
}
function pairs(group){
 if(!group.length||group[0][0]>=780)return []
 const out=[]
 for(const a of group.filter(row=>row[2]===1)){
  for(const b of group.filter(row=>row[2]===0)){
   const d=delta(a.slice(4),b.slice(4))
   if(!d.some(Boolean))continue
   out.push([a[0],a[1],1,1,...d],[a[0],a[1],0,1,...d.map(x=>-x)])
  }
 }
 return out
}
async function generate(){
 const lines=require('node:readline').createInterface({input:fs.createReadStream(file)})
 let group=[]
 const emit=()=>{for(const r of pairs(group))fs.writeSync(1,r.join(' ')+'\n')}
 for await(const line of lines){
  const row=line.split(' ').map(Number)
  if(row.length<23||!row.every(Number.isFinite))throw Error('Invalid wide export')
  if(group.length&&(group[0][0]!==row[0]||group[0][1]!==row[1])){
   emit()
   group=[]
  }
  group.push(row)
 }
 emit()
}
 const score=(model,x)=>{
  let sum=model[0]
  for(let i=1;i<model.length;i++){
   let t=model[i]
   while(Array.isArray(t))t=t[x[t[0]]<=t[1]?2:3]
   sum+=t
  }
  return 1/(1+Math.exp(-sum))
 }
function choose(top,model){
 const votes=top.map(a=>top.reduce((sum,b)=>{
  if(a===b)return sum
  const d=delta(a.features,b.features)
  return sum+(1+score(model,d)-score(model,d.map(x=>-x)))/2
 },0)/Math.max(1,top.length-1))
 const winner=votes.indexOf(Math.max(...votes))
 return {winner,confidence:votes[winner]}
}
function compare(){
 const input=JSON.parse(fs.readFileSync(file))
 if(input.data.length!==901)throw Error('Expected pqa_train.json')
 const wide=JSON.parse(fs.readFileSync(base)),model=JSON.parse(fs.readFileSync(reranker))
 const stats={questions:0,available:0,original:0,pairwise:0,gained:0,lost:0,offers:0,correct:0,falseDirect:0}
 for(const article of input.data.slice(780))for(const p of article.paragraphs)for(const q of p.qas){
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const result=passage(p.context,question)
  if(!result?.sentence||result.answer)continue
  const pool=votePool(passageFeatures(p.context,question),question,result,15)
  if(!pool.length)continue
  for(const z of pool)z.value=score(wide,z.features)
  const top=pool.sort((a,b)=>b.value-a.value).slice(0,5)
  const {winner,confidence}=choose(top,model)
  const refs=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const hit=z=>refs.has(norm(z.answer))
  const was=hit(top[0]),now=hit(top[winner])
  stats.questions++
  stats.available+=Number(top.some(hit))
  stats.original+=Number(was)
  stats.pairwise+=Number(now)
  stats.gained+=Number(now&&!was)
  stats.lost+=Number(was&&!now)
  if(confidence>=.8&&top[winner].value>=.2){
   stats.offers++
   stats.correct+=Number(now)
   stats.falseDirect+=Number(!refs.size)
  }
 }
 console.log(JSON.stringify(stats))
}
module.exports={delta,pairs,choose}
if(require.main===module){
 if(!base)generate().catch(e=>{console.error(e);process.exitCode=1})
 else compare()
}
