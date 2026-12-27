// node training/pqa-retrieve.cjs pqa_train.json evidence.txt
// python training/pqa-fit.py evidence.txt retrieval > retrieval.json
// Replace the retrievalModel literal in reader.js with the exported JSON.
const fs=require('node:fs')
const {passageFeatures,retrievalFeatures}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
const file=fs.openSync(process.argv[3],'w')
for(const article of input.data.slice(0,780))for(const p of article.paragraphs)for(const q of p.qas){
 const rows=passageFeatures(p.context,q.question)
 const x=retrievalFeatures(rows,q.question)
 rows.forEach(({offset,text},i)=>{
  if(offset<0||!x[i].every(Number.isFinite))throw Error('Invalid row')
  const positive=q.answers.some(a=>a.answer_start>=offset&&a.answer_start+a.text.length<=offset+text.length)
  fs.writeSync(file,[6,+positive,...x[i]].join(' ')+'\n')
 })
}
fs.closeSync(file)
