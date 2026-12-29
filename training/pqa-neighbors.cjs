// node training/pqa-neighbors.cjs pqa_train.json evidence.txt
// python training/pqa-fit.py evidence.txt neighbors > neighborModel.json
// Only training articles 0..779 contribute to the fitted model.
const fs=require('node:fs')
const {passageFeatures,retrievalFeatures,neighborFeatures}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
const file=fs.openSync(process.argv[3],'w')
for(const [id,article] of input.data.entries()){
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const rows=passageFeatures(p.context,q.question)
  const x=neighborFeatures(rows,q.question,retrievalFeatures(rows,q.question))
  rows.forEach(({offset,text},i)=>{
   if(offset<0||!x[i].every(Number.isFinite))throw Error('Invalid row')
   const positive=q.answers.some(a=>a.answer_start>=offset&&a.answer_start+a.text.length<=offset+text.length)
   fs.writeSync(file,[id,serial,+positive,+!!q.answers.length,...x[i].map(v=>+v.toFixed(6))].join(' ')+'\n')
  })
 }
}
fs.closeSync(file)
