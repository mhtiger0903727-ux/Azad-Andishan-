// Calibrate on articles 600..779; record predictions on 780..900 only for gate selection.
const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(process.env.PQA_RIVAL_BASE||path.resolve(__dirname,'../ai'))
const reader=path.join(base,'reader.js')
if(fs.readFileSync(reader,'utf8').includes(' const rivalModel140='))throw Error('Use training/pqa-rival-base.cjs for frozen replay and set PQA_RIVAL_BASE')
const r=require(reader)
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
  const rows=r.passageFeatures(p.context,Q),pred=r.rivalRead(rows,Q,model),g=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  if(rows.length<2)continue
  const b=pred.candidates[0],f=r.rivalConfidence(pred,rows,Q,h)
  if(!f)continue
  if(f.length!==20||!f.every(Number.isFinite))throw Error('Non-finite calibration feature')
  const poolExact=+pred.candidates.some(z=>g.has(norm(z.answer))),exact=+g.has(norm(b.answer))
  fs.writeSync(fd,JSON.stringify([id,exact,+!g.size,poolExact,f])+'\n')
 }
}
fs.closeSync(fd)
