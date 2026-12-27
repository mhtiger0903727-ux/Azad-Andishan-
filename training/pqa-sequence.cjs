// node training/pqa-sequence.cjs pqa_train.json sequences.txt
// Keep each question's token sequence intact for sentence-level normalization.
const fs=require('node:fs')
const {passageFeatures,roleFeatures}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
const file=fs.openSync(process.argv[3],'w')
for(const [id,article] of input.data.entries())for(const p of article.paragraphs)for(const q of p.qas){
 if(!q.answers.length)continue
 for(const row of passageFeatures(p.context,q.question)){
  if(row.offset<0||!row.tokens.length||row.tokens.length>300)continue
  const a=q.answers.find(a=>a.answer_start>=row.offset&&a.answer_start+a.text.length<=row.offset+row.text.length)
  if(!a)continue
  const lo=a.answer_start-row.offset,hi=lo+a.text.length
  const features=roleFeatures(row,q.question)
  const first=row.tokens.findIndex(t=>t.end>lo),last=row.tokens.findLastIndex(t=>t.start<hi)
  if(first<0||last<first)continue
  row.tokens.forEach((t,i)=>{
   const x=features(i)
   if(!x.every(Number.isFinite))throw Error('Non-numeric input')
   fs.writeSync(file,[id,i,+(i===first),+(i===last),+(i>=first&&i<=last),...x].join(' ')+'\n')
  })
 }
}
fs.closeSync(file)
