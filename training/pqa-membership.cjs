// node training/pqa-membership.cjs pqa_train.json tokens.txt
// python training/pqa-fit.py tokens.txt membership > membership.json
// Replace the membershipModel literal in reader.js with the exported JSON.
const fs=require('node:fs')
const {passageFeatures,membership}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
const file=fs.openSync(process.argv[3],'w')
for(const article of input.data.slice(0,780))for(const p of article.paragraphs)for(const q of p.qas){
 if(!q.answers.length)continue
 for(const row of passageFeatures(p.context,q.question)){
  if(row.offset<0||!row.tokens.length||row.tokens.length>300)continue
  const a=q.answers.find(a=>a.answer_start>=row.offset&&a.answer_start+a.text.length<=row.offset+row.text.length)
  if(!a)continue
  const lo=a.answer_start-row.offset,hi=lo+a.text.length
  const features=membership(row,q.question)
  row.tokens.forEach((t,i)=>{
   const x=features(i)
   if(!x.every(Number.isFinite))throw Error('Non-numeric input')
   fs.writeSync(file,[5,+(t.end>lo&&t.start<hi),...x].join(' ')+'\n')
  })
 }
}
fs.closeSync(file)
