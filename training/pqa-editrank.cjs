// Fit only annotated spans from first 600 articles. Deterministic near-boundary and cross-sentence rivals.
// node training/pqa-editrank.cjs pqa_train.json pairs.jsonl [worker] [workers]
const fs=require('node:fs'),r=require('../ai/reader')
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const d=JSON.parse(fs.readFileSync(file))
if(d.data.length!==901)throw Error('Use original pqa_train.json')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const fd=fs.openSync(out,'w')
let questions=0,pairs=0
for(const [id,a] of d.data.slice(0,600).entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  if(!q.answers.length)continue
  const Q=q.question.replace(/[؟? ]+$/,'')+'؟',pool=r.editPool(r.passageFeatures(p.context,Q),Q)
  const gold=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const pos=pool.find(c=>q.answers.some(a=>c.start===a.answer_start&&c.end===a.answer_start+a.text.length&&norm(c.answer)===norm(a.text)))
  if(!pos)continue
  const rival=pool.filter(c=>!gold.has(norm(c.answer)))
  const near=rival.filter(c=>c.index===pos.index).sort((a,b)=>Math.abs(a.i-pos.i)+Math.abs(a.j-pos.j)-Math.abs(b.i-pos.i)-Math.abs(b.j-pos.j)).slice(0,18)
  const similar=rival.filter(c=>c.j-c.i===pos.j-pos.i&&!near.includes(c))
  const other=rival.filter(c=>c.index!==pos.index&&!near.includes(c))
  const pick=(xs,n)=>Array.from({length:Math.min(n,xs.length)},(_,i)=>xs[Math.floor(i*xs.length/Math.min(n,xs.length))])
  const neg=[...new Set([...near,...pick(similar,8),...pick(other,8)])]
  if(!neg.length)continue
  questions++;pairs+=neg.length
  fs.writeSync(fd,JSON.stringify([id,serial,pos.features(),neg.map(c=>c.features())])+'\n')
 }
}
fs.closeSync(fd);console.log(JSON.stringify({questions,pairs}))
