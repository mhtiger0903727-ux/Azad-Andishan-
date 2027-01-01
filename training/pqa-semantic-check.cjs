// node training/pqa-semantic-check.cjs pqa_train.json vectors.json model.json
const fs=require('node:fs'),path=require('node:path')
const r=new Function(fs.readFileSync(path.join(__dirname,'../ai/reader.js'),'utf8').replace('return {semanticTokens,','return {inferScore,semanticTokens,')+';return AzadReader')()
const dataset=JSON.parse(fs.readFileSync(process.argv[2]))
if(dataset.data.length!==901)throw Error('Use pqa_train.json')
const vectors=JSON.parse(fs.readFileSync(process.argv[3])),model=JSON.parse(fs.readFileSync(process.argv[4]))
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const gates=[[.15,.03],[.2,.05],[.3,.08],[.4,.1],[.5,.15],[.6,.2]]
const counts=gates.map(()=>[0,0,0])
let n=0,hit=0,top=0
for(const x of dataset.data.slice(780))for(const p of x.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 n++
 const pool=r.semanticPool(r.passageFeatures(p.context,question),question,vectors)
 for(const z of pool)z.value=r.inferScore(model,z.features)
 pool.sort((a,b)=>b.value-a.value)
 if(!pool.length)continue
 const b=pool[0],gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
 const ok=z=>gold.has(norm(z.answer))
 hit+=pool.some(ok);top+=ok(b)
 for(const [i,[threshold,margin]] of gates.entries()){
  if(b.value<threshold||b.value-(pool[1]?.value||0)<margin||h?.sentence&&b.index!==h.index)continue
  counts[i][0]++;counts[i][1]+=ok(b);counts[i][2]+=!gold.size
 }
}
console.log({n,hit,top,gates,counts})
