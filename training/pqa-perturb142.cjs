// Counterfactual question perturbation — original training articles only.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(process.env.PQA_CONTRAST_BASE||path.resolve(__dirname,'../ai'))
const reader=path.join(source,'reader.js')
if(fs.readFileSync(reader,'utf8').includes(' const contrastModel142='))throw Error('Use pqa-perturb142-base.cjs to replay')
const r=require(reader)
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const d=JSON.parse(fs.readFileSync(file))
if(d.data.length!==901)throw Error('Expected original training split')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const fd=fs.openSync(out,'w')
for(const [id,a] of d.data.entries()){
 if(id<600||id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  if(p.context.length<300)continue
  const Q=q.question.replace(/[؟? ]+$/,'')+'؟'
  if(/نیست|نمی|نبود|نشد|به جز|غیر از/.test(Q))continue
  const h=r.passage(p.context,Q)
  if(h?.answer||h?.unknown)continue
  const pool=r.contrastPool(p.context,r.passageFeatures(p.context,Q),Q,h)
  if(!pool.length)continue
  const g=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  if(pool.some(z=>!z.features.every(Number.isFinite)))throw Error('Nonfinite feature')
  fs.writeSync(fd,JSON.stringify([id,serial,+!g.size,pool.map(z=>[+g.has(norm(z.answer)),z.features])])+'\n')
 }
}
fs.closeSync(fd)
