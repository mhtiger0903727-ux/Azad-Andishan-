// node training/pqa-repair.cjs pqa_train.json spans.txt [worker] [workers]
const fs=require('node:fs'),{passage,passageFeatures,repairPool}=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const input=JSON.parse(fs.readFileSync(file))
if(input.data.length!==901)throw Error('Use original pqa_train.json')
const fd=fs.openSync(out,'w')
for(const [id,a] of input.data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const result=passage(p.context,question)
  if(!result?.sentence||!(result.answer||result.suggestion))continue
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  for(const {answer,features} of repairPool(passageFeatures(p.context,question),question,result)){
   if(!features.every(Number.isFinite))throw Error('Invalid span features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(7))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
