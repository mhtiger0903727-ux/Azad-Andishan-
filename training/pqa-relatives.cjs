// node training/pqa-relatives.cjs pqa_train.json counts.txt
// python training/pqa-phrases.py counts.txt > relativeModel.json
const fs=require('node:fs')
const {passageFeatures,relativePool}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use the original PersianQA training file')
const fd=fs.openSync(process.argv[3],'w')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
for(const [id,article] of input.data.entries()){
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  if(!/کیست|کیه|چه کسی|نام |اسم |همسر|مامان|بابای|خواهر|برادر/.test(q.question))continue
  const refs=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,q.question)
   for(const {answer,features} of relativePool(rows,q.question)){
    if(!features.every(Number.isFinite))throw Error('Invalid candidate')
    fs.writeSync(fd,[id,serial,+refs.has(norm(answer)),+!!refs.size,...features].join(' ')+'\n')
   }
 }
}
fs.closeSync(fd)
