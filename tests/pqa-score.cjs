// Pass the official PersianQA JSON path. First citation and normalized answer are measured separately.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(process.argv[3]||'ai')
const W=require(path.join(root,'workshop.js'))
if(!process.argv[2]){console.log('Pass a PersianQA JSON file to run external evaluation.');process.exit(0)}
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
// Multiset overlap. Uncertain suggestions never contribute to direct scores.
function overlap(a,b){
 const left=a.split(' '),right=b.split(' '),counts=new Map()
 for(const w of left)counts.set(w,(counts.get(w)||0)+1)
 let shared=0
 for(const w of right)if(counts.get(w)){shared++;counts.set(w,counts.get(w)-1)}
 return 2*shared/(left.length+right.length)
}
let sum=0,suggestions=0,suggestedExact=0,suggestedOnMissing=0,proposedSum=0,falseDirect=0
let n=0,positive=0,cited=0,exact=0,abstain=0,attempt=0,uncertain=0,unanswerableClues=0,direct=0
for(const x of JSON.parse(fs.readFileSync(process.argv[2])).data)for(const p of x.paragraphs)for(const q of p.qas){
 const s=W.session()
 s.answer('متن: '+p.context)
 const out=s.answer(q.question.replace(/[؟? ]+$/,'')+'؟')?.text||''
 const evidence=out.match(/\[جملهٔ [۰-۹]+\] ([^\n]+)/)?.[1]||''
 const short=norm(out.split('\n')[0])
 const refuse=out.includes('مدرک کافی')
 const proposed=norm(out.match(/عبارت پیشنهادی برای بررسی «(.+)»\n/)?.[1]||'')
 const answered=evidence&&!refuse&&!out.startsWith('[')
 if(proposed)suggestions++
 if(!q.answers.length&&proposed)suggestedOnMissing++
 if(!q.answers.length&&answered)falseDirect++
 n++
 if(evidence){
  attempt++
  if(refuse)uncertain++
  else if(!out.startsWith('['))direct++
  if(!q.answers.length)unanswerableClues++
 }
 if(!q.answers.length){if(refuse)abstain++;continue}
 positive++
 const refs=q.answers.map(a=>norm(a.text)).filter(Boolean)
 const bestF1=v=>Math.max(0,...refs.map(r=>overlap(v,r)))
 if(answered)sum+=bestF1(short)
 if(proposed){
  proposedSum+=bestF1(proposed)
  if(refs.includes(proposed))suggestedExact++
 }
 if(evidence&&q.answers.some(a=>norm(a.text)&&norm(evidence).includes(norm(a.text)))){cited++}
 if(answered&&refs.includes(short))exact++
}
console.log({n,positive,cited,exact,abstain,attempt,uncertain,unanswerableClues,direct,falseDirect,
 directF1:sum/positive,suggestions,suggestedExact,suggestedOnMissing,suggestionF1:proposedSum/positive})
