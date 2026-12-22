// Convert a Persian request into an editable, local production plan.
const CreativeBrief=(()=>{
 const fa=n=>n.toLocaleString('fa-IR')
 const units='صفر یک دو سه چهار پنج شش هفت هشت نه ده یازده دوازده سیزده چهارده پانزده شانزده هفده هجده نوزده'.split(' ')
 const values=new Map(units.map((word,i)=>[word,i]))
 for(const [i,t] of 'بیست سی چهل پنجاه شصت هفتاد هشتاد نود'.split(' ').entries())values.set(t,20+i*10)
 values.set('یه',1);values.set('صد',100)
 function normalize(input){
  const words=input.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[‌،,؛!\s]+/g,' ').trim().split(' ')
  const out=[]
  for(let i=0;i<words.length;i++){
   let n=values.get(words[i])
   if(n===undefined){out.push(words[i]);continue}
   while(words[i+1]==='و'&&values.has(words[i+2])){
    const more=values.get(words[i+2])
    if(!(n===100&&more<100||n%10===0&&n>=20&&more<10))break
    n+=more;i+=2
   }
   out.push(n)
  }
  return out.join(' ').replace(/(\d+) ساعت و نیم/g,(_,n)=>n+' ساعت و 30 دقیقه').replace(/(\d+) ساعت و (?:1 )?ربع/g,(_,n)=>n+' ساعت و 15 دقیقه').replace(/نیم ساعت/g,'30 دقیقه').replace(/(\d+) ربع(?: ساعت)?/g,(_,n)=>15*n+' دقیقه').replace(/ربع ساعت/g,'15 دقیقه').replace(/نیم دقیقه/g,'30 ثانیه').replace(/(\d+) دقیقه و نیم/g,(_,m)=>(60*m+30)+' ثانیه')
 }
 function parse(input,previous){
  if(/^(?:خلاصه کن|رسمی کن|خودمونی کن|اینو بخون|این متن رو بخون|تیتر بزن|نکات کلیدی)[ ،:：\n]|[، ](?:خلاصه کن|رسمیش کن|خودمونیش کن)[.؟!]*$/.test(input))return null
  const q=normalize(input)
  if(/زیرنویس|هماهنگ|چگونه|آموزش|یادم بده|نساز|نمی ?خوام|چطور|چجوری|عکس|تصویر|ویرایش|تغییر صدا|دانلود/.test(q))return null
  const film=/فیلم|کلیپ|وید[یئ]و/.test(q), music=/موسیقی|موزیک|آهنگ/.test(q)
  const fresh=(film||music)&&/بساز|درست کن|میخوام|می خوام/.test(q)&&!(/همون|همین|قبلی/.test(q)&&previous)
  const old=fresh?null:previous
  const video=old?old.type==='video':film
  const change=video?/عمودی|افقی|مربع|برفی|بارونی|بارانی|ابری|بدون (برف|بار|جنگل|درخت|موسیقی|صدا)|با (جنگل|صدا|موسیقی)|بی ?صدا|از (صبح|روز|غروب|شب) تا/:/تمپو|ضرب|تندتر|آروم ?تر|کندتر|درام|بی ?کلام|آوای? (بم|زیر)|بدون آوا/
  if(/^(?:لطفا )?(?:متن|رسمی کن|خلاصه کن|خودمونی کن)[:：\n]/.test(input))return null
  if(!fresh&&(!old||q.length>140||/چرا|چیه|چیست|نکن|[؟?]|بخون|خلاصه|رسمی|بنویس|^متن[:：]/.test(q)||film&&!video||!(change.test(q)||/\d+ *(ثانیه|دقیقه|ساعت)|شادتر|غمگین ?تر/.test(q))))return null
  if(/[-−٫.]\d+ *(ثانیه|دقیقه|ساعت|ضرب)|(?:تمپو|سرعت) *[-−]/.test(q))return {error:'زمان و تمپو رو با عدد صحیح مثبت بگو.'}
  const spans=[...q.matchAll(/(\d+) *(ساعت|دقیقه|ثانیه)/g)]
  const time=spans.length>0
  if(spans.length!==new Set(spans.map(x=>x[2])).size||(!time&&/ساعت|دقیقه|ثانیه|(?:^| )ربع/.test(q)))return {error:'مدت رو یک بار با عدد و واحد بگو.'}
  let seconds=time?spans.reduce((n,[,v,u])=>n+Number(v)*({ساعت:3600,دقیقه:60,ثانیه:1})[u],0):old?.seconds??(video?15:30)
  if(old&&time&&/بیشتر|اضافه کن|طولانی ?تر|کمتر|کوتاه ?تر|کم کن/.test(q))seconds=old.seconds+(/کمتر|کوتاه ?تر|کم کن/.test(q)?-seconds:seconds)
  if(!Number.isSafeInteger(seconds)||seconds<1||(!video&&seconds>300))return {error:video?'مدت فیلم رو با عدد مثبت بگو.':'برای آهنگ محلی بین ۱ تا ۳۰۰ ثانیه انتخاب کن.'}
  const style=/شاد|پر ?انرژی|رقص/.test(q)?'day':/آرام|غمگین|ملایم/.test(q)?'dusk':old?.style??'dusk'
  const vocal=/بی ?کلام|بدون (صدا|آوا)/.test(q)?'off':/بم/.test(q)?'low':/زیر|آوا/.test(q)?'high':old?.vocal??'off'
  const mood=style==='day'?'شاد':'آرام'
  if(!video){
   const tempo=q.match(/(?:تمپو|سرعت|ضرب)(?:شو|ش)?(?: رو| را)?(?: بکن| بشه)?\s*(\d+)|(\d+)\s*(?:bpm|ضرب)/i)
   const step=Number(q.match(/(\d+) *ضرب/)?.[1]||10)
   const bpm=old&&/تندتر|آروم ?تر|کندتر/.test(q)?old.bpm+(/تندتر/.test(q)?step:-step):tempo?+(tempo[1]||tempo[2]):old?.bpm??(style==='day'?124:80)
   if(bpm<50||bpm>180)return {error:'تمپو باید بین ۵۰ و ۱۸۰ ضرب در دقیقه باشه.'}
   const beat=!/بدون (ریتم|درام|ضرب)/.test(q)&&(/پاپ|درام|ریتمیک|رقص/.test(q)||!!old?.beat)
   const description=[mood,fa(seconds)+' ثانیه',fa(bpm)+' ضرب در دقیقه',beat?'ضرب پاپ':'بدون درام',({low:'آوای بم',high:'آوای زیر',off:'بی‌کلام'})[vocal]].join(' · ')
   return {type:'music',seconds,bpm,style,vocal,beat,input:old?description:input,text:'پیشنهاد من برای قطعهٔ WAV\n'+description+'\nملودی و آکوردها روی دستگاه ساخته می‌شن. آوای مصنوعی فقط واکه می‌خونه.'}
  }
  if(!old&&!/جنگل|طبیعت|کوه|دریاچه|منظره|باران|بارون|شب|غروب|برف|مهتاب/.test(q))return {error:'فعلاً فیلم‌ساز محلی منظره می‌سازه. مثلاً بگو «یه فیلم عمودی ۱۵ ثانیه‌ای از غروب بارونی تا شب بساز». برای سوژه‌های دیگه می‌تونی فیلم خودت رو وارد کنی.'}
  const shape=/عمودی|استوری|ریلز|9:16/.test(q)?'portrait':/مربع/.test(q)?'square':/افقی|16:9/.test(q)?'wide':old?.shape??'wide'
  const silent=/بی ?صدا|بدون صدا/.test(q)||(!/با صدا|با موسیقی/.test(q)&&!!old?.silent)
  const noMusic=/بدون موسیقی/.test(q)||(!/با موسیقی/.test(q)&&!!old?.noMusic)
  const times=[...q.matchAll(/غروب|شب|روز|صبح|شبانه|ظهر|طلوع|مهتاب/g)].map(m=>/شب|مهتاب/.test(m[0])?'شب':m[0]==='غروب'?'غروب':'روز')
  const modes=(times.length?times:old?.modes??['روز','غروب','شب']).filter((t,i,a)=>t!==a[i-1]).slice(0,Math.min(seconds,8))
  const weather=/بدون بار|بدون برف/.test(q)?'':/برف/.test(q)?' برفی':/باران|بارون/.test(q)?' بارانی':/ابر/.test(q)?' ابری':old?.weather??''
  const forest=/بدون درخت|بدون جنگل/.test(q)?' بدون درخت':/جنگل/.test(q)?' با جنگل':old?.forest??''
  const shots=modes.map((t,i)=>[Math.floor(seconds/modes.length)+(i<seconds%modes.length?1:0),t+weather+forest])
  const text='طرح فیلم منظره · '+fa(seconds)+' ثانیه · '+({portrait:'عمودی',wide:'افقی',square:'مربع'})[shape]+'\n'+shots.map(([n,s])=>fa(n)+' ثانیه · '+s).join('\n')+'\n'+(silent?'بی‌صدا':'صدای طبیعت'+(noMusic?'':' و موسیقی '+mood))+'\nبعد از بازبینی، «ضبط فیلم» رو بزن.'
  return {type:'video',seconds,shape,shots,text,style,silent,noMusic,modes,weather,forest,lines:old?.lines}
 }
 function session(){
  let history=[]
  function reset(){history=[]}
  function turn(input){
   if(history.length&&/^(برگرد به قبلی|برگرد به طرح قبلی|تغییر آخر رو لغو کن)$/.test(input)){
    if(history.length>1)history.pop()
    return history.at(-1)
   }
   const plan=parse(input,history.at(-1))
   if(!plan){reset();return null}
   if(plan.error)return plan
   if(!history.length||history.at(-1).type!==plan.type)reset()
   plan.choices=plan.type==='music'?['ده ضرب تندتر','بدون درام']:['ده ثانیه بیشتر',plan.shape==='portrait'?'افقی کن':'عمودی کن']
   if(history.length)plan.choices.push('برگرد به قبلی')
   history.push(plan)
   if(history.length>8)history.shift()
   return plan
  }
  return {turn,reset}
 }
 return {parse,session,normalize}
})()
if(typeof module!=='undefined')module.exports=CreativeBrief
