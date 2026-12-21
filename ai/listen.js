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
 function lessons(dispose=()=>{}){
  const bank=new Map()
  const key=q=>q.normalize('NFC').replace(/[يك]/g,c=>c==='ي'?'ی':'ک')
   .replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16))
   .replace(/[\u0640\u064b-\u0652]/g,'').replace(/[\s\u200c]+/g,' ').trim().replace(/[؟?!،.]+$/,'').trim()
  const core=q=>q.replace(/^(?:لطفا|داداش|میشه|می شه)[ ،]+/,'').replace(/[ ،]+(?:لطفا|داداش)$/,'')
  function validate(q,text){
   const k=key(q)
   if(!k||!text.trim())throw Error('هم عبارت بالا رو بنویس، هم جوابش رو.')
   if(/^(گفتگوی تازه|گفتگوی جدید|همه چی رو فراموش کن|اسممو یادت بره)$/.test(k.replace(/گفت ?و ?گو/,'گفتگو')))throw Error('این عبارت برای پاک کردن گفت‌وگوئه.')
   if(q.length>60||text.length>600)throw Error('عبارت تا ۶۰ حرف و جواب تا ۶۰۰ حرف جا داره.')
   if(!bank.has(k)&&bank.size>=30)throw Error('برای جواب جدید یکی از ۳۰ جواب رو پاک کن.')
   return k
  }
  // The caller supplies storage only after account verification. Never serialize audio.
  let storage=null,slot='',snapshot=null
  function persist(items){
   if(!storage)throw Error('حافظهٔ ماندگار آماده نیست. بعد از ورود، صفحه رو تازه کن.')
   const next=items.length?JSON.stringify(items.map(({question,text})=>({question,text}))):null
   try{
    if(storage.getItem(slot)!==snapshot)throw Error()
    if(next===null)storage.removeItem(slot)
    else storage.setItem(slot,next)
    snapshot=next
   }catch{throw Error('ذخیره انجام نشد. حافظهٔ مرورگر رو بررسی کن و صفحه رو تازه کن.')}
  }
  function restore(store,id){
   storage=null;slot='';snapshot=null
   if(!id)return
   const name='azad.studio.lessons.v1.'+id
   const raw=store.getItem(name),items=raw===null?[]:JSON.parse(raw)
   if(!Array.isArray(items)||items.length>30)throw Error()
   const merged=new Map(bank)
   for(const {question,text} of items){
    if(typeof question!=='string'||typeof text!=='string')throw Error()
    const k=validate(question,text)
    if(merged.has(k)||merged.size>=30)throw Error()
    merged.set(k,{question,text,url:'',pinned:true})
   }
   if(items.length)interrupt()
   for(const [k,item] of merged)bank.set(k,item)
   storage=store;slot=name;snapshot=raw
  }
  const pinned=()=>[...bank.values()].filter(item=>item.pinned)
  function pin(q){
   const item=bank.get(key(q))
   if(!item)return
   persist(item.pinned?pinned().filter(x=>x!==item):[...pinned(),item])
   item.pinned=!item.pinned
  }
  function forgetPins(){
   if(pinned().length)persist([])
   for(const item of bank.values())item.pinned=false
  }
  function remove(q,replacing=false){
   const k=key(q),item=bank.get(k)
   if(item?.pinned&&!replacing)persist(pinned().filter(x=>x!==item))
   if(item){if(item===last||draft?.prior===item)interrupt();bank.delete(k);dispose(item)}
  }
  function save(q,text,url=''){
   const k=validate(q,text)
   const old=bank.get(k),item={question:q.trim(),text:text.trim(),url,pinned:!!old?.pinned}
   if(item.pinned)persist(pinned().map(x=>x===old?item:x))
   remove(q,true);bank.set(k,item)
  }
  function suggest(q){
   const target=core(key(q))
   return target?[...bank].filter(([k])=>core(k)===target).slice(0,3).map(([,v])=>v.question):[]
  }
  let last=null,draft=null
  function interrupt(){last=null;draft=null}
  function turn(input){
   const q=input.trim(),k=key(q),previous=last,pending=draft
   interrupt()
   const reply=(text,choices=[])=>({text,choices,options:[],practice:true})
   function repeat(item){
    last=item
    return {...reply(item.text),lesson:item}
   }
   function preview(question,text){
    try{validate(question,text)}catch(e){return reply(e.message)}
    const prior=bank.get(key(question))
    draft={question,text,prior}
    const note=prior?.url?' با تأییدت، ضبط قبلی هم پاک می‌شه.':''
    return reply('وقتی گفتی «'+question+'»، بگم «'+text+'»؟'+note,['آره ذخیره کن','بی‌خیال'])
   }
   if(pending&&/^(?:بی ?خیال|نه|لغو|ولش کن|ذخیره نکن)$/.test(k)){
    last=pending.prior
    return reply('باشه، چیزی رو تغییر ندادم.')
   }
   if(pending?.text&&/^(?:آره|اره|بله|ذخیره کن|آره ذخیره کن|تایید|تأیید)$/.test(k)){
    try{save(pending.question,pending.text)}catch(e){return reply(e.message)}
    last=bank.get(key(pending.question))
    return {...reply(last.pinned?'متن ذخیره‌شده رو عوض کردم.':'یاد گرفتم! از بخش شنیدن می‌تونی متنش رو نگه داری.',[pending.question]),saved:true}
   }
   if(previous&&/^(?:دوباره بگو|چی گفتی|یه بار دیگه بگو|تکرار کن|بازم بگو)$/.test(k))return repeat(previous)
   if(previous&&/^(?:اشتباه گفتم|جوابش رو عوض کن|جواب رو اصلاح کن|اشتباهه)$/.test(k)){
    draft={prior:previous,question:previous.question}
    return reply('برای «'+previous.question+'» چی بگم؟ بنویس «به جاش بگو» و بعدش جواب درست رو بذار.',['بی‌خیال'])
   }
   const edit=q.match(/^(?:نه[،, ]+)?(?:به[ ‌]?جاش بگو|جواب درست اینه|بجاش بگو)[\s:،]+(.+)$/u)
   if(edit&&(pending||previous))return preview((pending||previous).question,edit[1].trim())
   const direct=bank.get(k)
   if(direct)return repeat(direct)
   const fact=q.match(/^(?:یادت بمونه|به خاطر بسپار|یاد بگیر)[:، ]+([^=\n]{1,60})=([^=\n]{1,600})$/u)
   if(fact)return preview(fact[1].trim(),fact[2].trim())
   const teach=q.match(/^(?:اگه|اگر|وقتی|هر وقت|هروقت) (?:بهت )?(?:گفتم|پرسیدم|میگم|می‌گم)\s+(«[^»]+»|[^«»\n]+?)[،,\s]+(?:تو )?بگو[\s:،]+(.+)$/u)
   if(teach)return preview(teach[1].trim().replace(/^«(.+)»$/,'$1'),teach[2].trim().replace(/^«(.+)»$/,'$1'))
   const choices=suggest(q)
   return choices.length?reply('منظورت اینه؟ اگه آره، روش بزن.',choices):null
  }
  return {restore,pin,forgetPins,pinned,save,validate,remove,suggest,turn,interrupt,lookup:q=>bank.get(key(q)),entries:()=>[...bank.values()],
   reset(keep=false){
    interrupt()
    const saved=keep?pinned():[]
    for(const item of bank.values())dispose(item)
    bank.clear()
    for(const item of saved)bank.set(key(item.question),{...item,url:''})
    if(!keep)restore(null,'')
   }}
 }
 return {create,lessons}
})()
if(typeof module!=='undefined')module.exports=AzadEar
