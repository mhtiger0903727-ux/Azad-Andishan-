// node training/pqa-nullspan-check.cjs pqa_train.json model.json gate.json
// Only the 121 development articles are used to choose the promotion gate.
const fs=require('node:fs'),r=require('../ai/reader')
const [file,ptr,gateFile]=process.argv.slice(2)
const model=JSON.parse(fs.readFileSync(ptr)),dataset=JSON.parse(fs.readFileSync(file))
if(dataset.data.length!==901||model.lengthBias?.length!==20||!model.pairStart)throw Error('Use original training dataset and joint null/span model')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const records=[]
let n=0,hit=0,top=0,abstainCorrect=0
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const h=r.passage(p.context,question)
 if(h?.answer||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 n++
 const rows=r.passageFeatures(p.context,question)
 if(rows.length>60||question.length>180)continue
 const pred=r.attentionRead(rows,question,model)
 if(!pred.candidates.length||!Number.isFinite(pred.nullProbability))continue
 const [b,second]=pred.candidates,gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 const ok=z=>gold.has(norm(z.answer))
 hit+=+pred.candidates.some(ok);top+=+ok(b)
 abstainCorrect+=+(!gold.size&&pred.nullProbability>pred.spanProbability)
 if(h?.sentence&&b.index!==h.index)continue
 records.push({null:pred.nullProbability,span:pred.spanProbability,answerability:pred.answerability,margin:b.value-(second?.value??-100),exact:ok(b),missing:!gold.size})
}
console.log(JSON.stringify({unresolved:n,poolExact:hit,topExact:top,nullPreferredOnMissing:abstainCorrect,citationCompatible:records.length}))
const options=[]
for(const span of [.002,.005,.01,.02,.04,.08,.12,.2,.35])
for(const maxNull of [.25,.5,.65,.8,.9,.95,.98])
for(const answerability of [.55,.65,.75,.85,.9])
for(const margin of [.05,.1,.2,.4,.7]){
 const x=records.filter(r=>r.span>=span&&r.null<=maxNull&&r.answerability>=answerability&&r.margin>=margin)
 options.push({span,maxNull,answerability,margin,offered:x.length,exact:x.filter(r=>r.exact).length,falseDirect:x.filter(r=>r.missing).length})
}
const best=(a,b)=>b.exact-a.exact||a.offered-b.offered||a.maxNull-b.maxNull||b.answerability-a.answerability||b.span-a.span||b.margin-a.margin
const safe=options.filter(x=>x.falseDirect===0).sort(best)[0]||{span:1,maxNull:0,answerability:1,margin:20,offered:0,exact:0,falseDirect:0}
const diagnostic=[...options].sort((a,b)=>b.exact-a.exact||a.falseDirect-b.falseDirect||a.offered-b.offered)[0]
const trial=safe.exact?safe:diagnostic
console.log('safe',JSON.stringify(safe))
console.log('diagnostic',JSON.stringify(diagnostic))
console.log('trial',JSON.stringify(trial))
for(const x of [...options].sort((a,b)=>b.exact-a.exact||a.falseDirect-b.falseDirect||a.offered-b.offered).slice(0,20))console.log(JSON.stringify(x))
fs.writeFileSync(gateFile,JSON.stringify({safe,diagnostic,trial}))
