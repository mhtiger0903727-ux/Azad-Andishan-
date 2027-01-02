// node training/pqa-structured-verify.cjs pqa_train.json pointer.json candidates.txt questions.txt [worker] [workers]
const fs=require('node:fs'),r=require('../ai/reader')
const [file,ptr,out,qout,worker=0,workers=1]=process.argv.slice(2)
const model=JSON.parse(fs.readFileSync(ptr)),dataset=JSON.parse(fs.readFileSync(file))
if(dataset.data.length!==901||model.lengthBias?.length!==20)throw Error('Use original training dataset and structured pointer')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const fd=fs.openSync(out,'w'),fq=fs.openSync(qout,'w')
for(const [id,x] of dataset.data.entries()){
 if(id<600||id%workers!==+worker)continue
 let serial=0
 for(const p of x.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const h=r.passage(p.context,question)
  if(h?.answer||h?.unknown||p.context.length<300)continue
  const pool=r.structuredVerifierPool(r.passageFeatures(p.context,question),question,h,model)
  if(!pool.candidates.length)continue
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  if(!pool.questionFeatures.every(Number.isFinite))throw Error('Nonfinite question features')
  fs.writeSync(fq,[id,serial,+!!gold.size,...pool.questionFeatures.map(x=>+x.toFixed(7))].join(' ')+'\n')
  for(const z of pool.candidates)fs.writeSync(fd,[id,serial,+gold.has(norm(z.answer)),+!!gold.size,...z.features.map(x=>+x.toFixed(7))].join(' ')+'\n')
 }
}
fs.closeSync(fd);fs.closeSync(fq)
