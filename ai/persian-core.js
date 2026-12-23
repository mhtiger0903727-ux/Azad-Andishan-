// Decoder inference with a per-generation attention cache and no remote inference service.
const PersianCore=(()=>{
 function decoder(model){
  const {vocab,weights,context,width:d,heads:h,layers:L}=model
  if(model.version!==1||d!==48||h!==4||L!==2||context!==29||vocab.length!==277)throw Error('version')
  const ids=new Map(vocab.map((w,i)=>[w,i])),P={}
  const size=d/h
  function tensor(name,n){
   const [scale,raw]=weights[name],bytes=atob(raw)
   if(bytes.length!==n||!Number.isFinite(scale))throw Error('shape')
   P[name]=Float32Array.from(bytes,c=>(c.charCodeAt(0)<<24>>24)*scale)
  }
  tensor('emb',vocab.length*d);tensor('pos',context*d);tensor('head',d*vocab.length)
  for(let l=0;l<L;l++)for(const [key,factor] of [['qkv',3],['out',1],['up',2],['down',2]])tensor(l+key,d*d*factor)
  function rms(x){
   let s=0
   for(const v of x)s+=v*v
   const r=1/Math.sqrt(s/x.length+1e-5)
   return x.map(v=>v*r)
  }
  function mul(x,w){
   const n=w.length/x.length,out=new Float32Array(n)
   for(let i=0;i<x.length;i++){
    const a=x[i]
    if(a!==0)for(let j=0;j<n;j++)out[j]+=a*w[i*n+j]
   }
   return out
  }
  return function generate(prompt){
   if(prompt.length!==5||prompt.at(-1)!=='>'||prompt.some(w=>!ids.has(w)))throw Error('prompt')
   const cache=Array.from({length:L},()=>[]),answer=[]
   let token=0
   for(let t=0;t<context;t++){
    if(t<prompt.length)token=ids.get(prompt[t])
    const x=P.emb.slice(token*d,(token+1)*d)
    for(let i=0;i<d;i++)x[i]+=P.pos[t*d+i]
    for(let l=0;l<L;l++){
     const qkv=mul(rms(x),P[l+'qkv']),past=cache[l],z=new Float32Array(d)
     past.push(qkv)
     for(let head=0;head<h;head++){
      const offset=head*size
      const scores=past.map(vec=>{
       let dot=0
       for(let j=offset;j<offset+size;j++)dot+=qkv[j]*vec[d+j]
       return dot/Math.sqrt(size)
      })
      const peak=Math.max(...scores),w=scores.map(v=>Math.exp(v-peak)),sum=w.reduce((a,b)=>a+b)
      for(let i=0;i<past.length;i++)for(let j=offset;j<offset+size;j++)z[j]+=w[i]/sum*past[i][2*d+j]
     }
     const attention=mul(z,P[l+'out'])
     for(let j=0;j<d;j++)x[j]+=attention[j]
     const ff=mul(mul(rms(x),P[l+'up']).map(v=>Math.max(v,0)),P[l+'down'])
     for(let j=0;j<d;j++)x[j]+=ff[j]
    }
    if(t<prompt.length-1)continue
    const logits=mul(rms(x),P.head)
    token=logits.indexOf(Math.max(...logits))
    if(vocab[token]==='$')return answer
    answer.push(vocab[token])
   }
   throw Error('length')
  }
 }
 const groups=[
  ['باران','دریا','قطار','جنگل','برف','کوچه','کافه','کوه','خانه','شب','شهر','بهار'],
  ['نامه','عکس','گیتار','صدا','خاطره','ساعت','کتاب','آهنگ','چتر','قول'],
  ['امید','دلتنگی','عشق','جدایی','شادی','آرامش']
 ]
 const aliases={بارون:'باران',بارونی:'باران',بارانی:'باران',خونه:'خانه',برفی:'برف',دریایی:'دریا',کوهستان:'کوه',صدات:'صدا',خاطرات:'خاطره',موسیقی:'آهنگ',موزیک:'آهنگ',امیدوار:'امید',امیدوارانه:'امید',عاشقانه:'عشق',عاشقونه:'عشق',شاد:'شادی',شادترش:'شادی',شادتر:'شادی',آروم:'آرامش',آرام:'آرامش',دلتنگ:'دلتنگی',غمگین:'دلتنگی',غمگینتر:'دلتنگی',غمگینانه:'دلتنگی',خداحافظی:'جدایی'}
 // Learn sparse word profiles for the decoder's existing control tokens.
 const descriptions={
  باران:'قطره باریدن رگبار رعد چکیدن نم نم خیس بارش',دریا:'ساحل موج اسکله صخره اقیانوس مرجان شنزار قایق',
  قطار:'واگن ایستگاه ریل لوکوموتیو سکو راهآهن',جنگل:'درخت درختان انبوه بیشه چنار کاج شاخه بلوط',
  برف:'سفید یخ دونه زمستان زمستون آدمبرفی کولاک یخبندان',کوچه:'بن‌بست باریک سنگفرش دیوار همسایه',
  کافه:'قهوه چای فنجان فنجون اسپرسو پیشخدمت',کوه:'قله صعود ارتفاع دامنه کوهنوردی صخره تپه',
  خانه:'حیاط اتاق ایوان سقف آشپزخانه پله',شب:'ستاره مهتاب ماه تاریکی نیمهشب',
  شهر:'خیابان خیابون ترافیک شلوغ برج چهارراه ماشین میدان',بهار:'شکوفه عید نوروز فروردین سبزه بهاری',
  نامه:'پاکت پست پستی تمبر دستخط کاغذ پیام',عکس:'تصویر تصاویر آلبوم عکسی عکاس قاب دوربین لنز',
  گیتار:'سیم ساز مضراب آکورد ششسیم نوازنده',صدا:'نجوا آوا حنجره زمزمه فریاد گوش',
  خاطره:'روزایگذشته روزهایگذشته یاد یادگاری کودکی قدیم دیروز خاطرات',ساعت:'عقربه زمان دقیقه ثانیه تیکتاک',
  کتاب:'صفحه ورق رمان جلد مطالعه خواندن کتابخانه',آهنگ:'ملودی نغمه ریتم ترنم نت موسیقی',
  چتر:'سایبان دسته سرپناه پناه',قول:'عهد پیمان وعده قسم تعهد',
  امید:'فردا بهتر روشنایی آینده شروع دوباره نوید فردای',دلتنگی:'دوری نبودن نبودنت خالی خالیت انتظار تنهایی غم حسرت',
  عشق:'عاشق دوستت محبوب معشوق دلداده دوستداشتن',جدایی:'پایان وداع ترک خداحافظ رفتن رفتنت جدا',
  شادی:'خنده لبخند خوشحالی خوشحال رقص سرخوشی جشن',آرامش:'آسودگی آسوده سکوت آرامش سکون بیخیالی راحت'
 }
 const stem=w=>w.replace(/[‌\u064b-\u065f]/g,'').replace(/های(?:ی|م|ت|ش)?$|ها$/,'')
 const profiles=groups.map(group=>{
  const docs=group.map(label=>new Set(descriptions[label].split(' ').map(stem)))
  const weights=new Map()
  for(const doc of docs)for(const w of doc)weights.set(w,(weights.get(w)||0)+1)
  return words=>{
   const scores=docs.map((doc,i)=>{
    let score=0
    for(const word of words)if(doc.has(word))score+=1/weights.get(word)
    return {label:group[i],score}
   }).sort((a,b)=>b.score-a.score)
   return scores[0].score>=1&&scores[0].score>scores[1].score?scores[0].label:undefined
  }
 })
 function session(){
  let current=null,history=[]
  const reset=()=>{current=null;history=[]}
  function turn(input){
   const text=input.trim().replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/‌/g,'').replace(/[،,.!؟:؛«»]/g,' ').replace(/\s+/g,' ').trim()
   if(/^(لغو|بیخیال|از اول|گفتگوی تازه|همه چی رو فراموش کن)$/.test(text)){reset();return null}
   if(current&&/^برگرد به متن قبلی$/.test(text))return {prompt:current=history.pop()||current}
   if(input.length>230||/نویسنده|ننویس|نکن|نمی ?خوام|نساز|چطور|چگونه|بخون|خلاصه|^متن[: ]|ترجمه|یعنی چی|چیست|جستجو/.test(text))return null
   const words=text.split(' ').map(w=>({داستانی:'داستان',قصهای:'قصه',ترانهای:'ترانه',شعری:'شعر'})[w]||w),m=words.find(w=>['داستان','داستانش','قصه','ترانه','شعر','تمرین'].includes(w))
   const mode=({داستانش:'داستان',قصه:'داستان',شعر:'ترانه'})[m]||m
   const start=mode&&(/بنویس|بگو|بساز|می ?خوام|بده|مولد|داستان کوتاه/.test(text)||/^(داستان|ترانه|تمرین)[:：]/.test(input))
   const edit=current&&(/^(حالا |همونو |همین |به جای |بجای |نه |فضا |حس |موضوع |جاش |تبدیلش )/.test(text)||/بشه$|کن$|باشه$|ترش کن$/.test(text)||words.length<=2)
   const tokens=words.map(w=>Object.hasOwn(aliases,w)?aliases[w]:w)
   const hints=new Set(words.map(stem))
   for(let i=1;i<words.length;i++)hints.add(stem(words[i-1]+words[i]))
   const selected=groups.map((group,i)=>tokens.findLast(w=>group.includes(w))||
    (start||edit&&/^(فضا|حس|موضوع|به جای|بجای) /.test(text)?profiles[i](hints):undefined))
   if(!start&&!edit)return null
   if(!start&&(!selected.some(Boolean)&&!mode||/بساز|پخش|ثانیه|دقیقه|قیمت|چند|کجاست|بلیت|کلیپ|تصویر|فیلم|تندتر/.test(text)&&!mode))return null
   if(start&&!edit&&mode!=='داستان'&&!/مولد|تمرین نوشتن/.test(text)&&selected.filter(Boolean).length<3)return null
   if(mode==='تمرین'&&!/نوشتن|نویسندگی|مولد/.test(text)&&!current)return null
   if(!start&&mode&&!/کن|بشه|حالا|باشه|تبدیل/.test(text)&&!selected.some(Boolean))return null
   if(!start&&words.length>12)return null
   if(!current&&!selected.some(Boolean)&&!/مولد/.test(text))return {help:true}
   if(current){history.push(current);if(history.length>8)history.shift()}
   const base=current||['داستان','باران','نامه','امید']
   current=[mode||base[0],...selected.map((v,i)=>v||base[i+1]),'>']
   return {prompt:current}
  }
  return {turn,reset}
 }
 let loading
 function load(){
  if(!loading)loading=(async()=>{
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000)
   try{
    const response=await fetch('./fa-core-v1.json',{credentials:'omit',signal:ctrl.signal,redirect:'error'})
    if(!response.ok)throw Error('offline')
    const bytes=await response.arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!=='a2f7caed57306dbfdc74b38ec5dadd331a0dea6d67b214fd012689d81441428c')throw Error('model')
    return decoder(JSON.parse(new TextDecoder().decode(bytes)))
   }finally{clearTimeout(timer)}
  })().catch(e=>{loading=null;throw e})
  return loading
 }
 async function write(request){
  const options=[]
  if(request.help)return {options,text:'برای شروع، یه فضا، یه چیز و یه حس انتخاب کن. مثلاً «داستان کوتاه با بارون، نامه و امید بنویس».',choices:['داستان کوتاه با بارون، نامه و امید بنویس','تمرین نوشتن با کوه، گیتار و آرامش بده']}
  const p=request.prompt
  const generate=await load()
  const draft=generate(p).join(' ').replaceAll(' / ','\n')
  return {options,text:draft+'\n\n'+p.slice(0,4).join(' · '),choices:[p[0]==='ترانه'?'داستانش کن':'تبدیلش به ترانه کن',p[1]==='دریا'?'فضا کوه باشه':'فضا دریا باشه',p[3]==='شادی'?'حس دلتنگی باشه':'شادترش کن','برگرد به متن قبلی']}
 }
 return {decoder,session,write}
})()
if(typeof module!=='undefined')module.exports=PersianCore
