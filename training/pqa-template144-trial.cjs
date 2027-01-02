// Isolated development trial; never deploy a falseDirect gate.
const fs=require('node:fs'),path=require('node:path')
const [ptr,out,mode]=process.argv.slice(2)
if(mode&&mode!=='dev-diagnostic')throw Error('Unknown trial mode')
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const source=path.resolve(process.env.PQA_TEMPLATE_BASE||path.resolve(__dirname,'../ai')),target=path.resolve(out)
if(target===source||target.startsWith(source+path.sep))throw Error('Use isolated output')
const m=JSON.parse(fs.readFileSync(ptr))
const finite=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite)
if(m.trial.falseDirect!==0||!finite(m.rank.coef,82)||!finite(m.rank.sparse,8192)||!finite(m.rank.nullCoef,19)||!Number.isFinite(m.rank.nullBias)||!Number.isFinite(m.rank.bias)||m.heads.length!==2||m.heads.some(h=>!finite(h.coef,46)||!Number.isFinite(h.bias)))throw Error('Unsafe or invalid model')
const model={rank:m.rank,heads:m.heads,...(mode==='dev-diagnostic'?m.diagnostic:m.trial)}
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
if(s.includes(' const templateModel144='))throw Error('Use frozen base')
const rule=' const templateModel144='+JSON.stringify(model)+'\n'+` function templateAnswer144(rows,question,result){
  const g=templateModel144,p=templateRank144(templatePool144(rows,question,result),g.rank)
  if(!p)return result
  const f=p.features
  const probs=g.heads.map(h=>1/(1+Math.exp(-(h.bias+h.coef.reduce((a,v,i)=>a+v*f[i],0)))))
  if(probs[0]<g.exactThreshold||probs[1]>g.maxRisk||f[3]<g.minRankMargin||f[4]<0)return result
  const b=p.candidates[0]
  return {answer:b.answer,index:b.index,sentence:b.sentence,score:probs[0]}
 }
`
const entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',marker='  // Revise evidence only.'
if(s.split(entry).length!==2||s.split(marker).length!==2)throw Error('Integration point changed')
s=s.replace(entry,rule+entry).replace(marker,'  if(!baseline&&retry&&variants&&!short&&!result?.answer)result=templateAnswer144(rows,question,result)\n'+marker)
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
fs.writeFileSync(path.join(target,'reader.js'),s)
