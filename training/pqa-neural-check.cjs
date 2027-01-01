// node training/pqa-neural-check.cjs pqa_train.json model.json
const fs=require('node:fs')
const r=require('../ai/reader'),model=JSON.parse(fs.readFileSync(process.argv[3]))
const dataset=JSON.parse(fs.readFileSync(process.argv[2]))
if(dataset.data.length!==901)throw Error('Use pqa_train.json')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const factorized=model.at(-1).length===4
const gates=factorized?[[.4,.1],[.5,.3],[.6,.4],[.7,.5],[.8,.7],[.9,1]]:[[-6,.1],[-4,.3],[-2,.4],[-1,.5],[0,.7],[1,1]]
const counts=gates.map(()=>[0,0,0])
let n=0,hit=0,top=0
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 n++
 const {candidates,nullScore,answerability}=r.neuralRead(r.passageFeatures(p.context,question),question,model)
 if(!candidates.length)continue
 const b=candidates[0],second=candidates[1]
 const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 const ok=z=>gold.has(norm(z.answer))
 hit+=candidates.some(ok);top+=ok(b)
 for(const [i,[threshold,margin]] of gates.entries()){
  if((factorized?answerability:b.value-nullScore)<threshold||b.value-(second?.value??-100)<margin||h?.sentence&&b.index!==h.index)continue
  counts[i][0]++;counts[i][1]+=ok(b);counts[i][2]+=!gold.size
 }
}
console.log({factorized,n,hit,top,gates,counts})
