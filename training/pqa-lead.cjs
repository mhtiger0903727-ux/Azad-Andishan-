// node training/pqa-lead.cjs pqa_train.json lead.txt
// python training/pqa-phrases.py lead.txt > leadModel.json
const fs=require('node:fs')
const {leadFeatures,passageFeatures}=require('../ai/reader')
const {data}=JSON.parse(fs.readFileSync(process.argv[2]))
if(data.length!==901)throw Error('Use pqa_train.json')
const fd=fs.openSync(process.argv[3],'w')
const texts=data.map(a=>a.paragraphs.map(p=>passageFeatures(p.context,'').map(r=>r.text)))
for(const [id,a] of data.entries()){
 const first=id<780?0:780,size=id<780?780:data.length-780
 let serial=0
 for(const [j,p] of a.paragraphs.entries()){
  const lines=texts[id][j]
  if(lines.length<2)continue
  for(const q of p.qas){
   const donor=texts[first+(id-first+1+serial%(size-1))%size][0]
   const distractor=donor[serial%donor.length]
   if(!distractor)continue
   for(const [label,context] of [[0,lines],[1,[distractor,...lines]]]){
    const f=leadFeatures(context,q.question)
    if(!f.every(Number.isFinite))throw Error('Invalid feature')
    fs.writeSync(fd,[id,++serial,label,1,...f].join(' ')+'\n')
   }
  }
 }
}
fs.closeSync(fd)
