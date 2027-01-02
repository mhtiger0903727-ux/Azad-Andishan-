// Isolated development trial only; never modify ai/ directly.
// node training/pqa-rival-trial.cjs model.json gate.json new-directory
const fs=require('node:fs'),path=require('node:path')
const [ptr,gate,out]=process.argv.slice(2)
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const model=JSON.parse(fs.readFileSync(ptr)),g=JSON.parse(fs.readFileSync(gate))
if(Buffer.from(model.weights,'base64').length!==131072||!Number.isFinite(model.scale)||g.heads.length!==2||
 g.heads.some(h=>h.coef.length!==20||!h.coef.every(Number.isFinite)||!Number.isFinite(h.bias))||
 !['exactThreshold','maxRisk','minNullMargin'].every(k=>Number.isFinite(g.trial[k])))throw Error('Invalid experiment artifacts')
const deployed=path.resolve(__dirname,'../ai'),source=path.resolve(process.env.PQA_RIVAL_BASE||deployed),target=path.resolve(out)
if(target.startsWith(deployed+path.sep)||target===deployed||target.startsWith(source+path.sep)||target===source)throw Error('Do not write a trial inside the deployed reader')
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
if(s.includes(' const rivalModel140='))throw Error('Use training/pqa-rival-base.cjs for frozen replay and set PQA_RIVAL_BASE')
const modelText=' const rivalModel140='+JSON.stringify(model)+'\n const rivalGate140='+JSON.stringify({heads:g.heads,...g.trial})+'\n'
const rule=`
 function rivalAnswer(rows,question,result){
  if(result?.answer||result?.unknown||rows.length>100||question.length>180||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(clean(question)))return result
  const p=rivalRead(rows,question,rivalModel140),f=rivalConfidence(p,rows,question,result)
  if(!f)return result
  const g=rivalGate140,prob=g.heads.map(h=>1/(1+Math.exp(-(h.bias+h.coef.reduce((a,v,i)=>a+v*f[i],0)))))
  if(prob[0]<g.exactThreshold||prob[1]>g.maxRisk||f[2]<g.minNullMargin)return result
  const b=p.candidates[0]
  return {answer:b.answer,index:b.index,sentence:b.sentence,score:prob[0]}
 }
`
const entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',marker='  // Revise evidence only.'
if(s.split(entry).length!==2||s.split(marker).length!==2)throw Error('Trial integration point changed')
s=s.replace(entry,modelText+rule+entry).replace(marker,'  if(!baseline&&!short&&!result?.answer)result=rivalAnswer(rows,question,result)\n'+marker)
fs.writeFileSync(path.join(target,'reader.js'),s)
