// node training/pqa-contrast.cjs pqa_train.json spans.txt
// python training/pqa-fit.py spans.txt contrast > contrast.json
// Replace the contrastModel literal in reader.js with that JSON.
// Train only on the first 780 training articles, using plausible distractors
// from the existing frozen start/end models. No boundary probabilities as inputs.
const {passageFeatures,shortlist,spanContext}=require('../ai/reader')
const fs=require('node:fs')
const articles=JSON.parse(fs.readFileSync(process.argv[2])).data.slice(0,780)
const out=fs.openSync(process.argv[3],'w')
for(const article of articles)for(const p of article.paragraphs)for(const q of p.qas){
 if(!q.answers.length)continue
 for(const row of passageFeatures(p.context,q.question)){
  const a=q.answers.find(a=>a.answer_start>=row.offset&&a.answer_start+a.text.length<=row.offset+row.text.length)
  if(!a||row.offset<0||row.tokens.length>300)continue
  const lo=a.answer_start-row.offset,hi=lo+a.text.length
  const first=row.tokens.findIndex(t=>t.end>lo),last=row.tokens.findLastIndex(t=>t.start<hi)
  if(first<0||last<first||last-first>=24)continue
  const {starts,ends}=shortlist(row),features=spanContext(row,q.question)
  const pairs=[[first,last]]
  for(const i of starts)for(const j of ends)if(j>=i&&j-i<24&&(i!==first||j!==last))pairs.push([i,j])
  for(const [i,j] of pairs){
   const values=features(i,j)
   if(!values.every(Number.isFinite))throw Error('Non-numeric input')
   fs.writeSync(out,[4,+(i===first&&j===last),...values].join(' ')+'\n')
  }
 }
}
fs.closeSync(out)
