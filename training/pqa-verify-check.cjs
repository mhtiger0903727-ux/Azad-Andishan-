// node training/pqa-verify-check.cjs pqa_train.json sparse.json verify.json
const fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../ai/reader.js'),'utf8').replace('return {verifyPool,','return {inferScore,verifyPool,')
const r=new Function(source+';return AzadReader')()
const dataset=JSON.parse(fs.readFileSync(process.argv[2]))
if(dataset.data.length!==901)throw Error('Use pqa_train.json')
const boundary=JSON.parse(fs.readFileSync(process.argv[3])),model=JSON.parse(fs.readFileSync(process.argv[4]))
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const gates=[ [.1,.5,.02],[.2,.6,.05],[.3,.7,.08],[.4,.8,.1],[.5,.8,.15],[.6,.9,.15],[.7,.9,.2] ]
const counts=gates.map(()=>[0,0,0])
let n=0,hit=0,top=0
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 n++
 const {candidates,questionFeatures}=r.verifyPool(r.passageFeatures(p.context,question),question,boundary)
 if(!candidates.length)continue
 const a=r.inferScore(model[1],questionFeatures)
 for(const z of candidates)z.value=r.inferScore(model[0],z.features)
 candidates.sort((a,b)=>b.value-a.value)
 const b=candidates[0],second=candidates[1]
 const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 const ok=z=>gold.has(norm(z.answer))
 hit+=candidates.some(ok);top+=ok(b)
 for(const [i,[threshold,answerable,margin]] of gates.entries()){
  if(b.value<threshold||a<answerable||b.value-(second?.value||0)<margin||h?.sentence&&b.index!==h.index)continue
  counts[i][0]++;counts[i][1]+=ok(b);counts[i][2]+=!gold.size
 }
}
console.log({n,hit,top,gates,counts})
