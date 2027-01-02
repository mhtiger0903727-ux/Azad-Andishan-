// node training/pqa-nullspan.cjs pqa_train.json output.jsonl [worker] [workers]
const fs=require('node:fs'),{passageFeatures,attentionInput}=require('../ai/reader')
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
  const rows=passageFeatures(p.context,question),example=attentionInput(rows,question)
  if(!example)continue
  const {queries,entries}=example,spans=new Set()
  for(const a of q.answers){
   const start=entries.findIndex(v=>v.index>0&&rows[v.index-1].offset+v.start<=a.answer_start&&rows[v.index-1].offset+v.end>a.answer_start)
   if(start<=0)continue
   const end=entries.findIndex(v=>v.index===entries[start].index&&rows[v.index-1].offset+v.start<a.answer_start+a.text.length&&rows[v.index-1].offset+v.end>=a.answer_start+a.text.length)
   if(end<start||end-start>=20)continue
   if(norm(rows[entries[start].index-1].text.slice(entries[start].start,entries[end].end))!==norm(a.text))continue
   spans.add(start+':'+end)
  }
  if(entries.some(t=>t.ids.length!==8||!t.features.every(Number.isFinite)))throw Error('Invalid attention features')
  fs.writeSync(fd,JSON.stringify([id,serial,[...spans].map(s=>s.split(':').map(Number)),+!!q.answers.length,queries,entries.map(t=>[t.index,t.ids,t.features.map(v=>+v.toFixed(5))])])+'\n')
 }
}
fs.closeSync(fd)
