// node training/pqa-neural.cjs pqa_train.json neural.txt
const fs=require('node:fs')
const {passageFeatures,neuralRows}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const fd=fs.openSync(process.argv[3],'w')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
for(const [id,article] of input.data.entries()){
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const rows=passageFeatures(p.context,question)
  const items=neuralRows(rows,question)
  if(!items.length)continue
  let lo=0,hi=0
  for(const a of q.answers){
   const start=items.findIndex(v=>v.index>0&&rows[v.index-1].offset+v.start<=a.answer_start&&rows[v.index-1].offset+v.end>a.answer_start)
   if(start<=0)continue
   const end=items.findIndex(v=>v.index===items[start].index&&rows[v.index-1].offset+v.start<a.answer_start+a.text.length&&rows[v.index-1].offset+v.end>=a.answer_start+a.text.length)
   if(end<start||end-start>=20)continue
   const text=rows[items[start].index-1].text.slice(items[start].start,items[end].end)
   if(norm(text)!==norm(a.text))continue
   lo=start;hi=end;break
  }
  for(const [i,t] of items.entries()){
   if(!t.features.every(Number.isFinite)||t.ids.length!==12)throw Error('Invalid feature')
   const vals=[id,serial,t.index,t.token,+(i===lo),+(i===hi),+(lo>0&&i>=lo&&i<=hi),+!!q.answers.length,...t.ids,...t.features.map(v=>+v.toFixed(7))]
   fs.writeSync(fd,vals.join(' ')+'\n')
  }
 }
}
fs.closeSync(fd)
