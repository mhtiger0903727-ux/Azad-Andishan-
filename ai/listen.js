// User-taught short utterances, log filterbank features + dynamic time warping.
// All inputs are mono 16 kHz. No speech APIs, account, network or persistence.
const AzadEar=(()=>{
 const N=400,step=240,bands=26
 const window=Float64Array.from({length:N},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(N-1)))
 const coeff=Float64Array.from({length:bands*2},(_,i)=>2*Math.cos(2*Math.PI*(100*58**(i/(bands*2-1)))/16000))
 function extract(x){
  if(x.length>80000||x.length<N)throw Error('یه عبارت کوتاه‌تر از پنج ثانیه بگو.')
  const energies=[]
  for(let i=0;i+N<=x.length;i+=step){
   let v=0
   for(let j=i;j<i+N;j++)v+=x[j]*x[j]
   energies.push(v/N)
  }
  const peak=Math.max(...energies),floor=Math.max(.000003,peak*.012)
  const start=energies.findIndex(e=>e>floor),end=energies.findLastIndex(e=>e>floor)
  if(peak<.000025||end-start<9)throw Error('صدای کافی نشنیدم. نزدیک‌تر به میکروفون بگو.')
  const frames=[],buf=new Float64Array(N)
  for(let t=start;t<=end;t++){
   const off=t*step
   for(let i=0;i<N;i++)buf[i]=window[i]*(x[off+i]-.95*(x[off+i-1]||0))
   const f=new Float32Array(bands)
   let mean=0
   for(let k=0;k<coeff.length;k++){
    const c=coeff[k]
    let a=0,b=0
    for(let i=0;i<N;i++){const y=buf[i]+c*a-b;b=a;a=y}
    f[k>>1]+=Math.max(0,a*a+b*b-c*a*b)
   }
   for(let k=0;k<bands;k++){f[k]=Math.log(.000001+f[k]);mean+=f[k]/bands}
   for(let k=0;k<bands;k++)f[k]-=mean
   const norm=Math.hypot(...f)||1
   for(let k=0;k<bands;k++)f[k]/=norm
   frames.push(f)
  }
  return frames
 }
 function distance(a,b){
  const n=a.length,m=b.length
  if(n>m*2||m>n*2)return Infinity
  let prev=new Float64Array(m+1).fill(Infinity),row=prev.slice()
  prev[0]=0
  for(let i=1;i<=n;i++){
   row.fill(Infinity)
   for(let j=Math.max(1,Math.floor(m*(i/n-.28)));j<=Math.min(m,Math.ceil(m*(i/n+.28)));j++){
    let cost=0
    for(let k=0;k<bands;k++)cost+=(a[i-1][k]-b[j-1][k])**2
    row[j]=cost/2+Math.min(prev[j-1],prev[j]+.025,row[j-1]+.025)
   }
   ;[prev,row]=[row,prev]
  }
  return row[m]/Math.max(n,m)
 }
 function create(){
  const bank=new Map()
  function teach(label,x){
   label=label.trim()
   if(!label||label.length>60)throw Error('یه عبارت کوتاه بنویس.')
   if(!bank.has(label)&&bank.size>=12)throw Error('برای عبارت تازه اول یکی رو پاک کن.')
   const v=extract(x),prev=bank.get(label)||[]
   if(prev.length&&Math.min(...prev.map(u=>distance(u,v)))>.52)throw Error('نمونه‌ها خیلی فرق دارن. همون عبارت رو دوباره بگو.')
   bank.set(label,[...prev.slice(-2),v])
  }
  const entries=()=>Array.from(bank,([text,samples])=>({text,count:samples.length}))
  function hear(x){
   const v=extract(x),rank=[]
   for(const [text,samples] of bank)if(samples.length>=2){
    const costs=samples.map(u=>distance(v,u)).sort((a,b)=>a-b)
    rank.push({text,cost:.7*costs[0]+.3*costs[1]})
   }
   if(rank.length<2)throw Error('برای تشخیص، دو عبارت متفاوت رو هر کدوم دو بار یادم بده.')
   rank.sort((a,b)=>a.cost-b.cost)
   if(rank[0].cost>.43||rank[1].cost-rank[0].cost<.045)return null
   return rank[0].text
  }
  return {teach,hear,entries,remove:text=>bank.delete(text),reset:()=>bank.clear()}
 }
 return {create}
})()
if(typeof module!=='undefined')module.exports=AzadEar
