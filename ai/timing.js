// Integer seconds, local wall-clock arithmetic. Gaps occur only between repetitions.
function timingSession(normalize){
 let saved=null,pending=null,previous=null
 const reset=()=>{saved=pending=previous=null}
 const fa=n=>n.toLocaleString('fa-IR')
 const reply=(text,choices=[])=>({text,choices,options:[]})
 const help=()=>reply('تعداد و زمان هر بخش رو دقیق بگو. مثلاً «۳ برداشت هر کدوم ۲ دقیقه با ۱۵ ثانیه فاصله، چقدر می‌شه؟»')
 const clock=value=>{
  const m=value.match(/^(\d{1,2}):(\d\d)$/)
  return m&&+m[1]<24&&+m[2]<60?+m[1]*3600+ +m[2]*60:null
 }
 // Integer scales relative to the smallest unit in each dimension.
 const dimensions=[
  {میلیمتر:1,سانتیمتر:10,متر:1000,کیلومتر:1000000},
  {میلیگرم:1,گرم:1000,کیلوگرم:1000000,تن:1000000000},
  {میلیلیتر:1,لیتر:1000},
  {میلیثانیه:1,ثانیه:1000,دقیقه:60000,ساعت:3600000,روز:86400000,هفته:604800000},
  {هرتز:1,کیلوهرتز:1000,مگاهرتز:1000000},
  {بیت:1,بایت:8,کیلوبایت:8000,مگابایت:8000000,گیگابایت:8000000000}
 ]
 const unitName=u=>u.replace(/^میلی/,'میلی‌').replace(/^سانتی/,'سانتی‌')
 function formatRatio(a,b){
  const scale=1000000000n
  const rounded=(a*scale+b/2n)/b
  const digits=String(rounded%scale).padStart(9,'0').replace(/0+$/,'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
  return (a*scale%b?'تقریباً ':'')+fa(rounded/scale)+(digits?'٫'+digits:'')
 }
 function measure(raw){
  if(raw.length>220||/[،,]|\d[.٫]\d+[.٫]/.test(raw))return null
  const q=normalize(raw.replace(/نیم/g,'کسرنصف').replace(/[؟?!.]+$/,'').replace(/٫/g,'.').replace(/[‌ ]+/g,' '))
   .replace(/^(?:لطفا |بگو )+/,'').replace(/(سانتی|کیلو|میلی|مگا|گیگا) (متر|گرم|لیتر|ثانیه|هرتز|بایت)/g,'$1$2')
   .replace(/(یک|دو|سه|چهار|پنج) شنبه/g,'$1شنبه').replace(/([1-5]) شنبه/g,(_,d)=>['','یک','دو','سه','چهار','پنج'][d]+'شنبه')
   .replace(/کسرنصف/g,'نیم').replace(/(ساعت|دقیقه|ثانیه|روز|هفته) و نیم /g,(_,u)=>u+' و 0.5 '+u+' ').replace(/می شه/g,'میشه').replace(/(\d+) و نیم /g,'$1.5 ').replace(/^نیم /,'0.5 ')
  const week=['شنبه','یکشنبه','دوشنبه','سهشنبه','چهارشنبه','پنجشنبه','جمعه']
  const day=q.match(/^(\d{1,9}) روز (قبل|بعد|پس|پیش) (?:از )?(\S+) (?:چه روزی|کدوم روز|کدام روز)(?:ه| است| میشه| هست| بود)?$/)
  if(day&&week.includes(day[3])){
   const delta=Number(day[1])*(/قبل|پیش/.test(day[2])?-1:1)
   return reply(week[(week.indexOf(day[3])+delta%7+7)%7].replace('سهشنبه','سه‌شنبه'))
  }
  const span=q.match(/^(?:از )?(?:ساعت )?(\d{1,2}:\d\d) تا (?:ساعت )?(\d{1,2}:\d\d)(?: (روز بعد|فردا))? (?:چقدر(?: طول میکشه| طول می کشه| زمان میبره)?|چند (ثانیه|دقیقه|ساعت)(?: است| میشه|ه)?)$/)
  if(span){
   const start=clock(span[1]),end=clock(span[2])
   if(start===null||end===null)return reply('ساعت رو از ۰۰:۰۰ تا ۲۳:۵۹ وارد کن.')
   const next=span[3]||end<start
   const secs=end-start+(next?86400:0)
   const h=Math.floor(secs/3600),m=secs/60%60
   const result=span[4]?formatRatio(BigInt(secs),BigInt(({ثانیه:1,دقیقه:60,ساعت:3600})[span[4]]))+' '+span[4]:
    [h&&fa(h)+' ساعت',(m||!h)&&fa(m)+' دقیقه'].filter(Boolean).join(' و ')
   return reply(result+(next?' (پایان در روز بعد)':''))
  }
  const ask=q.match(/^(.+?) (?:چند|چقدر|به) ([آ-ی]+)(?: است| میشه| هست| می شود| تبدیل کن)?$/)
  if(!ask)return null
  const target=dimensions.some(d=>Object.hasOwn(d,ask[2]))?ask[2]:ask[2].replace(/ه$/,'')
  const dimension=dimensions.find(d=>Object.hasOwn(d,target))
  if(!dimension)return null
  let sum=0n
  const parts=ask[1].replace(/ رو$| را$/,'').split(' و ')
  for(const part of parts){
   const m=part.match(/^(\d{1,12})(?:\.(\d{1,6}))?\s*([آ-ی]+)$/)
   if(!m||!dimensions.some(d=>Object.hasOwn(d,m[3])))return null
   if(!Object.hasOwn(dimension,m[3]))return reply('این واحدها از یک نوع نیستن و مستقیم به هم تبدیل نمی‌شن.')
   sum+=BigInt(m[1]+(m[2]||'').padEnd(6,'0'))*BigInt(dimension[m[3]])
  }
  const note=dimension===dimensions[5]?' (مبنای ده‌دهی)':''
  return reply(formatRatio(sum,BigInt(dimension[target])*1000000n)+' '+unitName(target)+note)
 }
 function duration(text){
  let total=0,last=Infinity
  const rest=text.replace(/(\d+)\s*(ساعت|دقیقه|ثانیه)/g,(_,n,u)=>{
   const scale={ساعت:3600,دقیقه:60,ثانیه:1}[u]
   if(scale>=last||n.length>6)total=NaN
   last=scale
   total+=Number(n)*scale
   return ''
  })
  return /[\d:٫]|(?:^| )(?:نیم|ربع)(?: |$)/.test(rest)||!Number.isSafeInteger(total)||total>86400?null:total
 }
 function show(s){
  const {count,each,gap,start}=s
  const total=count*each+(count-1)*gap,h=Math.floor(total/3600),m=Math.floor(total/60)%60,r=total%60
  const display=[h&&fa(h)+' ساعت',m&&fa(m)+' دقیقه',r&&fa(r)+' ثانیه'].filter(Boolean).join(' و ')
  const lines=['زمان کل '+display,fa(count)+' × '+fa(each)+(gap&&count>1?' + '+fa(count-1)+' × '+fa(gap):'')+' = '+fa(total)+' ثانیه']
  if(gap&&count>1)lines.push(fa(count)+' بخش با '+fa(count-1)+' فاصلهٔ '+fa(gap)+' ثانیه‌ای')
  if(start!==null){
   const end=start+total,days=Math.floor(end/86400)
   const pad=n=>String(n).padStart(2,'0').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
   const finish=[Math.floor(end/3600)%24,Math.floor(end/60)%60,...(end%60?[end%60]:[])].map(pad).join(':')
   lines.push('پایان ساعت '+finish+(days===1?' روز بعد':days?'، '+fa(days)+' روز بعد':''))
  }
  return reply(lines.join('\n'),[...(gap?['بدون استراحت']:[]),...(previous?['برگرد به زمان قبلی']:[])])
 }
 function commit(s){
  previous=saved;saved=s;pending=null
  return show(s)
 }
 function turn(raw,active=true){
  if(raw.length>700||/بساز|بنویس|تومن|تومان|دلار|ریال|درصد|^متن[:：]|^مسئله[:：]/.test(raw))return null
  let q=normalize(raw.replace(/[؟?!.؛]/g,' ').replace(/بین هر دو /g,'بین ')).replace(/هرکدوم/g,'هر کدوم')
  if(active&&pending&&/^(بدون استراحت|بدون فاصله)$/.test(q))return commit({...pending,gap:0})
  if(active&&pending&&/^\d+\s*(ثانیه|دقیقه|ساعت)/.test(q)&&!/[؟?]/.test(raw)){
   const gap=duration(q)
   if(gap!==null&&/^(?:\d+\s*(?:ثانیه|دقیقه|ساعت)(?: و )?)+$/.test(q))return commit({...pending,gap})
  }
  if(active&&saved&&!pending){
   if(q==='زمان کل قبلی')return pending?reply('زمان هر فاصله چقدره؟',['۰ ثانیه']):show(saved)
   if(q==='برگرد به زمان قبلی'&&previous){saved=previous;previous=pending=null;return show(saved)}
   if(/^(بدون استراحت|بدون فاصله|فاصله رو حذف کن)$/.test(q))return commit({...saved,gap:0})
   const change=q.match(/^(?:اگه |اگر )?(تعداد|فاصله|استراحت|مدت هر بخش|شروع)(?: رو|ش)? (.+?)(?: بشه| باشه| کن| بشه چی| باشه چی)?$/)
   if(change){
    const field=({تعداد:'count',فاصله:'gap',استراحت:'gap','مدت هر بخش':'each',شروع:'start'})[change[1]]
    const v=change[2]
    if(field==='start'&&/^\d{1,2}:\d\d$/.test(v))return clock(v)===null?help():commit({...saved,start:clock(v)})
    if(field==='count'&&/^\d+$/.test(v))return +v>0&&+v<=1000?commit({...saved,count:+v}):help()
    if((field==='gap'||field==='each')&&/^\d+ (?:ساعت|دقیقه|ثانیه)(?: و \d+ (?:دقیقه|ثانیه))*$/.test(v)){
     const n=duration(v)
     return n===null||(!n&&field==='each')?help():commit({...saved,[field]:n})
    }
   }
  }
  const repeated=q.match(/(?:^| )(\d+) (?:تا )?(برداشت|جلسه|تمرین|کلاس|قسمت|بخش|کلیپ|آهنگ|دور|قطعه|اجرا|درس|فیلم|مرحله|صحنه|مصاحبه|بازی|ویدیو)(?= |$)/)
  if(!repeated||!/دقیقه|ثانیه|ساعت|ربع/.test(q)||!/چند|چقدر|زمان کل|مجموع|جمع زمان|کی تموم|چه ساعتی|روی هم/.test(q))return null
  const count=Number(repeated[1])
  if(!count||count>1000||/[-−+×٫]|\d[.,،]\d|حدود|تقریب|کمتر|بیشتر|بعد از هر|همزمان|هم زمان|به جز| یا |نمی|به جای|تا ساعت/.test(raw))return help()
  q=q.replace(repeated[0],' ')
  let start=null
  const at=q.match(/(?:^| )(?:ساعت )?(\d{1,2}:\d\d)(?= |$)/)
  if(at){
   start=clock(at[1])
   if(start===null||!/شروع|از ساعت/.test(q)||/عصر|شب|ظهر|صبح/.test(q))return help()
   q=q.replace(at[0],' ')
  }
  if(/هر (?:2|3|4|5) (?:برداشت|جلسه|تمرین|دور)|استراحت آخر|از جمله|شامل|همپوشانی|هم پوشانی|همزمان/.test(q))return help()
  const pieces=q.split(/ (?:با|بینشون|بینشان|بین هر|بین دو|فاصله|استراحت) /)
  const each=duration(pieces.shift())
  if(!each)return help()
  const tail=pieces.join(' ')
  const gap=duration(tail)
  if(gap===null||gap>0&&/بدون (?:استراحت|فاصله)/.test(q))return help()
  if(!gap&&count>1&&/استراحت|فاصله|بینشون/.test(q)&&!/بدون (?:استراحت|فاصله)/.test(q)&&!/(?:^| )0 (?:دقیقه|ثانیه)/.test(tail)){
   pending={count,each,start}
   return reply('زمان هر فاصله چقدره؟ مثلاً «۳۰ ثانیه».',['۰ ثانیه'])
  }
  return commit({count,each,start,gap})
 }
 return {measure,turn,reset,hasData:()=>!!(saved||pending)}
}
if(typeof module!=='undefined')module.exports=timingSession
