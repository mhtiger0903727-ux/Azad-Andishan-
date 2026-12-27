// node training/pqa-context.cjs pqa_train.json > context.jsonl
const fs=require('node:fs')
const {passageFeatures}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
for(const [id,article] of input.data.entries())for(const p of article.paragraphs)for(const q of p.qas){
 const rows=passageFeatures(p.context,q.question)
 const label=rows.findIndex(r=>q.answers.some(a=>r.offset>=0&&a.answer_start>=r.offset&&a.answer_start+a.text.length<=r.offset+r.text.length))
 console.log(JSON.stringify([id,q.question,label,rows.map(r=>r.text)]))
}
