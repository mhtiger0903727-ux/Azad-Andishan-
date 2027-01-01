// node training/pqa-semantic.cjs pqa_train.json corpus corpus.jsonl
// node training/pqa-semantic.cjs pqa_train.json rows vectors.json rows.txt
const fs=require('node:fs')
const {passageFeatures,semanticTokens,semanticPool}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
if(process.argv[3]==='corpus'){
 const fd=fs.openSync(process.argv[4],'w')
 for(const [id,x] of input.data.slice(0,600).entries())for(const p of x.paragraphs){
  fs.writeSync(fd,JSON.stringify([id,semanticTokens(p.context)])+'\n')
  for(const q of p.qas)if(q.answers.length){
   const rows=passageFeatures(p.context,q.question)
   const a=q.answers[0],row=rows.find(r=>r.offset>=0&&a.answer_start>=r.offset&&a.answer_start+a.text.length<=r.offset+r.text.length)
   if(row)fs.writeSync(fd,JSON.stringify([id,semanticTokens(q.question),semanticTokens(row.text)])+'\n')
  }
 }
 fs.closeSync(fd)
}else if(process.argv[3]==='rows'){
 const model=JSON.parse(fs.readFileSync(process.argv[4])),fd=fs.openSync(process.argv[5],'w')
 for(const [id,x] of input.data.entries()){
  if(id<600)continue
  let serial=0
  for(const p of x.paragraphs)for(const q of p.qas){
   serial++
   const question=q.question.replace(/[؟? ]+$/,'')+'؟'
   const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
   const rows=passageFeatures(p.context,question)
   for(const {answer,features} of semanticPool(rows,question,model)){
    if(!features.every(Number.isFinite))throw Error('Invalid features')
    fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(v=>+v.toFixed(6))].join(' ')+'\n')
   }
  }
 }
 fs.closeSync(fd)
}else throw Error('Expected corpus or rows mode')
