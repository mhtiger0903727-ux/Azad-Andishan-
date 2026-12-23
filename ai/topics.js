// A small three-class linear model trained once per page on original examples.
// Only structural features are learned. No chat messages are retained for training.
const naturalQuestion=(()=>{
 const samples=[
  ['سلام رفیق. چه خبر؟','آهنگ بساز. میتونی؟','دیروز بیرون بودم. یک داستان میگی؟','علی از حسن کوچکتر است. کی بزرگتره؟','عدد اول چهار است. جمعش چنده؟','من پول دارم. چطور خرج کنم؟','هوا سرد است. میشه کمک کنی؟','کلاس تمام شد. چه کار کنم؟','سلام. کجا میتونم ضبط کنم؟','روز خوبی است. چه روزی ضبط کنم؟','سلام. آیا میشه صدامو عوض کنم؟','یه عکس میخوام. ساعت چند میسازی؟','فیلم میخوام. چه کسی برام میسازه؟','اگر میشه کمک کن. یه داستان مینویسی؟'],
  ['بلیط سفر ۱۰ تومن بود. سفر چند تومن بود؟','تئاتر یکشنبه بود. چه روزی بود؟','پروژه در شیراز شروع شد. پروژه کجا شروع شد؟','ناهید چای خورد. ناهید چی خورد؟','قطار دیر رسید. چرا قطار دیر رسید؟','تمرین در مشهد برگزار شد. تمرین چه ساعتی بود؟','همایش ساعت ۸ شروع شد. همایش چقدر طول کشید؟','اجرای اول در سمنان است. اجرای دوم در تهران است. اجرای دوم کدام شهر است؟','سیب قرمز است. سیب چه رنگی است؟','این داستان توسط علی نوشته شد. چه کسی داستان را نوشت؟','جلسه تمام شد. جلسه چند دقیقه بود؟','سفر لغو شد. سفر کجا بود؟','دوره جمعه شروع شد. دوره کجاست؟'],
  ['هر انسان فانی است. علی انسان است. آیا علی فانی است؟','هیچ درختی پرنده نیست. کاج درخت است. کاج پرنده است؟','همه ماهی ها شناگر هستند. آیا ماهی شناگر است؟','یا جعبه باز است یا در بسته است. جعبه باز نیست. در بسته است؟','اگر آب سرد باشد، یخ آماده است. آب سرد است. یخ آماده است؟','ساعت خراب است. اگر ساعت خراب باشد، زنگ خاموش است. آیا زنگ خاموش است؟','دریا آبی است. دریا آبی نیست. آیا دریا آبی است؟','باران شدید نیست. آیا باران شدید است؟','خانه خالی است. خانه خالی است؟','یا کوه بلند است یا راه کوتاه است. آیا راه کوتاه است؟']
 ]
 function extract(raw){
  if(raw.length>6000||!/[؟?]\s*$/.test(raw))return null
  const lines=raw.trim().split(/\n+|[؛;]\s*|(?<=\.)\s+/).map(s=>s.trim()).filter(Boolean)
  const ask=lines.pop()
  if(!lines.length||!ask||ask.length>600||lines.some(s=>/[؟?]/.test(s))||/^[آ-ی ‌]{1,60}[:：]/.test(lines[0]))return null
  const source=lines.join('\n')
  const norm=s=>s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/‌/g,' ').replace(/[؟?.!،]/g,'').trim()
  const q=norm(ask),facts=lines.map(norm)
  const context=new Set(norm(source).split(/\s+/))
  const overlap=q.split(/\s+/).some(w=>w.length>1&&context.has(w)&&!['است','نیست','شد','بود','در','چه','از','رو','را','که','به','با','برای','دارد','آیا','می','کن','یک'].includes(w))
  const question=/(?:به|از|دست|پیش) کی|کجا|چقدر|چند|کدام|کدوم|چه (?:روز|زمان|موقع|کسی|شهر|رنگ|ساعت|تاریخ|محل|مدت)|چرا| چی |چه چیزی|قیمت|هزینه/.test(q)
  const predicate=/(?:^| )(?:است|نیست|هست|شد|نشد|دارد|ندارد|می شود|نمیشه|میشه)$/
  const rule=facts.some(s=>/^(?:هر|همه|هیچ|تمام|اگر|اگه|یا) /.test(s))
  const statement=facts.some(s=>predicate.test(s)||/ (?:بود|شدند|کرد|خرید|خورد|رسید|بودند|رفت|آمد|داد|گرفت|نوشت|خواند)$/.test(s))
  const request=/میشه کمک|میتونی|برام|بساز|بنویس|میخوام|می تونم|میتونم| چطور| کنم|میگی|کمکم/.test(q)
  const polar=predicate.test(q)||/^[آا]یا /.test(q)
  return {source,ask,lines,features:[1,question,polar,rule,statement,overlap,request,question&&statement,polar&&rule,polar&&overlap,question&&overlap].map(Number)}
 }
 const train=samples.flatMap((rows,label)=>rows.map(s=>({x:extract(s).features,label})))
 const weights=samples.map(()=>train[0].x.map(()=>0))
 const score=x=>weights.map(row=>row.reduce((sum,w,i)=>sum+w*x[i],0))
 for(let pass=0;pass<70;pass++)for(const {x,label} of train){
  const logits=score(x),max=Math.max(...logits),exp=logits.map(v=>Math.exp(v-max)),sum=exp.reduce((a,b)=>a+b)
  weights.forEach((row,k)=>{
   const error=Number(k===label)-exp[k]/sum
   for(let j=0;j<x.length;j++)row[j]+=.08*(error*x[j]-.001*row[j])
  })
 }
 return raw=>{
  const item=extract(raw)
  if(!item)return null
  const scores=score(item.features),best=Math.max(...scores),label=scores.indexOf(best)
  if(!label||scores.some((v,i)=>i!==label&&best-v<1))return null
  if(label===2&&item.lines.length>32)return null
  return {...item,kind:label===1?'reader':'logic'}
 }
})()
// Only the foreground session receives ambiguous edits. Nothing persists across chats.
function createTopics(budget,logic,reader,predict){
 const local=typeof module!=='undefined'
 const timing=(local?require('./timing'):timingSession)((local?require('./brief'):CreativeBrief).normalize)
 const sessions={budget,logic,reader,timing}
 const names={budget:'بودجه',logic:'استدلال',reader:'متن',timing:'زمان‌بندی'}
 const available=k=>k==='reader'?!!reader.source():sessions[k].hasData()
 let active=''
 function reset(){
  for(const session of Object.values(sessions))session.reset()
  active=''
 }
 const reply=(text,choices=[])=>({text,choices,options:[]})
 const choices=()=>Object.keys(names).filter(k=>available(k)&&k!==active).map(k=>'برگرد به '+names[k])
 function remember(k,response){
  if(!response)return null
  if(available(k))active=k
  else if(active===k)active=''
  const links=choices()
  if(links.length&&active===k)return {...response,choices:[...(response.choices||[]),...links]}
  return response
 }
 function run(k,q){
  return remember(k,k==='reader'?reader.answer(q):sessions[k].turn(q))
 }
 function route(raw){
  const q=raw.trim().replace(/‌/g,' ').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[؟?!.]+$/,'').trim()
  if(/^(از اول|گفت ?و ?گوی (تازه|جدید)|همه چی رو فراموش کن)$/.test(q)){
   reset()
   return q==='از اول'?null:{...reply(''),clear:true}
  }
  if(/^(لغو|بی خیال|ولش کن|پاک کن)$/.test(q)){
   if(active)sessions[active].reset()
   if(!available('reader'))reader.reset()
   active=''
   return null
  }
  if(/^(موضوعات|موضوع ها|موضوعات قبلی|چی داشتیم)$/.test(q)){
   const list=Object.keys(names).filter(available).map(k=>'برگرد به '+names[k])
   return reply(list.length?'کدوم موضوع رو ادامه بدیم؟':'هنوز موضوعی توی این گفت‌وگو نداریم.',list)
  }
  const jump=raw.trim().match(/^(?:برگرد به|برگردیم به|بریم سراغ|ادامه(?:ٔ|‌ی| ی)?)\s+(متن|بودجه|استدلال|مسئله|زمان[ ‌]?بندی|فرض‌ها|فرض ها)(?:\s*[:：،]\s*(.+)|[؟?!.]*)$/s)
  if(jump){
   const k=jump[1]==='متن'?'reader':jump[1]==='بودجه'?'budget':jump[1].startsWith('زمان')?'timing':'logic'
   if(!available(k))return reply('برای «'+names[k]+'» هنوز چیزی توی این گفت‌وگو ندارم.',choices())
   active=k
   if(jump[2])return run(k,jump[2])||remember(k,reply('برگشتیم به '+names[k]+'، سؤالت رو دقیق‌تر بپرس.'))
   if(k==='timing')return run(k,'زمان کل قبلی')||reply('زمان هر فاصله چقدره؟')
   if(k==='reader')return remember(k,reply('برگشتیم به متن. سؤالت رو بپرس.',['نکات کلیدی']))
   return run(k,k==='budget'?'ریز هزینه‌ها':'نتیجه اصلی')
  }
  if(/^بودجه رو پاک کن$/.test(q))return run('budget',raw)
  if(/^فرض ها رو پاک کن$/.test(q)){
   logic.reset()
   if(active==='logic')active=''
   return reply('فرض‌های مسئله پاک شد.',choices())
  }
  if(/^متن رو پاک کن$/.test(q)){
   reader.reset()
   if(active==='reader')active=''
   return reply('متن از حافظهٔ این گفت‌وگو پاک شد.',choices())
  }
  if(/^(?:استدلال|مسئله|فرض ها|فرض کن)\s*[:：]/.test(q)||/^(?:اگر|اگه) .+[.؛\n].+[؟?]$/.test(raw))return run('logic',raw)
  if(/^(?:متن|متن مرجع|این متن رو بخون|اینو بخون)\s*[:：]/.test(q))return run('reader',raw)
  if(/^(?:بودجه(?: ام| م)?(?:[:： ]|$)|راهنمای بودجه|[^.،\n]{1,50}(?:تومن|تومان|ریال|دلار) (?:دارم|داشتم|بودجه دارم|بودجه داشتم))/.test(q))return run('budget',raw)
  const measured=timing.measure(raw)
  if(measured)return measured
  const schedule=timing.turn(raw,active==='timing')
  if(schedule)return remember('timing',schedule)
  const natural=naturalQuestion(raw)
  if(natural){
   if(natural.kind==='logic')return run('logic','مسئله: '+natural.lines.join('\n')+'\n'+natural.ask)
   const loaded=run('reader','متن: '+natural.source)
   return run('reader',natural.ask)||loaded
  }
  if(available('budget')&&/^(ریز هزینه ها|جمع هزینه ها|نتیجه بودجه|برگرد به بودجه قبلی)$/.test(q))return run('budget',raw)
  if(available('logic')&&/^(مرور فرض ها|نتیجه اصلی)$/.test(q))return run('logic',raw)
  if(available('reader')&&/^(طبق متن|بر اساس متن) /.test(q))return run('reader',raw)
  if(active==='logic'||active==='budget')return run(active,raw)
  return null
 }
 return {route,reset,source:()=>active==='reader'?reader.source():'',
  pause:()=>{active=''},
  read(q){
   if(active!=='reader'&&available('reader')&&!predict(q.split(/[:：]/)[0])&&!(/تومان|تومن|ریال|دلار/.test(q)&&/[۰-۹٠-٩0-9]/.test(q)&&!/[؟?]$/.test(q)))return null
   return run('reader',q)
  }}
}
if(typeof module!=='undefined')module.exports=createTopics
