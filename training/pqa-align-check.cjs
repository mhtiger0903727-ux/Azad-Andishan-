// node training/pqa-align-check.cjs pqa_train.json model.json
// Evaluate retrieval on the held-out development articles only.
const fs=require('node:fs'),path=require('node:path')
const r=new Function(fs.readFileSync(path.join(__dirname,'../ai/reader.js'),'utf8').replace('return {alignPool,','return {inferScore,rerouteModel,alignPool,')+';return AzadReader')(),model=JSON.parse(fs.readFileSync(process.argv[3]))
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
let n=0,base=0,next=0,recovered=0,lost=0,offers=0,missing=0
const dataset=JSON.parse(fs.readFileSync(process.argv[2]))
if(dataset.data.length!==901)throw Error('Use pqa_train.json')
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const rows=r.passageFeatures(p.context,question)
 const orig=r.reroutePool(rows,question)
 for(const z of orig)z.score=r.inferScore(r.rerouteModel,z.features)
 orig.sort((a,b)=>b.score-a.score)
 const pool=r.alignPool(rows,question)
 for(const z of pool)z.score=r.inferScore(model,z.features)
 pool.sort((a,b)=>b.score-a.score)
 const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 const yes=z=>!!z&&[...gold].some(a=>norm(z.sentence).includes(a))
 if(gold.size){n++;base+=yes(orig[0]);next+=yes(pool[0]);recovered+=!yes(orig[0])&&yes(pool[0]);lost+=yes(orig[0])&&!yes(pool[0])}
 if(pool[0]?.score>=.5&&pool[0].score-(pool[1]?.score||0)>=.15){offers++;missing+=!gold.size}
}
console.log({n,base,next,recovered,lost,offers,missing})
