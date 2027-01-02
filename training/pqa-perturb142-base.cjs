// Restore v141 inference for exact replay of v142 features.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(__dirname,'../ai'),out=process.argv[2]
if(!out||fs.existsSync(out))throw Error('Use new isolated directory')
const target=path.resolve(out)
if(target===source||target.startsWith(source+path.sep))throw Error('Outside ai only')
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
const model=' const contrastModel142=',entry=' function passage(raw,question,baseline=false,retry=true,variants=true){',hook='  if(!baseline&&retry&&variants&&!short&&!result?.answer)result=contrastAnswer(raw,rows,question,result)\n'
if(s.includes(model)){
 const a=s.indexOf(model),b=s.indexOf(entry,a)
 if(b<=a||s.split(model).length!==2||s.split(hook).length!==2)throw Error('Unexpected perturbation layout')
 s=s.slice(0,a)+s.slice(b);s=s.replace(hook,'')
}else if(s.includes(hook))throw Error('Partial deployment')
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
fs.writeFileSync(path.join(target,'reader.js'),s)
