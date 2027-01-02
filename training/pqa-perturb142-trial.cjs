// Isolated deployment of development-selected safe gate; source remains untouched.
const fs=require('node:fs'),path=require('node:path')
const [ptr,out,mode]=process.argv.slice(2)
if(mode&&mode!=='dev-diagnostic')throw Error('Unknown trial mode')
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const source=path.resolve(process.env.PQA_CONTRAST_BASE||path.resolve(__dirname,'../ai')),target=path.resolve(out)
if(target===source||target.startsWith(source+path.sep))throw Error('Use isolated output')
const m=JSON.parse(fs.readFileSync(ptr))
if(m.trial.falseDirect!==0||m.heads.length!==2||m.heads.some(h=>h.coef.length!==64||!h.coef.every(Number.isFinite)||!Number.isFinite(h.bias)))throw Error('Unsafe or invalid model')
const model={rank:m.rank,heads:m.heads,...(mode==='dev-diagnostic'?m.diagnostic:m.trial)}
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
if(s.includes(' const contrastModel142='))throw Error('Use frozen base')
const rule=' const contrastModel142='+JSON.stringify(model)+'\n'+` function contrastAnswer(raw,rows,question,result){
  const g=contrastModel142,pool=contrastPool(raw,rows,question,result)
  if(!pool.length)return result
  const p=contrastRank(pool,g.rank),f=contrastConfidence(p)
  const probs=g.heads.map(h=>1/(1+Math.exp(-(h.bias+h.coef.reduce((a,v,i)=>a+v*f[i],0)))))
  if(probs[0]<g.exactThreshold||probs[1]>g.maxRisk||f[1]<g.minRankMargin)return result
  const b=p[0]
  return {answer:b.answer,index:b.index,sentence:b.sentence,score:probs[0]}
 }
`
const entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',marker='  // Revise evidence only.'
if(s.split(entry).length!==2||s.split(marker).length!==2)throw Error('Integration point changed')
s=s.replace(entry,rule+entry).replace(marker,'  if(!baseline&&retry&&variants&&!short&&!result?.answer)result=contrastAnswer(raw,rows,question,result)\n'+marker)
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
fs.writeFileSync(path.join(target,'reader.js'),s)
