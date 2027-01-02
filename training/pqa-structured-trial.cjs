// Create an isolated development-only inference trial; never overwrite ai/.
// node training/pqa-structured-trial.cjs pointer.json verifier.json gate.json new-directory
const fs=require('node:fs'),path=require('node:path')
const [ptr,ver,gate,out]=process.argv.slice(2)
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const pointer=JSON.parse(fs.readFileSync(ptr)),calibration=JSON.parse(fs.readFileSync(ver)),g=JSON.parse(fs.readFileSync(gate)).trial
if(pointer.lengthBias?.length!==20||calibration.length!==4||!['exactCert','maxMissingRisk','margin'].every(k=>Number.isFinite(g[k])&&g[k]>=0&&g[k]<=1))throw Error('Invalid experiment artifacts')
const source=path.resolve(__dirname,'../ai'),target=path.resolve(out)
if(target.startsWith(source+path.sep)||target===source)throw Error('Do not write a trial inside the deployed reader')
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
const model=' const structuredPointer137='+JSON.stringify(pointer)+'\n const structuredCalibration137='+JSON.stringify(calibration)+'\n const structuredGate137='+JSON.stringify(g)+'\n'
const rule=`
 function structuredVerifiedAnswer(rows,question,result){
  const pool=structuredVerifierPool(rows,question,result,structuredPointer137)
  const ranked=structuredVerifierRank(pool,structuredCalibration137)
  const best=ranked.candidates[0],g=structuredGate137
  if(!best||ranked.exactCert<g.exactCert||ranked.missingRisk>g.maxMissingRisk||ranked.margin<g.margin)return result
  return {answer:best.answer,index:best.index,sentence:best.sentence,score:best.probability}
 }
`
const entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',marker='  // Revise evidence only.'
if(s.split(entry).length!==2||s.split(marker).length!==2)throw Error('Trial integration point changed')
s=s.replace(entry,model+rule+entry).replace(marker,'  if(!baseline&&!short&&!result?.answer)result=structuredVerifiedAnswer(rows,question,result)\n'+marker)
fs.writeFileSync(path.join(target,'reader.js'),s)
