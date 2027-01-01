// node training/pqa-form-check.cjs pqa_dev.json prior.json model.json
const fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../ai/reader.js'),'utf8')
const r=new Function(source.replace('return {answerForm,','return {inferScore,answerForm,')+';return AzadReader')()
const prior=JSON.parse(fs.readFileSync(process.argv[3])),model=JSON.parse(fs.readFileSync(process.argv[4]))
const input=JSON.parse(fs.readFileSync(process.argv[2]))
if(input.data.length!==121)throw Error('Use only articles 780..900')
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const records=[]
let n=0,lc=0,sc=0
for(const a of input.data)for(const p of a.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 if(q.answers.length){
  const [l,s]=r.formPrior(question,prior),f=q.answers.map(a=>r.answerForm(a.text))
  lc+=+f.some(x=>x.length===l.indexOf(Math.max(...l)))
  sc+=+f.some(x=>x.shape===s.indexOf(Math.max(...s)))
  n++
 }
 if(/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown||p.context.length<300)continue
 const rows=r.passageFeatures(p.context,question)
 if(rows.length<2)continue
 const pool=r.formPool(rows,question,prior)
 for(const z of pool)z.value=r.inferScore(model,z.features)
 pool.sort((a,b)=>b.value-a.value)
 const z=pool[0]
 if(!z||z.value<.1||h?.sentence&&h.index!==z.index)continue
 records.push({value:z.value,margin:z.value-(pool[1]?.value||0),prior:z.features[18],form:z.features[19],correct:q.answers.some(a=>norm(a.text)===norm(z.answer)),missing:!q.answers.length})
}
console.log('prior dev',n,lc,sc)
for(const t of [.2,.25,.3,.35,.4])for(const m of [.05,.1,.15])for(const minP of [0,.35,.55]){
 const selected=records.filter(a=>a.value>=t&&a.margin>=m&&a.prior>=minP)
 console.log(t,m,minP,selected.length,selected.filter(a=>a.correct).length,selected.filter(a=>a.missing).length)
}
