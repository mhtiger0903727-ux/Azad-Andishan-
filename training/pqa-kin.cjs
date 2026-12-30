// node training/pqa-kin.cjs pqa_train.json kin.txt
// python training/pqa-phrases.py kin.txt > kinModel.json
// Include shifted starts as negative spans. Only article IDs 0..779 enter the fit.
const {passageFeatures,kinSpans}=require('../ai/reader')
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
   const pool=kinSpans(row,first)
   if(!pool.some(z=>z.answer.length===end-start))return
   seen.add(start)
   serial++
   for(const z of pool)fs.writeSync(fd,[id,serial,+(z.answer.length===end-start),1,...z.features].join(' ')+'\n')
   for(const shifted of [first-1,first+1]){
    if(shifted<0||shifted>=row.tokens.length)continue
    for(const z of kinSpans(row,shifted))fs.writeSync(fd,[id,serial,0,1,...z.features].join(" ")+"\n")
   }
  }
  const header=p.context.match(/^([^،.()؛]{3,48}?)\s+\((?:زاده|متولد|درگذشته)/)
  if(header)emit(0,header[1].length)
  for(const q of p.qas){
   if(!/چه کسی|کیست|کیه|چه شخصی|بابای|مامان|همسر|فرزند|نام کامل|اسم کامل|(?:نام|اسم) (?:همسر|پدر|مادر|خواهر|برادر)/.test(q.question))continue
   for(const a of q.answers){
    const value=a.text.trim().replace(/[.،]+$/,'')
    if(!value||value.length>60||/\p{N}|(?:^| )(?:بود|است|کرد|شد|در|به|را|از|که)(?: |$)/u.test(value))continue
    emit(a.answer_start+a.text.indexOf(value),a.answer_start+a.text.indexOf(value)+value.length)
   }
  }
 }
}
fs.closeSync(fd)
