// node training/pqa-short.cjs pqa_train.json output.txt [worker] [workers]
// Use the original reader's selected sentence, including unanswerable cases.
const fs=require('node:fs')
const {passage,passageFeatures,shortPool}=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
if(JSON.parse(fs.readFileSync(file)).data.length!==901)throw Error("Expected pqa_train.json")
const fd=fs.openSync(out,'w')
for(const [id,article] of JSON.parse(fs.readFileSync(file)).data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const result=passage(p.context,question,true)
  if(!result?.sentence||result.answer)continue
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,question)
  for(const {answer,features} of shortPool(rows,question,result)){
   if(!features.every(Number.isFinite))throw Error('Non-finite phrase features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(6))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
