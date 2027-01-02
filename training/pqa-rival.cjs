// Export training and calibration examples only (articles 0..779); no official test.
const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(process.env.PQA_RIVAL_BASE||path.resolve(__dirname,'../ai'))
const reader=path.join(base,'reader.js')
if(fs.readFileSync(reader,'utf8').includes(' const rivalModel140='))throw Error('Use training/pqa-rival-base.cjs for frozen replay and set PQA_RIVAL_BASE')
const r=require(reader)
const [file,out,worker=0,workers=1]=process.argv.slice(2)
const d=JSON.parse(fs.readFileSync(file))
if(d.data.length!==901)throw Error('Use original pqa_train.json')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const fd=fs.openSync(out,'w')
let n=0,supported=0
for(const [id,a] of d.data.slice(0,780).entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  const Q=q.question.replace(/[؟? ]+$/,'')+'؟',rows=r.passageFeatures(p.context,Q),x=r.rivalInput(rows,Q)
  if(!x)continue
  const gold=[]
  for(const [rank,e] of x.entries.entries()){
   const row=rows[e.index-1]
   for(const a of q.answers){
    const i=row.tokens.findIndex(t=>row.offset+t.start<=a.answer_start&&row.offset+t.end>a.answer_start)
    const j=row.tokens.findIndex(t=>row.offset+t.start<a.answer_start+a.text.length&&row.offset+t.end>=a.answer_start+a.text.length)
    if(i>=0&&j>=i&&j-i<24&&norm(row.text.slice(row.tokens[i].start,row.tokens[j].end))===norm(a.text))gold.push([rank,i,j])
   }
  }
  const el=x.entries.map(e=>[e.features,e.A,e.B,e.I])
  fs.writeSync(fd,JSON.stringify([id,serial,+!!q.answers.length,gold,x.nullFeatures,x.length,el])+'\n')
  n++;supported+=+!!gold.length
 }
}
fs.closeSync(fd);console.log(JSON.stringify({questions:n,supported}))
