// Monophonic pitch-synchronous overlap-add, fixed 24 kHz mono.
const AzadTune=(()=>{
 const rate=24000,hop=240
 function notes(score){
  if(!score.trim())return []
  const list=score.trim().toUpperCase().split(/[\s,،]+/)
  return list.map((s,i)=>{
   if(s==='-')return 0
   const m=/^([A-G])(#?)([2-5])$/.exec(s)
   if(!m)throw Error('نت شمارهٔ '+(i+1)+' معتبر نیست. مثل A3 یا C#4 بنویس.')
   const midi=(+m[3]+1)*12+'C D EF G A B'.indexOf(m[1])+m[2].length
   return 440*2**((midi-69)/12)
  })
 }
 // Cumulative normalized difference on a decimated frame; reject aperiodic sounds.
 function period(x,center,d){
  const n=Math.floor(center/3)-110
  if(n<0||n+330>=x.length)return 0
  let energy=0,sum=0
  for(let i=n;i<n+220;i++)energy+=x[i]*x[i]
  if(energy<.004)return 0
  for(let k=1;k<=109;k++){
   let err=0
   for(let i=n;i<n+220;i++){const diff=x[i]-x[i+k];err+=diff*diff}
   sum+=err;d[k]=sum?err*k/sum:1
   if(k>=13&&d[k-1]<.18&&d[k]>d[k-1]&&d[k-1]<=d[k-2]){
    return 3*(k-1+.5*(d[k-2]-d[k])/(d[k-2]+d[k]-2*d[k-1]))
   }
  }
  return 0
 }
 async function process(input,{score='',bpm=90,strength=.75,backing=null,gain=.4,progress}={}){
  if(!(bpm>=40&&bpm<=200&&strength>=0&&strength<=1&&gain>=0&&gain<=1))throw Error('تنظیمات صدا را بررسی کن.')
  const grid=notes(score),n=input.length,small=new Float32Array(Math.floor(n/3))
  for(let i=0;i<small.length;i++)small[i]=(input[3*i]+input[3*i+1]+input[3*i+2])/3
  const p=new Float32Array(Math.ceil(n/hop)),diff=new Float64Array(110)
  for(let i=0;i<p.length;i++){
   p[i]=period(small,i*hop,diff)
   if(progress&&i%400===0)await progress(.55*i/p.length)
  }
  const out=input.slice(),weights=new Float32Array(n),sum=new Float32Array(n)
  let voiced=0,limited=0,tuned=0
  for(let i=0;i<p.length;){
   if(!p[i]){i++;continue}
   const start=i
   while(i<p.length&&p[i])i++
   if(i-start<5)continue
   voiced+=i-start
   const left=start*hop,right=i*hop
   let src=left
   for(let dst=left;dst<right;){
    const idx=Math.floor(dst/hop),period=p[idx],hz=rate/period
    const note=grid.length?grid[Math.floor(dst*bpm/(60*rate))%grid.length]:440*2**(Math.round(12*Math.log2(hz/440))/12)
    const ratio=note?note/hz:1
    const step=period/Math.pow(Math.min(1.75,Math.max(.58,ratio)),strength)
    while(src+p[Math.floor(src/hop)]*.5<dst&&src<right-1){
     const next=src+p[Math.floor(src/hop)]
     if(next>=right)break
     src=next
    }
    const a=Math.round(src),b=Math.round(dst)
    for(let j=1-Math.ceil(period);j<period;j++){
     if(b+j<left||b+j>=right||a+j<0||a+j>=n)continue
     const w=.5+.5*Math.cos(Math.PI*j/period)
     weights[b+j]+=w;sum[b+j]+=w*input[a+j]
    }
    dst+=step
   }
   for(let j=left;j<right;j++){
    const slot=j*bpm/(60*rate),beat=Math.floor(slot)
    if(grid.length&&!grid[beat%grid.length])continue
    let mix=Math.min(1,(j-left)/hop,(right-j)/hop)
    if(grid.length){
     if(!grid[(beat+grid.length-1)%grid.length])mix=Math.min(mix,(slot-beat)*6000/bpm)
     if(!grid[(beat+1)%grid.length])mix=Math.min(mix,(beat+1-slot)*6000/bpm)
    }
    if(j%hop===0){
     tuned++
     const r=grid[beat%grid.length]*p[j/hop]/rate
     if(grid.length&&(r>1.75||r<.58))limited++
    }
    if(strength&&weights[j]>.001)out[j]+=mix*(sum[j]/weights[j]-input[j])
   }
   if(progress)await progress(.55+.4*i/p.length)
  }
  if(!voiced)throw Error('صدای پیوسته پیدا نشد. یک خط را نزدیک میکروفون و بدون ساز ضبط کن.')
  let peak=0
  for(let i=0;i<n;i++){
   if(backing&&i<backing.length)out[i]+=gain*backing[i]
   peak=Math.max(peak,Math.abs(out[i]))
  }
  if(peak>.98)for(let i=0;i<n;i++)out[i]*=.98/peak
  return {out,voiced:voiced/100,limited:limited/100,tuned:tuned/100}
 }
 return {process,notes}
})()
if(typeof module!=='undefined')module.exports=AzadTune
