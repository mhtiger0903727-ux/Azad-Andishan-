// node training/pqa-listwise-check.cjs pqa_dev.json model.json
const r=require('../ai/reader'),model=JSON.parse(require('fs').readFileSync(process.argv[3]))
const norm=s=>s.normalize('NFKC').replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/[‌ـ\u064b-\u065f]/g,'').replace(/[\p{P}\s]+/gu,' ').trim()
const records=[]
const input=JSON.parse(require('fs').readFileSync(process.argv[2]))
if(input.data.length!==121)throw Error('Use only articles 780..900 from the pinned training dataset')
for(const a of input.data)for(const p of a.paragraphs)for(const q of p.qas){
 const question=q.question.replace(/[؟? ]+$/,'')+'؟'
 if(/نیست|نمی|نبود|نشد|به جز|غیر از/.test(question))continue
 const h=r.passage(p.context,question)
 if(h?.answer||h?.suggestion||h?.unknown)continue
 const pool=r.listwisePool(r.passageFeatures(p.context,question),question)
 if(!pool.length)continue
 const prob=r.listwiseProb(pool,model),rank=prob.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0])
 const [value,i]=rank[0],margin=value-rank[1][0],z=pool[i]
 if(!i||value<.15||h?.sentence&&h.index!==z.index)continue
 records.push({value,margin,correct:q.answers.some(a=>norm(a.text)===norm(z.answer)),missing:!q.answers.length})
}
for(const t of [.2,.3,.4,.5,.6,.7])for(const m of [.08,.15,.25,.35]){
 const selected=records.filter(a=>a.value>=t&&a.margin>=m)
 console.log(t,m,selected.length,selected.filter(a=>a.correct).length,selected.filter(a=>a.missing).length)
}
