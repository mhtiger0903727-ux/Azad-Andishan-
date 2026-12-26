// Diagnostic only. Oracle sentence selection and best reference match.
// These counts are upper bounds for the learned span path, not QA scores.
// Run with node tests/pqa-candidates.cjs pqa_test.json
const fs=require('node:fs')
const r=require('../ai/reader')
function measure(data){
 const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
 const results={positive:0,inSentence:0,within24:0,shortlist9:0,shortlist15:0,shortlist24:0}
 for(const a of data)for(const p of a.paragraphs)for(const q of p.qas){
  if(!q.answers.length)continue
  results.positive++
  const refs=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const hit=new Set()
  for(const row of r.passageFeatures(p.context,q.question)){
   if(![...refs].some(s=>norm(row.text).includes(s)))continue
   hit.add('inSentence')
   const {bounds}=r.shortlist(row),tokens=row.tokens
   const order=n=>tokens.map((_,i)=>i).sort((a,b)=>bounds[b][n]-bounds[a][n])
   const left=order(0),right=order(1)
   for(let i=0;i<tokens.length;i++)for(let j=i;j<Math.min(tokens.length,i+24);j++){
    if(!refs.has(norm(row.text.slice(tokens[i].start,tokens[j].end))))continue
    hit.add('within24')
    for(let n of [9,15,24])if(left.indexOf(i)<n&&right.indexOf(j)<n)hit.add('shortlist'+n)
   }
  }
  for(const k of hit)results[k]++
 }
 return results
}
if(process.argv[2]){
 const counts=measure(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).data)
 console.log(counts)
}else{
 const assert=require('node:assert/strict')
 const p={context:'مینا در سال ۱۳۶۰ به رشت رفت.',qas:[
  {question:'مینا چه سالی به رشت رفت؟',answers:[{text:'1360'},{text:'۱۳۶۰'}]},
  {question:'هزینه چقدر بود؟',answers:[]},
  {question:'نام خواهر مینا چیست؟',answers:[{text:'مهتاب'}]}
 ]}
 assert.deepEqual(measure([{paragraphs:[p]}]),{positive:2,inSentence:1,within24:1,shortlist9:1,shortlist15:1,shortlist24:1})
}
