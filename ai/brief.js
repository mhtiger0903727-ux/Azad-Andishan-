// Convert a Persian request into an editable, local production plan.
const CreativeBrief=(()=>{
 const fa=n=>n.toLocaleString('fa-IR')
 function parse(input){
  const q=input.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/‌/g,' ')
  if(!/بساز|درست کن|میخوام|می خوام/.test(q)||/زیرنویس|هماهنگ|چگونه|آموزش|یادم بده|نساز|نمی ?خوام|چطور|چجوری|عکس|تصویر|ویرایش|تغییر صدا|دانلود/.test(q))return null
  const video=/فیلم|کلیپ|وید[یئ]و/.test(q), music=/موسیقی|موزیک|آهنگ/.test(q)
  if(!video&&!music)return null
  const time=q.match(/(\d+)\s*(ثانیه|دقیقه)/)
  const seconds=time?+time[1]*(time[2]==='دقیقه'?60:1):video?15:30
  if(!Number.isSafeInteger(seconds)||seconds<1||(!video&&seconds>300))return {error:video?'مدت فیلم رو با عدد مثبت بگو.':'برای آهنگ محلی بین ۱ تا ۳۰۰ ثانیه انتخاب کن.'}
  const style=/شاد|پر ?انرژی|رقص/.test(q)?'day':'dusk'
  const vocal=/بی ?کلام|بدون (صدا|آوا)/.test(q)?'off':/بم/.test(q)?'low':/زیر|آوا/.test(q)?'high':'off'
  const mood=style==='day'?'شاد':'آرام'
  if(!video){
   const tempo=q.match(/(?:تمپو|سرعت|ضرب)\s*(\d+)|(\d+)\s*(?:bpm|ضرب)/i)
   const bpm=tempo?+(tempo[1]||tempo[2]):style==='day'?124:80
   if(bpm<50||bpm>180)return {error:'تمپو باید بین ۵۰ و ۱۸۰ ضرب در دقیقه باشه.'}
   const beat=!/بدون (ریتم|درام|ضرب)/.test(q)&&/پاپ|درام|ریتمیک|رقص/.test(q)
   const description=[mood,fa(seconds)+' ثانیه',fa(bpm)+' ضرب در دقیقه',beat?'ضرب پاپ':'بدون درام',({low:'آوای بم',high:'آوای زیر',off:'بی‌کلام'})[vocal]].join(' · ')
   return {type:'music',seconds,bpm,style,vocal,beat,input,text:'پیشنهاد من برای قطعهٔ WAV\n'+description+'\nملودی و آکوردها روی دستگاه ساخته می‌شن. آوای مصنوعی فقط واکه می‌خونه.'}
  }
  if(!/جنگل|طبیعت|کوه|دریاچه|منظره|باران|بارون|شب|غروب|برف|مهتاب/.test(q))return {error:'فعلاً فیلم‌ساز محلی منظره می‌سازه. مثلاً بگو «یه فیلم عمودی ۱۵ ثانیه‌ای از غروب بارونی تا شب بساز». برای سوژه‌های دیگه می‌تونی فیلم خودت رو وارد کنی.'}
  const shape=/عمودی|استوری|ریلز|9:16/.test(q)?'portrait':/مربع/.test(q)?'square':'wide'
  const silent=/بی ?صدا|بدون صدا/.test(q)
  const times=[...q.matchAll(/غروب|شب|روز|صبح|شبانه|ظهر|طلوع|مهتاب/g)].map(m=>/شب|مهتاب/.test(m[0])?'شب':m[0]==='غروب'?'غروب':'روز')
  const modes=(times.length?times:['روز','غروب','شب']).filter((t,i,a)=>t!==a[i-1]).slice(0,Math.min(seconds,8))
  const weather=/بدون بار|بدون برف/.test(q)?'':/برف/.test(q)?' برفی':/باران|بارون/.test(q)?' بارانی':/ابر/.test(q)?' ابری':''
  const forest=/بدون درخت|بدون جنگل/.test(q)?' بدون درخت':/جنگل/.test(q)?' با جنگل':''
  const shots=modes.map((t,i)=>[Math.floor(seconds/modes.length)+(i<seconds%modes.length?1:0),t+weather+forest])
  const text='طرح فیلم منظره · '+fa(seconds)+' ثانیه · '+({portrait:'عمودی',wide:'افقی',square:'مربع'})[shape]+'\n'+shots.map(([n,s])=>fa(n)+' ثانیه · '+s).join('\n')+'\n'+(silent?'بی‌صدا':'صدای طبیعت'+(/بدون موسیقی/.test(q)?'':' و موسیقی '+mood))+'\nبعد از بازبینی، «ضبط فیلم» رو بزن.'
  return {type:'video',seconds,shape,shots,text,style,silent,noMusic:/بدون موسیقی/.test(q)}
 }
 return {parse}
})()
if(typeof module!=='undefined')module.exports=CreativeBrief
