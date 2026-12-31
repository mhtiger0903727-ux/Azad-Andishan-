// node training/pqa-period.cjs pqa_train.json output.txt [worker] [workers]
// Search all sentences for non-numeric time spans, including unanswerable cases.
const fs=require('node:fs')
const {passageFeatures,periodPool}=require('../ai/reader')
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
  if(!/چه زمانی|چه موقع|چه دوره|چه قرن|کدام دوره|کدام قرن|کدام فصل|چه فصل|چه عصری|چه تاریخی|چه سالی|از کی|در چه زمان|چه دورانی/.test(q.question))continue
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,question)
  for(const {answer,features} of periodPool(rows,question)){
   if(!features.every(Number.isFinite))throw Error('Non-finite phrase features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(6))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
