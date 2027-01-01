// node training/pqa-atlas.cjs pqa_train.json output.txt [worker] [workers]
const fs=require('node:fs')
const {passageFeatures,atlasPool}=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const input=JSON.parse(fs.readFileSync(file))
if(input.data.length!==901)throw Error("Expected pqa_train.json")
const fd=fs.openSync(out,'w')
// Unlabelled training contexts only. Count distinct documents per cue.
const docs=new Map()
for(const article of input.data.slice(0,780)){
 const seen=new Map()
 for(const p of article.paragraphs){
  const words=norm(p.context).split(' ')
  for(const [i,w] of words.entries()){
   if(w.length<2||/\d/.test(w))continue
   const before=words[i-1]
   if(!seen.has(w))seen.set(w,[1,0,0,0])
   const v=seen.get(w)
   if(/^(شهر|کشور|استان|شهرستان|روستای|ایالت|پایتخت|بندر|دانشگاه|منطقه)$/.test(before))v[1]=1
   if(/^(در|به|از|اهل|ساکن|شمال|جنوب|شرق|غرب)$/.test(before))v[2]=1
   if(/^(واقع|قرار|ساکن|زندگی|متولد)$/.test(words[i+1]))v[3]=1
  }
 }
 for(const [w,v] of seen)docs.set(w,v.map((x,k)=>x+(docs.get(w)?.[k]||0)))
}
const lexicon=Object.fromEntries([...docs].filter(([,v])=>v[0]>=2&&v[1]+v[2]+v[3]>0))
fs.writeFileSync(out+'.lex.json',JSON.stringify(lexicon))
for(const [id,article] of input.data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const rows=passageFeatures(p.context,question)
  for(const {answer,features} of atlasPool(rows,question,lexicon)){
   if(!features.every(Number.isFinite))throw Error('Non-finite phrase features')
   fs.writeSync(fd,[id,serial,+gold.has(norm(answer)),+!!gold.size,...features.map(x=>+x.toFixed(6))].join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
