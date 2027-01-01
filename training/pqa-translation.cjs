// node training/pqa-translation.cjs pqa_train.json lexicon.json output.txt [worker] [workers]
// First 600 articles fit the lexicon; 600..779 fit the span ranker, 780..900 dev only.
const fs=require('node:fs'),{passageFeatures,translationPool}=require('../ai/reader')
const [file,lex,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const input=JSON.parse(fs.readFileSync(file)),table=JSON.parse(fs.readFileSync(lex))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const fd=fs.openSync(out,'w')
for(const [id,a] of input.data.entries()){
 if(id<600||id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  for(const {answer,features} of translationPool(passageFeatures(p.context,question),question,table)){
   if(!features.every(Number.isFinite))throw Error('Invalid span features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(7))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
