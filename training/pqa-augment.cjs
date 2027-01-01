// node training/pqa-augment.cjs pqa_train.json augmented.txt
// Append additional cloze questions, all derived from annotated training
// sentences in articles 0..779. Development articles are never augmented.
const fs=require('node:fs')
const {passageFeatures,neuralRows}=require('../ai/reader')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
function cloze(context,q){
 if(!q.answers.length)return null
 const rows=passageFeatures(context,q.question)
 const kind=/چند|چقدر|چه مقدار|تعداد/.test(q.question)?'چه تعداد':
  /چه سال|چه زمانی|تاریخ|کدام سال/.test(q.question)?'چه زمانی':
  /کجا|کدام شهر|چه کشور|چه شهر/.test(q.question)?'کدام مکان':
  /چه کسی|کیست|کیه|چه شخص|نام|اسم/.test(q.question)?'چه کسی':
  /چرا|علت|دلیل/.test(q.question)?'به چه دلیل':
  /چگونه|چطور/.test(q.question)?'به چه روشی':'چه چیزی'
 for(const a of q.answers){
  const row=rows.find(r=>r.offset>=0&&a.answer_start>=r.offset&&a.answer_start+a.text.length<=r.offset+r.text.length)
  if(!row||row.seq.length<5||row.seq.length>120)continue
  const lo=a.answer_start-row.offset,hi=lo+a.text.length
  const i=row.tokens.findIndex(t=>t.end>lo),j=row.tokens.findLastIndex(t=>t.start<hi)
  if(i<0||j<i||j-i>=20||norm(row.text.slice(row.tokens[i].start,row.tokens[j].end))!==norm(a.text))continue
  const left=row.tokens.slice(Math.max(0,i-8),i).map(t=>row.text.slice(t.start,t.end))
  const right=row.tokens.slice(j+1,j+9).map(t=>row.text.slice(t.start,t.end))
  if(left.length+right.length<4)continue
  const question=[...left,kind,...right].join(' ')+'؟'
  if(question.length>180||norm(question).includes(norm(a.text))||norm(question)===norm(q.question))continue
  return {question,answer:a}
 }
 return null
}
function run(file,out){
 const input=JSON.parse(fs.readFileSync(file))
 if(input.data.length!==901)throw Error('Use pqa_train.json')
 const fd=fs.openSync(out,'w')
 let groups=0,tokens=0
 for(const [id,article] of input.data.slice(0,780).entries()){
  let serial=0
  for(const p of article.paragraphs)for(const q of p.qas){
   serial++
   const sample=cloze(p.context,q)
   if(!sample)continue
   const {question,answer:a}=sample,rows=passageFeatures(p.context,question)
   const items=neuralRows(rows,question)
   if(!items.length)continue
   const start=items.findIndex(v=>v.index>0&&rows[v.index-1].offset+v.start<=a.answer_start&&rows[v.index-1].offset+v.end>a.answer_start)
   if(start<=0)continue
   const end=items.findIndex(v=>v.index===items[start].index&&rows[v.index-1].offset+v.start<a.answer_start+a.text.length&&rows[v.index-1].offset+v.end>=a.answer_start+a.text.length)
   if(end<start||end-start>=20)continue
   if(norm(rows[items[start].index-1].text.slice(items[start].start,items[end].end))!==norm(a.text))continue
   groups++;tokens+=items.length
   for(const [i,t] of items.entries()){
    if(!t.features.every(Number.isFinite)||t.ids.length!==12)throw Error('Invalid feature')
    fs.writeSync(fd,[id,-serial,t.index,t.token,+(i===start),+(i===end),+(i>=start&&i<=end),1,...t.ids,...t.features.map(v=>+v.toFixed(7))].join(' ')+'\n')
   }
  }
 }
 fs.closeSync(fd)
 console.log({groups,tokens})
}
if(require.main===module)run(process.argv[2],process.argv[3])
module.exports={cloze}
