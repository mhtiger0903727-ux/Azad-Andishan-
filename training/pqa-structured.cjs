// node training/pqa-structured.cjs pqa_train.json model.json
const fs=require('node:fs'),r=require('../ai/reader'),model=JSON.parse(fs.readFileSync(process.argv[3]))
const dataset=JSON.parse(fs.readFileSync(process.argv[2]))
if(dataset.data.length!==901||model.lengthBias?.length!==20)throw Error('Use original training dataset and structured model')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const records=[]
let n=0,hit=0,top=0
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 n++
 const {candidates,answerability,spanProbability}=r.attentionRead(r.passageFeatures(p.context,question),question,model)
 if(!candidates.length)continue
 const b=candidates[0],second=candidates[1]
 const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 const ok=z=>gold.has(norm(z.answer))
 hit+=+candidates.some(ok);top+=+ok(b)
 if(h?.sentence&&b.index!==h.index)continue
 records.push({p:answerability,margin:b.value-(second?.value??-100),confidence:spanProbability,correct:ok(b),missing:!gold.size})
}
console.log('unresolved',n,'pool hits',hit,'top exact',top,'citation-compatible',records.length)
for(const a of [.4,.5,.6,.7,.8,.9])for(const m of [.1,.2,.4,.7])for(const p of [.05,.1,.2,.3]){
 const selected=records.filter(x=>x.p>=a&&x.margin>=m&&x.confidence>=p)
 console.log(a,m,p,selected.length,selected.filter(x=>x.correct).length,selected.filter(x=>x.missing).length)
}
