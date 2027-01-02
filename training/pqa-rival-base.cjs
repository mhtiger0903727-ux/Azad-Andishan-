// Reconstruct the frozen pre-v140 inference from the checked-in reader while
// keeping the shared v140 features for exact replay. Only writes an isolated directory.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(__dirname,'../ai'),out=process.argv[2]
if(!out||fs.existsSync(out))throw Error('Use a new isolated output directory')
const target=path.resolve(out)
if(target===source||target.startsWith(source+path.sep))throw Error('Do not write a replay inside ai')
let s=fs.readFileSync(path.join(source,'reader.js'),'utf8')
const modelMarker=' const rivalModel140=',passageMarker=' function passage(raw,question,baseline=false,retry=true,variants=true){'
const activeLine='  if(!baseline&&!short&&!result?.answer)result=rivalAnswer(rows,question,result)\n'
if(s.includes(modelMarker)){
 const a=s.indexOf(modelMarker),b=s.indexOf(passageMarker,a)
 if(b<=a||s.split(modelMarker).length!==2||s.split(activeLine).length!==2)throw Error('Unexpected deployed model layout')
 s=s.slice(0,a)+s.slice(b)
 s=s.replace(activeLine,'')
}else if(s.includes(activeLine))throw Error('Unexpected partial deployment')
fs.mkdirSync(target)
for(const name of ['workshop.js','knowledge.js'])fs.copyFileSync(path.join(source,name),path.join(target,name))
fs.writeFileSync(path.join(target,'reader.js'),s)
