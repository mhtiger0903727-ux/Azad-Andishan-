const fs=require('node:fs'),{once}=require('node:events')
const {landscape,landscapeModel}=require('./landscape.js')
const {readLandscape}=require('./landscape-fa.js')
const movieFrames=require('./landscape-motion.js')
async function main(){
 const [dir,seconds,...prompts]=process.argv.slice(2)
 if(!Number.isSafeInteger(+seconds)||seconds<1||!prompts.length)throw Error('Supply model directory, whole seconds per clip and Persian prompts')
 const load=f=>JSON.parse(fs.readFileSync(dir+'/'+f+'.json'))
 const m=landscapeModel(load('weights')),net=load('persian')
 for(const [i,prompt] of prompts.entries()){
  const frame=movieFrames(landscape,m,readLandscape(net,prompt),921+i)
  for(let f=0;f<seconds*24;f++){
   if(!process.stdout.write(Buffer.from(frame(f/24).buffer)))await once(process.stdout,'drain')
  }
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
