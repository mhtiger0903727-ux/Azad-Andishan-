// node training/pqa-evidence.cjs pqa_train.json features.txt [worker] [workers]
// python training/pqa-phrases.py features.txt > evidence.json
// node training/pqa-evidence.cjs pqa_train.json --compare model.json pair.json evidence.json
const fs=require('node:fs')
const {passage,passageFeatures,supportFeatures,coverage,votePool}=require('../ai/reader')
const {choose}=require('./pqa-pairwise.cjs')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
function alignment(words,seq){
 const common=words.filter(w=>seq.includes(w))
 let ordered=0,adjacent=0,previous=-1
 for(const word of common){
  const pos=seq.indexOf(word,previous+1)
  if(pos<0)continue
  if(previous>=0&&pos===previous+1)adjacent++
  previous=pos
  ordered++
 }
 const unseen=words.filter(w=>!seq.includes(w))
 return [common.length,ordered,adjacent,unseen.length,
  unseen.filter(w=>/\d/.test(w)).length,unseen.filter(w=>w.length>=5).length,
  common.length/Math.max(1,words.length)]
}
function features(rows,q,h){
 const terms=norm(q).split(' ').filter(w=>w.length>2&&!/^(است|چه|چند|کدام|چرا|برای|چیست|چیه|دارد|بود|کرد|شد|شده|میشود)$/.test(w))
 const row=rows[h.index-1]
 const local=alignment(terms,row.seq)
 const global=alignment(terms,rows.flatMap(r=>r.seq))
 const strength=rows.map(r=>alignment(terms,r.seq)[1]).sort((a,b)=>b-a)
 return [...local,...global,strength[0],strength[1]||0,local[1]-strength[0],
  ...supportFeatures(rows,q,h),...coverage(rows)]
}
function run(){
 const [file,out,a=0,b=1,c]=process.argv.slice(2)
 const data=JSON.parse(fs.readFileSync(file)).data
 if(data.length!==901)throw Error('Use pqa_train.json')
 const compare=out==='--compare'
 const fd=compare?null:fs.openSync(out,'w')
 const models=compare?[a,b,c].map(path=>JSON.parse(fs.readFileSync(path))):[]
 const arms=[0,.8,.9,.95].map(cut=>({cut,offers:0,correct:0,falseDirect:0}))
 for(const [id,article] of data.entries()){
  if(compare?id<780:id%Number(b)!==Number(a))continue
  let serial=0
  for(const p of article.paragraphs)for(const item of p.qas){
   serial++
   const q=item.question.replace(/[؟? ]+$/,'')+'؟'
   const h=passage(p.context,q)
   if(!h?.sentence||h.answer)continue
   const rows=passageFeatures(p.context,q)
   const f=features(rows,q,h)
   if(!f.every(Number.isFinite))throw Error('Nonfinite feature')
   const refs=item.answers.map(t=>norm(t.text)).filter(Boolean)
   if(!compare){
    const match=refs.some(t=>(' '+norm(h.sentence)+' ').includes(' '+t+' '))
    fs.writeSync(fd,[id,serial,+match,+!!refs.length,...f].join(' ')+'\n')
    continue
   }
   const pool=votePool(rows,q,h,15)
   if(!pool.length)continue
   for(const z of pool)z.value=score(models[0],z.features)
   const top=pool.sort((x,y)=>y.value-x.value).slice(0,5)
   const {winner,confidence}=choose(top,models[1])
   if(confidence<.8||top[winner].value<.2)continue
   const support=score(models[2],f)
   for(const arm of arms)if(support>=arm.cut){
    arm.offers++
    arm.correct+=Number(refs.includes(norm(top[winner].answer)))
    arm.falseDirect+=Number(!refs.length)
   }
  }
 }
 if(compare)console.log(JSON.stringify(arms))
 else fs.closeSync(fd)
}
 const score=(model,x)=>{
  let sum=model[0]
  for(let i=1;i<model.length;i++){
   let t=model[i]
   while(Array.isArray(t))t=t[x[t[0]]<=t[1]?2:3]
   sum+=t
  }
  return 1/(1+Math.exp(-sum))
 }
module.exports={alignment,features}
if(require.main===module)run()
