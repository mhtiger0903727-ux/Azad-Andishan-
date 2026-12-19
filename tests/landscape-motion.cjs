const fs=require('node:fs'),assert=require('node:assert/strict')
const {landscape,landscapeModel}=require('../training/landscape.js')
const movieFrames=require('../training/landscape-motion.js')
const m=landscapeModel(JSON.parse(fs.readFileSync(process.argv[2]+'/weights.json')))
for(const weather of ['dry','rain','snow']){
 const frame=movieFrames(landscape,m,{mode:0,trees:true,forest:true,sun:true,clouds:true,weather},921)
 const a=Buffer.from(frame(0)),b=Buffer.from(frame(1))
 assert(a.equals(Buffer.from(frame(0))))
 assert(!a.subarray(0,600*40*4).equals(b.subarray(0,600*40*4)))
 assert(!a.subarray(600*300*4,600*310*4).equals(b.subarray(600*300*4,600*310*4)))
 assert.equal(a.length,960000)
 assert.throws(()=>frame(-1))
}
// Wrap across x=599 to x=0 must be continuous, including for the sunset demo.
const sky=movieFrames(landscape,m,{mode:0,trees:true,forest:true,sun:true,clouds:true},921)(5)
for(let y=0;y<60;y++){
 const x=600-Math.ceil(35*(1-y/600))
 for(let k=0;k<3;k++){
  const i=4*(y*600+x)+k
  assert(Math.abs(sky[i]-sky[i+4])<25)
 }
}
