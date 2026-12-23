// Only the foreground session receives ambiguous edits. Nothing persists across chats.
function createTopics(budget,logic,reader,predict){
 const sessions={budget,logic,reader}
 const names={budget:'بودجه',logic:'استدلال',reader:'متن'}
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
   return reply(list.length?'کدوم موضوع رو ادامه بدیم؟':'هنوز متن، بودجه یا مسئله‌ای توی این گفت‌وگو نداریم.',list)
  }
  const jump=raw.trim().match(/^(?:برگرد به|برگردیم به|بریم سراغ|ادامه(?:ٔ|‌ی| ی)?)\s+(متن|بودجه|استدلال|مسئله|فرض‌ها|فرض ها)(?:\s*[:：،]\s*(.+)|[؟?!.]*)$/s)
  if(jump){
   const k=jump[1]==='متن'?'reader':jump[1]==='بودجه'?'budget':'logic'
   if(!available(k))return reply('برای «'+names[k]+'» هنوز چیزی توی این گفت‌وگو ندارم.',choices())
   active=k
   if(jump[2])return run(k,jump[2])||remember(k,reply('برگشتیم به '+names[k]+'، سؤالت رو دقیق‌تر بپرس.'))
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
