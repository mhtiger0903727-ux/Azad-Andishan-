// node training/pqa-person.cjs pqa_train.json people.txt
// python training/pqa-phrases.py people.txt > personModel.json
// Candidate ends share a start. Only article IDs 0..779 enter the fit.
const {passageFeatures,personSpans}=require('../ai/reader')
const fs=require('node:fs')
const data=JSON.parse(fs.readFileSync(process.argv[2])).data
if(data.length!==901)throw Error('Use original PersianQA training articles')
const fd=fs.openSync(process.argv[3],'w')
for(const [id,article] of data.entries()){
 let serial=0
 for(const p of article.paragraphs){
  const rows=passageFeatures(p.context,'چه کسی؟')
  const seen=new Set()
  function emit(start,end){
   if(seen.has(start))return
   const row=rows.find(r=>r.offset<=start&&r.offset+r.text.length>=end)
   if(!row)return
   const first=row.tokens.findIndex(t=>t.start+row.offset===start)
   const pool=personSpans(row,first)
   if(!pool.some(z=>z.answer.length===end-start))return
   seen.add(start)
   serial++
   for(const z of pool)fs.writeSync(fd,[id,serial,+(z.answer.length===end-start),1,...z.features].join(' ')+'\n')
  }
  const header=p.context.match(/^([^،.()؛]{3,48}?)\s+\((?:زاده|متولد|درگذشته)/)
  if(header)emit(0,header[1].length)
  for(const q of p.qas){
   if(!/چه کسی|کیست|کیه|چه شخصی|(?:نام|اسم) (?:همسر|پدر|مادر|خواهر|برادر)/.test(q.question))continue
   for(const a of q.answers){
    const value=a.text.trim().replace(/[.،]+$/,'')
    if(!value||value.length>60||/\p{N}|(?:^| )(?:بود|است|کرد|شد|در|به|را|از|که)(?: |$)/u.test(value))continue
    emit(a.answer_start+a.text.indexOf(value),a.answer_start+a.text.indexOf(value)+value.length)
   }
  }
 }
}
fs.closeSync(fd)
