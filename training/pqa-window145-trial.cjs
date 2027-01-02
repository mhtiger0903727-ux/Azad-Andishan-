// Isolated development trial; a diagnostic gate is never deployed.
const fs=require('node:fs'),path=require('node:path')
const [ptr,retrieval,out,mode]=process.argv.slice(2)
if(mode&&mode!=='dev-diagnostic')throw Error('Unknown trial mode')
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const source=path.resolve(process.env.PQA_WINDOW_BASE||path.resolve(__dirname,'../ai')),target=path.resolve(out)
if(target===source||target.startsWith(source+path.sep))throw Error('Use isolated output')
const m=JSON.parse(fs.readFileSync(ptr)),r=JSON.parse(fs.readFileSync(retrieval))
const finite=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite)
const tree=(t,n)=>Number.isFinite(t)||Array.isArray(t)&&t.length===4&&Number.isInteger(t[0])&&t[0]>=0&&t[0]<n&&Number.isFinite(t[1])&&tree(t[2],n)&&tree(t[3],n)
const rank=(x,n)=>Array.isArray(x)&&Number.isFinite(x[0])&&x.slice(1).every(t=>tree(t,n))
if(m.trial.falseDirect!==0||!rank(m.rank,113)||!rank(r.rank,101)||m.heads.length!==2||m.heads.some(h=>!finite(h.coef,50)||!Number.isFinite(h.bias)))throw Error('Unsafe or invalid model')
const model={rank:m.rank,retrieval:r.rank,heads:m.heads,...(mode==='dev-diagnostic'?m.diagnostic:m.trial)}
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
if(s.includes(' const windowModel145='))throw Error('Use frozen base')
const rule=' const windowModel145='+JSON.stringify(model)+'\n'+` function windowAnswer145(rows,question,result){
  const g=windowModel145,p=windowRank145(windowPool145(rows,question,result,g.retrieval),g.rank),f=windowConfidence145(p)
  if(!f)return result
  const probs=g.heads.map(h=>1/(1+Math.exp(-(h.bias+h.coef.reduce((a,v,i)=>a+v*f[i],0)))))
  if(probs[0]<g.exactThreshold||probs[1]>g.maxRisk||f[1]<g.minRankMargin)return result
  const b=p[0]
  return {answer:b.answer,index:b.index,sentence:b.sentence,score:probs[0]}
 }
`
const entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',marker='  // Revise evidence only.'
if(s.split(entry).length!==2||s.split(marker).length!==2)throw Error('Integration point changed')
s=s.replace(entry,rule+entry).replace(marker,'  if(!baseline&&retry&&variants&&!short&&!result?.answer)result=windowAnswer145(rows,question,result)\n'+marker)
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
fs.writeFileSync(path.join(target,'reader.js'),s)
