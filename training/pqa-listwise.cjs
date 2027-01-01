// node training/pqa-listwise.cjs pqa_train.json spans.txt [worker] [workers]
const fs=require('node:fs')
const {passageFeatures,listwisePool}=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const input=JSON.parse(fs.readFileSync(file))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const fd=fs.openSync(out,'w')
for(const [id,article] of input.data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const pool=listwisePool(passageFeatures(p.context,question),question)
  if(!pool.length)continue
  const hit=pool.slice(1).some(z=>gold.has(norm(z.answer)))
  for(const [i,{answer,features}] of pool.entries()){
   if(!features.every(Number.isFinite))throw Error('Invalid span features')
   fs.writeSync(fd,[id,serial,i===0?+!hit:+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(7))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
