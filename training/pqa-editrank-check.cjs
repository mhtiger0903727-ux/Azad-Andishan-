// Unresolved-baseline examples: calibrate articles 600..779; threshold selection only 780..900.
// node training/pqa-editrank-check.cjs pqa_train.json model.json output.jsonl [worker] [workers]
const fs=require('node:fs'),r=require('../ai/reader')
const [file,ptr,out,worker=0,workers=1]=process.argv.slice(2)
const model=JSON.parse(fs.readFileSync(ptr)),d=JSON.parse(fs.readFileSync(file))
if(d.data.length!==901)throw Error('Use original training dataset')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const fd=fs.openSync(out,'w')
for(const [id,a] of d.data.entries()){
 if(id<600||id%workers!==+worker)continue
 for(const p of a.paragraphs)for(const q of p.qas){
  const Q=q.question.replace(/[؟? ]+$/,'')+'؟',h=r.passage(p.context,Q)
  if(h?.answer||h?.unknown||p.context.length<300||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(Q))continue
  const rows=r.passageFeatures(p.context,Q),c=r.editRank(rows,Q,model),g=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  const b=c[0]
  if(!b)continue
  const f=r.editConfidence(c,rows,Q,h)
  if(!f)continue
  const poolExact=+c.some(z=>g.has(norm(z.answer))),exact=+g.has(norm(b.answer))
  fs.writeSync(fd,JSON.stringify([id,exact,+!g.size,poolExact,f])+'\n')
 }
}
fs.closeSync(fd)
