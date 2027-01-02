// Learn cross-sentence candidate selection on 600..719; gate on 720..779; evaluate development 780..900.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(process.env.PQA_WINDOW_BASE||path.resolve(__dirname,'../ai'))
const reader=path.join(source,'reader.js')
if(fs.readFileSync(reader,'utf8').includes(' const windowModel145='))throw Error('Use frozen base to replay')
const r=require(reader)
const [file,ptr,out,worker=0,workers=1]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file)),retrieval=JSON.parse(fs.readFileSync(ptr)).rank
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
  if(h?.answer||h?.unknown||!h?.sentence)continue
  const pool=r.windowPool145(r.passageFeatures(p.context,Q),Q,h,retrieval)
  if(!pool.length)continue
  const g=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  if(pool.some(z=>z.features.length!==113||!z.features.every(Number.isFinite)))throw Error('Invalid span feature')
  const labels=pool.map(z=>[+g.has(norm(z.answer)),z.features])
  fs.writeSync(fd,JSON.stringify([id,serial,+!g.size,labels])+'\n')
 }
}
fs.closeSync(fd)
