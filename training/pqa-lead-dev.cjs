// Create a separate development-only robustness fixture for tests/pqa-score.cjs.
const fs=require('node:fs')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const data=input.data.slice(780)
const prefix='دیروز یک مداد بنفش روی میز کنار پنجره بود. '
for(const article of data)for(const p of article.paragraphs){
 p.context=prefix+p.context
 for(const q of p.qas)for(const a of q.answers)a.answer_start+=prefix.length
}
fs.writeFileSync(process.argv[3],JSON.stringify({data}))
