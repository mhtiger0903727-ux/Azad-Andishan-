const assert=require('node:assert/strict')
const tune=require('../ai/tune.js')
const tone=(f,n=24000)=>Float32Array.from({length:n},(_,i)=>.4*Math.sin(i*Math.PI*f/12000))
function hz(a){
 const c=[]
 for(let i=1;i<a.length;i++)if(a[i-1]<=0&&a[i]>0)c.push(i)
 return (c.length-1)*24000/(c.at(-1)-c[0])
}
;(async()=>{
 const x=tone(220,72000)
 const {out}=await tune.process(x,{score:'C4 - G3',bpm:60,strength:1})
 assert.equal(out.length,x.length)
 assert.deepEqual(out.slice(24000,48000),x.slice(24000,48000))
 for(const [offset,target] of [[0,261.63],[48000,196]]){
  const f=hz(out.slice(offset+3000,offset+21000));console.log('Target / measured',target,f);assert(Math.abs(f-target)<1)
 }
 const fixed=await tune.process(tone(227),{strength:1})
 assert(Math.abs(hz(fixed.out.slice(3000,21000))-233.08)<1)
 const mixed=await tune.process(x,{backing:x,gain:1,strength:0})
 assert(Math.abs(mixed.out[100]-2*x[100])<.00001)
 await assert.rejects(tune.process(new Float32Array(24000)))
 await assert.rejects(tune.process(x,{score:'C9'}))
 let seed=5
 x.set(Float32Array.from({length:24000},()=>((seed=Math.imul(seed,16807)>>>0)/4294967296-.5)*.4),24000)
 const clean=await tune.process(x,{score:'B3',strength:1})
 assert.deepEqual(clean.out.slice(27000,45000),x.slice(27000,45000))
})()
