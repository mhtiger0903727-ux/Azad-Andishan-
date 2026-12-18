const fs=require('node:fs'),assert=require('node:assert/strict')
const d=process.argv[2],{landscapeModel,landscape}=require('../training/landscape.js')
const {readLandscape}=require('../training/landscape-fa.js')
const model=landscapeModel(JSON.parse(fs.readFileSync(d+'/weights.json')))
const parse=t=>readLandscape(JSON.parse(fs.readFileSync(d+'/persian.json')),t)
const render=(c,seed)=>Buffer.from(landscape(model,c.mode,c.trees,seed,c.sun,c))
const prompts=['غروب ابری با جنگل','روز بارانی با جنگل','شب برفی با ماه','شب بارونی کنار دریاچه','روز برفی با جنگل کاج','غروب ابری بدون درخت']
for(const [i,t] of prompts.entries()){
 const c=parse(t),p=render(c,921+i)
 console.log(t,c)
 assert(p.equals(render(c,921+i)))
 fs.writeFileSync(d+'/'+i+'.rgba',p)
}
for(const t of ['باران و برف','بدون درخت با جنگل','برف بدون ابر','ابری بدون ابر','باران بدون باران'])assert.throws(()=>parse(t))
for(const [mode,sky] of ['غروب','روز','شب'].entries())for(const [w,name] of [['rain','باران'],['snow','برف'],['dry','ابر']])for(const forest of [true,false]){
 const c=parse(sky+' با '+name+(forest?' و جنگل':' بدون درخت'))
 assert.equal(c.mode,mode);assert.equal(c.weather??'dry',w);assert.equal(!!c.forest,forest);assert.equal(c.trees,forest);assert.equal(c.clouds,true)
}
for(const key of ['clouds','forest','rain','snow']){
 const c={mode:1,trees:true,sun:false}
 const effect=key==='rain'||key==='snow'?{weather:key}:{[key]:true}
 assert(!render(c,915).equals(render({...c,...effect},915)))
}
