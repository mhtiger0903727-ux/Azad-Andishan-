// node training/pqa-adjacent.cjs pqa_train.json spans.txt [worker] [workers]
// python training/pqa-phrases.py spans.txt > model.json
const fs=require('node:fs')
const {passage,passageFeatures,votePool}=require('../ai/reader')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
function adjacent(rows,q,h){
 const index=h.index-1,source=rows[index],next=rows[index+1]
 if(!source||source.text!==h.sentence||!next||!source.seq.length||!next.seq.length)return []
 const words=norm(q).split(' ').filter(t=>t.length>=3)
 const both=words.filter(t=>source.set.has(t)&&next.set.has(t)).length
 const onlyNext=words.filter(t=>!source.set.has(t)&&next.set.has(t)).length
 const onlyHere=words.filter(t=>source.set.has(t)&&!next.set.has(t)).length
 const context=[both,onlyNext,onlyHere,+/^(او|وی|این|آن|همچنین|سپس) /.test(next.text),
  ...[11,13,16,19,20,23,25,27,28,29].map(i=>next.x[i]-source.x[i])]
 return [source,next].flatMap((row,shift)=>{
  const local={index:row.index+1,sentence:row.text,score:h.score}
  return votePool(rows,q,local).map(({answer,features})=>({
   answer,shift,sourceIndex:local.index,features:[shift,...context,...features]
  }))
 })
}
module.exports={adjacent}
function run(){
 const [file,out,worker=0,workers=1]=process.argv.slice(2)
 const input=JSON.parse(fs.readFileSync(file))
 if(input.data.length!==901)throw Error('Use pqa_train.json')
 const fd=fs.openSync(out,'w')
 for(const [id,article] of input.data.entries()){
  if(id%workers!==+worker)continue
  let serial=0
  for(const p of article.paragraphs)for(const item of p.qas){
   serial++
   const q=item.question.replace(/[؟? ]+$/,'')+'؟'
   const h=passage(p.context,q)
   if(!h?.sentence||h.answer)continue
   const rows=passageFeatures(p.context,q)
   const refs=new Set(item.answers.map(a=>norm(a.text)).filter(Boolean))
   for(const z of adjacent(rows,q,h)){
    if(!z.features.every(Number.isFinite))throw Error('Invalid span')
    fs.writeSync(fd,[id,serial,+refs.has(norm(z.answer)),+!!refs.size,...z.features.map(x=>+x.toFixed(6))].join(' ')+'\n')
   }
  }
 }
 fs.closeSync(fd)
}
if(require.main===module){
 if(process.argv[2]==="--compare")compare(process.argv[3],process.argv[4])
 else run()
}

// node training/pqa-adjacent.cjs --compare spans.txt model.json
function compare(file,path){
 const model=JSON.parse(fs.readFileSync(path))
 const groups=new Map()
 for(const line of fs.readFileSync(file,'utf8').trim().split('\n')){
  const [id,serial,exact,positive,...x]=line.split(' ').map(Number)
  if(id<780)continue
  let sum=model[0]
  for(const tree of model.slice(1)){
   let t=tree
   while(Array.isArray(t))t=t[x[t[0]]<=t[1]?2:3]
   sum+=t
  }
  const key=id+'-'+serial
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push({exact,positive,shift:x[0],value:1/(1+Math.exp(-sum))})
 }
 const stats={questions:0,currentAvailable:0,bothAvailable:0,currentTop:0,bothTop:0,changed:0,correctChanges:0,lost:0,offers:0,correct:0,falseDirect:0}
 for(const group of groups.values()){
  group.sort((a,b)=>b.value-a.value)
  const best=group[0],old=group.find(z=>!z.shift)
  if(!old||!group.some(z=>z.shift))continue
  stats.questions++
  stats.currentAvailable+=Number(group.some(z=>!z.shift&&z.exact))
  stats.bothAvailable+=Number(group.some(z=>z.exact))
  stats.currentTop+=old.exact
  stats.bothTop+=best.exact
  if(!best.shift)continue
  stats.changed++
  stats.correctChanges+=best.exact
  stats.lost+=Number(old.exact&&!best.exact)
  if(best.value>=.2&&best.value-group[1].value>=.1){
   stats.offers++
   stats.correct+=best.exact
   stats.falseDirect+=1-best.positive
  }
 }
 console.log(JSON.stringify(stats))
}
