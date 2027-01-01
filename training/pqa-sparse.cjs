// node training/pqa-sparse.cjs pqa_train.json sparse.bin
// Binary records: uint16 article, serial, sentence, token, start, end, inside, feature count, feature IDs.
// Only the first 780 articles are used for fitting; remaining articles are reserved for dev.
const fs=require('node:fs')
const {passageFeatures,sparseSources,sparseBoundaries}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const limit=Number(process.argv[4]||780)
if(!Number.isInteger(limit)||limit<1||limit>780)throw Error('Invalid training cutoff')
const fd=fs.openSync(process.argv[3],'w')
for(const [id,article] of input.data.entries()){
 if(id>=limit)break
 let serial=0
 for(const p of article.paragraphs)for(const q of p.qas){
  serial++
  const question=q.question.replace(/[؟? ]+$/,'')+'؟'
  const rows=passageFeatures(p.context,question)
  const sources=sparseSources(rows,question)
  for(const row of rows){
   if(row.tokens.length===0||row.tokens.length>100||row.offset<0)continue
   const ref=q.answers.filter(a=>a.answer_start>=row.offset&&a.answer_start+a.text.length<=row.offset+row.text.length)
   // Supply oracle sentence at training time even when retrieval missed it.
   let rank=sources.findIndex(s=>s.index===row.index+1)
   if(rank<0&&!ref.length)continue
   const score=rank<0?0:sources[rank].score
   if(rank<0)rank=2
   const feature=sparseBoundaries(row,question,rank,score)
   const ranges=ref.map(a=>[a.answer_start-row.offset,a.answer_start-row.offset+a.text.length])
   row.tokens.forEach((t,i)=>{
    const start=+ranges.some(([a])=>t.start===a)
    const end=+ranges.some(([,b])=>t.end===b)
    const inside=+ranges.some(([a,b])=>t.start>=a&&t.end<=b)
    const vals=[id,serial,row.index,i,start,end,inside,feature[i].length,...feature[i]]
    const b=Buffer.allocUnsafe(vals.length*2)
    vals.forEach((v,j)=>b.writeUInt16LE(v,j*2))
    fs.writeSync(fd,b)
   })
  }
 }
}
fs.closeSync(fd)
