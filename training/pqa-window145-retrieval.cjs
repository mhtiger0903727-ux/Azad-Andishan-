// Learn source-evidence retrieval from original annotated offsets, never official test.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(process.env.PQA_WINDOW_BASE||path.resolve(__dirname,'../ai'))
const r=require(path.join(source,'reader.js'))
const [file,out,worker=0,workers=1]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file))
if(d.data.length!==901)throw Error('Use original training dataset')
const fd=fs.openSync(out,'w')
for(const [id,a] of d.data.slice(0,600).entries()){
 if(id%workers!==+worker)continue
 let serial=0
 for(const p of a.paragraphs)for(const q of p.qas){
  serial++
  if(p.context.length<300)continue
  const Q=q.question.replace(/[؟? ]+$/,'')+'؟',rows=r.passageFeatures(p.context,Q),zs=r.windowEvidence145(rows,Q)
  if(!zs.length)continue
  const labels=zs.map(z=>{const row=rows[z.index-1];return [+q.answers.some(a=>a.answer_start>=row.offset&&a.answer_start+a.text.length<=row.offset+row.text.length),z.features]})
  if(labels.some(x=>!x[1].every(Number.isFinite)))throw Error('Nonfinite retrieval feature')
  fs.writeSync(fd,JSON.stringify([id,serial,labels])+'\n')
 }
}
fs.closeSync(fd)
