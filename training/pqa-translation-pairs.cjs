// node training/pqa-translation-pairs.cjs pqa_train.json pairs.jsonl
// Learn question/context lexical correspondences only from articles 0..599.
const fs=require('node:fs'),{passageFeatures}=require('../ai/reader')
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==901)throw Error('Use pqa_train.json')
const fd=fs.openSync(process.argv[3],'w')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/[ۀة]/g,'ه').replace(/[\u064b-\u065f]/g,'').replace(/‌/g,'').toLowerCase()
const words=s=>norm(s).match(/[\p{L}\p{N}]+/gu)||[]
for(const [id,a] of input.data.slice(0,600).entries())for(const p of a.paragraphs)for(const q of p.qas){
 if(!q.answers.length)continue
 const rows=passageFeatures(p.context,q.question)
 for(const answer of q.answers){
  const r=rows.find(z=>z.offset<=answer.answer_start&&z.offset+z.text.length>=answer.answer_start+answer.text.length)
  if(!r)continue
  const i=answer.answer_start-r.offset
  // Exclude the answer occurrence itself: learn the given cues, not answer words.
  const source=words(r.text.slice(0,i)+' '+r.text.slice(i+answer.text.length)).filter(w=>w.length>1)
  const target=words(q.question).filter(w=>w.length>1)
  if(source.length>=2&&source.length<=100&&target.length>=2&&target.length<=28){
   fs.writeSync(fd,JSON.stringify([id,[...new Set(target)],[...new Set(source)]])+'\n')
   break
  }
 }
}
fs.closeSync(fd)
