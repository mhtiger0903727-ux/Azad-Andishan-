// Length-stratified cited-span utility learning: no official test access.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(process.env.PQA_UTILITY_BASE||path.resolve(__dirname,'../ai'))
const reader=path.join(source,'reader.js')
if(fs.readFileSync(reader,'utf8').includes(' const utilityModel143='))throw Error('Use pqa-utility143-base.cjs to replay')
const r=require(reader)
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const d=JSON.parse(fs.readFileSync(file))
if(d.data.length!==901)throw Error('Expected original training split')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const f1=(x,y)=>{const a=x.split(' '),b=y.split(' '),m=new Map();for(const t of a)m.set(t,(m.get(t)||0)+1);let k=0;for(const t of b)if(m.get(t)){k++;m.set(t,m.get(t)-1)}return 2*k/(a.length+b.length)}
const fd=fs.openSync(out,'w')
for(const [id,a] of d.data.entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  if(p.context.length<300)continue
  const Q=q.question.replace(/[؟? ]+$/,'')+'؟'
  if(/نیست|نمی|نبود|نشد|به جز|غیر از/.test(Q))continue
  const h=r.passage(p.context,Q)
  if(h?.answer||h?.unknown||!h?.sentence)continue
  const pool=r.utilityPool(r.passageFeatures(p.context,Q),Q,h)
  if(!pool.length)continue
  const g=new Set(q.answers.map(a=>norm(a.text)).filter(Boolean))
  if(pool.some(z=>!z.features.every(Number.isFinite)))throw Error('Nonfinite feature')
  const labels=pool.map(z=>{const s=norm(z.answer),exact=+g.has(s),partial=g.size?Math.max(...[...g].map(y=>f1(s,y))):0;return [exact,partial,z.features]})
  fs.writeSync(fd,JSON.stringify([id,serial,+!g.size,labels])+'\n')
 }
}
fs.closeSync(fd)
