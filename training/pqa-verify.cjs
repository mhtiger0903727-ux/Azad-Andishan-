// node training/pqa-verify.cjs pqa_train.json sparse.json candidates.txt questions.txt
const fs=require('node:fs')
const {passageFeatures,verifyPool}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const model=JSON.parse(fs.readFileSync(process.argv[3]))
const fd=fs.openSync(process.argv[4],'w'),fq=fs.openSync(process.argv[5],'w')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
for(const [id,article] of input.data.entries()){
 if(id<600)continue
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,question)
  const {candidates,questionFeatures}=verifyPool(rows,question,model)
  if(!questionFeatures.length)continue
  if(!questionFeatures.every(Number.isFinite))throw Error('Invalid question features')
  fs.writeSync(fq,[id,serial,+!!gold.size,...questionFeatures.map(x=>+x.toFixed(7))].join(' ')+'\n')
  for(const {answer,features} of candidates){
   if(!features.every(Number.isFinite))throw Error('Invalid candidate features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(7))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd);fs.closeSync(fq)
