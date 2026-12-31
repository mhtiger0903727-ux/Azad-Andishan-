// node training/pqa-trim.cjs pqa_train.json output.txt [worker] [workers]
// Contrast training answers with nearby boundary errors. Dev uses only reader predictions.
const fs=require('node:fs')
const {passage,passageFeatures,trimPool}=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const input=JSON.parse(fs.readFileSync(file))
if(input.data.length!==901)throw Error("Expected pqa_train.json")
const fd=fs.openSync(out,'w')
for(const [id,article] of input.data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const rows=passageFeatures(p.context,question)
  let result
  if(id<780){
   const answer=q.answers[0]?.text.trim()
   if(!answer)continue
   const i=rows.findIndex(r=>r.text.includes(answer))
   if(i<0)continue
   result={index:i+1,sentence:rows[i].text,answer}
  }else result=passage(p.context,question)
  if(!result?.sentence||!result.answer)continue
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  for(const {answer,features} of trimPool(rows,question,result)){
   if(!features.every(Number.isFinite))throw Error('Non-finite phrase features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(6))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
