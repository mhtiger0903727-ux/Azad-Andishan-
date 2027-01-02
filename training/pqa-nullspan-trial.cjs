// Create an isolated development inference trial. Never overwrite ai/.
// node training/pqa-nullspan-trial.cjs model.json gate.json new-directory
const fs=require('node:fs'),path=require('node:path')
const [ptr,gate,out]=process.argv.slice(2)
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const pointer=JSON.parse(fs.readFileSync(ptr)),g=JSON.parse(fs.readFileSync(gate)).trial
if(pointer.lengthBias?.length!==20||!pointer.pairStart||!['span','maxNull','answerability','margin'].every(k=>Number.isFinite(g[k])&&g[k]>=0))throw Error('Invalid experiment artifacts')
const source=path.resolve(__dirname,'../ai'),target=path.resolve(out)
if(target.startsWith(source+path.sep)||target===source)throw Error('Do not write a trial inside the deployed reader')
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
const model=' const nullSpanModel138='+JSON.stringify(pointer)+'\n const nullSpanGate138='+JSON.stringify(g)+'\n'
const rule=`
 function nullSpanAnswer(rows,question,result){
  if(result?.answer||result?.unknown||rows.length>60||question.length>180||/نیست|نمی|نبود|نشد|به جز|غیر از/.test(clean(question)))return result
  const p=attentionRead(rows,question,nullSpanModel138),g=nullSpanGate138
  const [best,second]=p.candidates
  if(!best||p.nullProbability>g.maxNull||p.spanProbability<g.span||p.answerability<g.answerability||best.value-(second?.value??-100)<g.margin||result?.sentence&&best.index!==result.index)return result
  return {answer:best.answer,index:best.index,sentence:best.sentence,score:p.spanProbability}
 }
`
const entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',marker='  // Revise evidence only.'
if(s.split(entry).length!==2||s.split(marker).length!==2)throw Error('Trial integration point changed')
s=s.replace(entry,model+rule+entry).replace(marker,'  if(!baseline&&!short&&!result?.answer)result=nullSpanAnswer(rows,question,result)\n'+marker)
fs.writeFileSync(path.join(target,'reader.js'),s)
