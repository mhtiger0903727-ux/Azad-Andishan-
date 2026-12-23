const fs=require('node:fs')
const {coverage,passageFeatures}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
const file=fs.openSync(process.argv[3],'w')
// Optional article-level split. Keep all questions for one passage together.
const split=process.argv[4]||'all'
if(!['fit','dev','all'].includes(split))throw Error('Use fit, dev or all')
const articles=split==='fit'?input.data.slice(0,780):split==='dev'?input.data.slice(780):input.data
for(const article of articles)for(const p of article.paragraphs)for(const q of p.qas){
 const rows=passageFeatures(p.context,q.question)
 if(process.argv[5]==="coverage"){const v=coverage(rows);if(v.length)fs.writeSync(file,[3,+!!q.answers.length,...v].join(" ")+"\n");continue}
 for(const r of rows){
  const a=q.answers.find(a=>a.answer_start>=r.offset&&a.answer_start+a.text.length<=r.offset+r.text.length)
  fs.writeSync(file,[0,+!!a,...r.x].join(' ')+'\n')
  if(a){
   const lo=a.answer_start-r.offset,hi=lo+a.text.length
   const span=r.tokens.filter(t=>t.end>lo&&t.start<hi)
   if(!span.length)continue
   const start=span[0].start,end=span.at(-1).end
   const first=r.tokens.indexOf(span[0]),last=first+span.length-1
   const examples=new Set()
   const add=(i,j)=>{
    if(i<0||j<i||j>=r.tokens.length||j-i>=24||examples.has(i+':'+j))return
    examples.add(i+':'+j)
    fs.writeSync(file,[2,+(i===first&&j===last),...r.span(i,j)].join(' ')+'\n')
   }
   if(span.length<=24){
    add(first,last)
    // Contrast complete sentences with near-complete distractors.
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)add(i,r.tokens.length-1-j)
    for(let d=-3;d<=3;d++){add(first+d,last);add(first,last+d);add(first+d,last+d)}
    for(let i=0;i<r.tokens.length;i+=2){add(i,i);add(i,i+(i*7+first)%9)}
   }
   r.tokens.forEach((t,i)=>fs.writeSync(file,[1,+(t.start<=start&&t.end>start),+(t.start<end&&t.end>=end),...r.boundary(i)].join(' ')+'\n'))
  }
 }
}
fs.closeSync(file)
