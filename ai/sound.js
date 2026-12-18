// Original scale-degree phrases. Fit a first-order transition table locally.
const AzadSound=(()=>{
 const rate=24000, tau=2*Math.PI
 const phrases=['02454210','42012420','05421020','24575420','01245210','45754212','21024520','02475742','54212010','24542012','42102450','05754210']
 const counts=Array.from({length:8},()=>Array(8).fill(0))
 for(const s of phrases)for(let i=1;i<s.length;i++)counts[+s[i-1]][+s[i]]++
 function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 function render({seconds=16,seed=921,weather='dry',nature=.65,music=.75,style='dusk',vocal='off'}={}){
  if(!Number.isInteger(seconds)||seconds<1||seconds>300||![nature,music].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('مقادیر صدا یا زمان معتبر نیست.')
  const a=new Float32Array(seconds*rate),rng=random(seed),noise=random(seed^7919)
  const bright=style==='day',scale=bright?[0,2,4,7,9,12,14,16]:[0,3,5,7,10,12,15,17]
  const beat=bright?.4:.5
  function tone(at,midi,len,vol,soft){
   const start=Math.floor(at*rate),w=tau*440*2**((midi-69)/12)/rate
   for(let j=0;j<len*rate&&j+start<a.length;j++){
    const t=j/rate,phase=j*w
    const env=Math.min(1,t/(soft?.32:.009),(len-t)/.18)*Math.exp(-t*(soft?.35:2.05))
    a[start+j]+=vol*env*(Math.sin(phase)+.23*Math.sin(phase*2.002)+.085*Math.sin(phase*3.003))
   }
  }
  // Voiced vowels via additive harmonics and resonant bands, no voice samples.
  function vowel(at,midi,len,index){
   const f=440*2**((midi-69)/12)*(vocal==='low'?.5:1)
   const [f1,f2]=[[740,1210],[430,910],[310,2150],[600,1450]][index%4]
   const harmonics=[]
   for(let h=1;h<=18&&h*f<4500;h++){
    const weight=.43/h+Math.exp(-(((h*f-f1)/175)**2))+.4*Math.exp(-(((h*f-f2)/230)**2))
    if(weight>.05)harmonics.push([h,weight])
   }
   const start=Math.floor(at*rate)
   let phase=0
   for(let j=0;j<len*rate&&start+j<a.length;j++){
    const t=j/rate
    phase+=tau*f*(1+.004*Math.sin(32*t)-.035*Math.exp(-38*t))/rate
    let val=0
    for(const [h,w] of harmonics)val+=w*Math.sin(h*phase)
    a[start+j]+=.085*music*val*Math.min(1,t/.09,(len-t)/.17)
   }
  }
  let degree=0
  if(music)for(let i=0;i*beat<seconds;i++){
   const at=i*beat
   if(i%8===0){
    const chord=(bright?[[48,55,64],[43,50,59],[45,52,60],[41,48,57]]:[[45,52,60],[41,48,57],[48,55,64],[43,50,59]])[(i/8)%4]
    chord.forEach((m,k)=>tone(at+.075*k,m,beat*9,.088*music,true))
   }
   const row=counts[degree];let pick=rng()*row.reduce((x,y)=>x+y)
   degree=row.findIndex(n=>(pick-=n)<0)
   if(i%8===0)degree=0
   if(vocal!=='off'&&i%2===0)vowel(at,(bright?60:57)+scale[degree],beat*1.95,i/2)
   if(i%8!==7&&i%8!==3)tone(at,(bright?60:57)+scale[degree],1.9,music*(i%2?.135:.19),false)
  }
  let wind=0,water=0,previous=0
  const rain=weather==='rain',snow=weather==='snow'
  for(let i=0;i<a.length;i++){
   const t=i/rate,n=noise()*2-1
   wind+=.019*(n-wind);water+=.16*(n-water)
   const ambience=wind*(.42+.23*Math.sin(t*1.6))+(water-wind)*(.052+.04*Math.sin(t*2.3))+(rain?.095*(n-.38*previous):0)
   previous=n
   const echo=i>7800?.21*a[i-7800]:0
   a[i]=Math.tanh(a[i]+echo+nature*ambience*(snow?.55:1))*Math.min(1,t*6,(seconds-t)*3)
  }
  return a
 }
 function wav(a){
  const u=new Uint8Array(44+a.length*2),v=new DataView(u.buffer)
  for(const [i,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let j=0;j<s.length;j++)u[i+j]=s.charCodeAt(j)
  for(const [i,n] of [[4,u.length-8],[16,16],[24,rate],[28,rate*2],[40,u.length-44]])v.setUint32(i,n,true)
  for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true)
  for(let i=0;i<a.length;i++)v.setInt16(44+2*i,Math.round(a[i]*32767),true)
  return u
 }
 // Overlapping Hann-windowed grains retain the input buffer duration.
 function pitch(input,semitones){
  if(!semitones)return input.slice()
  const ratio=2**(semitones/12),out=new Float32Array(input.length),N=2048
  for(let center=-N/4;center<input.length+N/2;center+=N/4){
   for(let j=-N/2;j<N/2;j++){
    const i=center+j,x=center+j*ratio,k=Math.floor(x)
    if(i<0||i>=out.length||k<0||k+1>=input.length)continue
    out[i]+=(input[k]*(1-x+k)+input[k+1]*(x-k))*(.25+.25*Math.cos(tau*j/N))
   }
  }
  return out
 }
 return {rate,counts,render,wav,pitch}
})()
if(typeof module!=='undefined')module.exports=AzadSound
