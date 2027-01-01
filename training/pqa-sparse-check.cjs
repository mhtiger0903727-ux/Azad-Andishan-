// node training/pqa-sparse-check.cjs pqa_train.json model.json
const fs=require('node:fs')
const r=require('../ai/reader'), model=JSON.parse(fs.readFileSync(process.argv[3]))
const dataset=JSON.parse(fs.readFileSync(process.argv[2]))
if(dataset.data.length!==901)throw Error('Use pqa_train.json')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
let n=0,all=0,top=0,hit=0
const gates=[[-3,0,.0],[-1,.3,.2],[0,.5,.3],[.5,.7,.4],[1,1,.4],[1.5,1.2,.5],[2,1.5,.5],[2.5,2,.6]]
const counts=gates.map(()=>[0,0,0])
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 n++
 const pool=r.sparseRank(r.passageFeatures(p.context,question),question,model)
 const b=pool[0],second=pool[1]
 const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 if(!b)continue
 all++
 const ok=z=>gold.has(norm(z.answer))
 hit+=pool.some(ok)
 top+=ok(b)
 for(const [i,[threshold,margin,confidence]] of gates.entries()){
  if(Math.min(b.a,b.b)<threshold||b.value-(second?.value??-100)<margin||b.confidence<confidence||h?.sentence&&b.index!==h.index)continue
  counts[i][0]++; counts[i][1]+=ok(b); counts[i][2]+=!gold.size
 }
}
console.log({n,all,top,hit,gates,counts})
