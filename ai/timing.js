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
 return {turn,reset,hasData:()=>!!(saved||pending)}
}
if(typeof module!=='undefined')module.exports=timingSession
