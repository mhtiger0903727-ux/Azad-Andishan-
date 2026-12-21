// Train a small Persian example classifier on this device. No user messages in the corpus.
const Workshop=(()=>{
 const reader=typeof module==='undefined'?AzadReader:require('./reader.js')
 const clean=s=>s.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u0652]/g,'').replace(/[‌\s]+/g,' ').replace(/[؟!،.]+$/,'').trim()
 const examples={
  summary:['این مطلب رو کوتاه کن','چی میگه','لب مطلب رو بگو','خلاصه شو بگو','در دو جمله خلاصه کن','خلاصه کن','خلاصه اش کن','این متن رو خلاصه کن','چکیده مطلب رو بگو','خلاصه','اصل مطلب چیه','کوتاهش کن','خلاصه متن رو بنویس','متن رو کوتاه کن','خلاصه تر بگو'],
  formal:['رسمیش کن','این پیام رو رسمی کن','رسمی بنویس','رسمی ترش کن','این رو رسمی کن','رسمی کن','اداری بنویس','با لحن رسمی بازنویسی کن','رسمی تر بنویس','رسمی'],
  casual:['خودمونیش کن','خودمونی کن','راحت تر بنویس','خودمونی بنویس','محاوره ای کن','خودمونی ترش کن','صمیمی تر بنویس','این متن رو خودمونی کن','به زبون خودمونی بگو','خودمونی','خودمونی تر بگو'],
  points:['مهم ترین نکته هاش چیه','نکاتش رو بگو','نکته های مهمش رو بگو','نکات کلیدی','فهرست نکات','نکته هاشو جدا کن','نکات اصلی رو لیست کن','نکات مهم متن','نکات مهمش چیه'],
  title:['تیتر بزن','عنوان پیشنهاد بده','یه عنوان بده','تیتر پیشنهاد بده','برای متن عنوان بنویس','عنوان کوتاه','یه تیتر بزن'],
  source:['این نوشته رو بخون','اینو بخون','متن','متن مرجع','این متن رو بخون','بخون','این رو بخون','مطلب رو بخون','مقاله','این مطلب رو بخون'],
  invite:['دعوت نامه بنویس','دعوتنامه','دعوت به مراسم','یه متن دعوت بنویس','دعوت دوستانه','متن دعوت','دعوت نامه'],
  announce:['اطلاعیه بنویس','اعلامیه','اطلاع رسانی','یه اطلاعیه بنویس','متن اطلاعیه','اطلاعیه','اعلام برنامه'],
  thanks:['پیام تشکر','متن تشکر','قدردانی','یه متن تشکر بنویس','تشکر کن','پیام قدردانی بنویس'],
  example:['یه مثال بزن','مثال بزن','با مثال توضیح بده','یه نمونه بگو','مثلا چی','با مثال بگو']
 }
 const features=s=>{
  const x=' '+clean(s)+' ',f=new Set(x.trim().split(' ').map(w=>'#'+w))
  for(let i=0;i<x.length-2;i++)f.add(x.slice(i,i+3))
  return f
 }
 const docs=[],df=new Map()
 for(const [label,rows] of Object.entries(examples))for(const x of rows){
  const words=features(x);docs.push({label,words})
  for(const w of words)df.set(w,(df.get(w)||0)+1)
 }
 const weight=w=>1+Math.log((docs.length+1)/(1+(df.get(w)||0)))
 const norm=set=>Math.sqrt([...set].reduce((a,w)=>a+weight(w),0))
 for(const d of docs)d.norm=norm(d.words)
 // Recognize a writing operation independently of its register or word order.
 const exact=new Map(Object.entries(examples).flatMap(([task,forms])=>forms.map(form=>[clean(form),task])))
 const compose=[
  ['invite',/(?:^| )دعوت(?:نامه|ی|ش)?(?: |$)/],
  ['thanks',/(?:^| )(?:تشکر|قدردانی|سپاس)(?:نامه|گزاری|گزارى|ی)?(?: |$)/],
  ['announce',/اطلاعیه|اعلامیه|اطلاع ?رسانی/]
 ]
 const operations=[
  ['summary',/جمع ?و ?جور|خلاصه|چکیده|لب (?:کلام|مطلب)|اصل (?:مطلب|حرف)|کوتاه(?: ?تر)?(?:ش|شو)? (?:کن|بگو|بنویس)/],
  ['points',/نکته|نکات|(?:موارد|موضوع|مورد|بخش) ?(?:ها[یی]?|های)? (?:مهم|کلیدی|اصلی)/],
  ['title',/تیتر|عنوان|(?:^| )اسم .*(?:نوشته|مقاله|مطلب|گزارش|متن)/],
  ['source',/(?:بخون|بخوان|مطالعه کن)/]
 ]
 const tones=[
  ['casual',/خودمونی|خودمانی|صمیمی|صمیمانه|محاوره|عامیانه|دوستانه|راحت ?تر|غیر ?رسمی/],
  ['formal',/(?:^| )(?:رسمی|اداری)/]
 ]
 function predict(input){
  if(!input||input.length>120)return ''
  // A correction like «رسمی نه، صمیمی بنویس» replaces only the rejected clause.
  const correction=clean(input).match(/(?:^| )(?:نه|نکن|نباشه|نمی خوام|نمیخوام)[،,؛ ]+(?:فقط |بلکه )?(.+)$/)
  const s=(correction?correction[1]:clean(input)).replace(/[،,؛]+/g,' ').replace(/\s+/g,' ').trim()
  if(!s||/نکن|نویسنده|ننویس|نگو|نمی ?خوا|نساز|نخون|نخوان|نباش|ندهید|لازم نیست|بی خیال|چطور|چجور|یعنی چی|چیست|^(?:فرق|تفاوت|چرا|تعریف|منظور از|آموزش) /.test(s))return ''
  if(/چیه$/.test(s)&&!/(?:نکات|نکته|اصل (?:حرف|مطلب)).*چیه$/.test(s))return ''
  if(exact.has(s))return exact.get(s)
  if(/آهنگ|موزیک|موسیقی|صدا|ترانه|بخون و ضبط|ویدیو|فیلم|حساب کن/.test(s))return ''
  const action=/بنویس|نوشتن|بگو|بده|بدی|می ?خو|آماده|تهیه|بساز|درست کن|کن(?:ی|ید|ش)?(?: |$)|می ?کنی|پیشنهاد|بذار|بزن|انتخاب|بخون|بخوان|بشه|باشه|بیار|دربیار|چی(?:ه| باشه)|بازنویسی/
  if(action.test(s)){
   for(const group of [compose,operations,tones]){
    const matches=group.filter(([,test])=>test.test(s.replace(/غیر ?رسمی/g,'خودمانی')))
    if(matches.length>1)return ''
    if(matches.length)return matches[0][0]
   }
  }
  if(/چیه|کجاست|کیه|[؟?]/.test(input))return ''
  const x=features(s),size=norm(x),scores={}
  for(const d of docs){
   let n=0
   for(const w of d.words)if(x.has(w))n+=weight(w)
   scores[d.label]=Math.max(scores[d.label]||0,n/(size*d.norm))
  }
  const [a,b]=Object.entries(scores).sort((a,b)=>b[1]-a[1])
  return a[1]>=.57&&a[1]-b[1]>.075?a[0]:''
 }
 const knowledge=[
  ['استدلال','از چیزهایی که می‌دونیم به یه نتیجه می‌رسیم. اگه یکی از فرض‌ها اشتباه باشه، باید نتیجه رو دوباره بررسی کنیم.','اگه هر قطعهٔ آلبوم مجوز داشته باشه و این آهنگ جزو همون آلبوم باشه، پس این آهنگ هم مجوز داره.'],
  ['خلاصه نویسی','پیام اصلی رو پیدا کن، توضیح تکراری رو کنار بذار و عددها و شرط‌هایی رو نگه دار که معنی رو عوض می‌کنن.','«تمرین ساعت سه بود، ولی به خاطر بارون به فردا افتاد» می‌شه «تمرین به‌خاطر بارون به فردا موکول شد».'],
  ['استعاره','به جای اینکه بگی دو چیز شبیه همن، اسم یا ویژگی یکی رو به اون یکی می‌دی.','توی «صدات پناه منه»، صدا مثل یه پناهگاه امن توصیف می‌شه.'],
  ['تشبیه','با یه ویژگی مشترک، دو چیز رو به هم شبیه می‌کنیم.','«صدات مثل بارون آرومه» صدا و بارون رو از نظر آرامش به هم ربط می‌ده.'],
  ['قافیه','واژه‌های آخر مصراع‌ها که آواهای پایانی مشترک دارن، به شعر آهنگ می‌دن.','توی «تو رفتی و موندم تو بارون / با عکست کنار خیابون»، بارون و خیابون هم‌قافیه‌ان.'],
  ['ریتم','الگوی زمان‌بندی صداها و سکوت‌هاست. می‌تونی همون ریتم رو با سرعت‌های مختلف اجرا کنی.','چهار ضرب بشمار. روی یک و سه دست بزن و روی دو و چهار مکث کن.'],
  ['تمپو','سرعت ضرب موسیقیه و معمولاً با تعداد ضرب در دقیقه بیان می‌شه.','با تمپوی ۱۲۰، توی هر ثانیه دو ضرب می‌شنوی.'],
  ['ملودی','دنباله‌ای از نت‌هاست که معمولاً می‌تونی زمزمه‌ش کنی.','نت‌های دو، می، سل، می، دو رو با کشش دلخواه بخون.'],
  ['میزانسن','یعنی چطور آدم‌ها، اشیا، نور و حرکت‌ها رو برای یک صحنه کنار هم می‌چینی.','برای نشون دادن تنهایی، صندلی خالی رو روبه‌روی خواننده بذار و نور رو فقط روی خواننده نگه دار.'],
  ['تدوین','با انتخاب و کنار هم گذاشتن نماها، زمان و حس داستان رو شکل می‌دی.','نمای دست روی گیتار رو سر ضرب به نمای موج دریا وصل کن.'],
  ['هوش مصنوعی','به برنامه‌هایی می‌گن که کارهایی مثل تشخیص الگو، پیش‌بینی یا انتخاب پاسخ انجام می‌دن.','با چند نمونه از درخواست‌های خلاصه‌نویسی می‌شه یاد گرفت «چکیده‌ش رو بگو» به کدوم دسته نزدیکه.']
 ]
 const pairs=[['می‌خواهم','می‌خوام'],['می‌توانم','می‌تونم'],['می‌توانید','می‌تونید'],['می‌خواهم','میخوام'],['می‌خواهیم','می‌خوایم'],['می‌شود','می‌شه'],['می‌شود','میشه'],['نمی‌شود','نمیشه'],['نمی‌توانم','نمیتونم'],['هستند','هستن'],['برای','واسه'],['می‌دانم','می‌دونم'],['می‌دانید','می‌دونید'],['می‌آیم','میام'],['نمی‌توانم','نمی‌تونم'],['می‌توانی','می‌تونی'],['می‌خواهی','می‌خوای'],['می‌توانیم','می‌تونیم'],['می‌گویند','میگن'],['بدهید','بدین'],['بفرستید','بفرستین'],['بیایید','بیاین'],['برویم','بریم'],['بگویید','بگید'],['اگر','اگه'],['یک','یه'],['را','رو'],['آن','اون'],['کنید','کنین'],['بگویید','بگین'],['سپاسگزارم','ممنونم'],['متشکرم','مرسی'],['به من','بهم'],['اطلاع بده','خبر بده']]
 function rewrite(s,formal){
  for(const [a,b] of pairs){
   const from=formal?b:a,to=formal?a:b
   s=s.replace(new RegExp('(^|[^\\p{L}‌])'+from+'(?=$|[^\\p{L}‌])','gu'),(_,p)=>p+to)
  }
  return s
 }
 // Only lift a short answer when a single, unqualified span is present.
 const spans={
  day:/(?:پس[ ‌]?فردا|پریروز|امروز|فردا|دیروز|(?:یک|دو|سه|چهار|پنج)?[ ‌]?شنبه|جمعه)/gu,
  clock:/(?:ساعت\s*)?[۰-۹٠-٩0-9]{1,2}:[۰-۹٠-٩0-9]{2}(?:\s*(?:صبح|عصر|شب))?|ساعت\s+[۰-۹٠-٩0-9]{1,2}(?:\s*(?:صبح|عصر|شب))?/gu,
  price:/(?:[۰-۹٠-٩0-9]+(?:[٬،,.٫][۰-۹٠-٩0-9]+)*\s*(?:(?:هزار|میلیون|میلیارد)\s*)?(?:تومان|تومن|ریال|دلار)|رایگان|مجانی)/gu,
  place:/(?:^|\s)در\s+((?:شهر\s+)?[\p{L}‌]+(?:\s+[\p{L}‌]+){0,3}?)(?=[،.؛!؟]|$|\s+(?:برگزار|آغاز|شروع|است|بود|انجام|تشکیل|قرار|ساعت|روز)(?:\s|$|[.،]))/gu
 }
 function concise(sentence,detail){
  if(!spans[detail]||/نیست|نبود|نشد|نمی|لغو|تغییر|منتقل|تعویق|احتمال|شاید|حدود|تقریب|کمتر|بیشتر|حداقل|حداکثر|بیش از|کمتر از|بین | تا | یا |به جای|[؟?]/.test(sentence))return ''
  const found=[...sentence.matchAll(spans[detail])]
  if(found.length!==1)return ''
  const value=(found[0][1]||found[0][0]).trim()
  if(detail==='place'&&/ساعت|شنبه|جمعه|روز|فردا|صبح|عصر|شب| و |ماه|سال/.test(value))return ''
  if(detail==='clock'&&/و نیم|و ربع|دقیقه|الی|[۰-۹٠-٩0-9] و [۰-۹٠-٩0-9]/.test(sentence))return ''
  if(detail==='price'&&/[۰-۹٠-٩0-9]\s*[-–—]\s*[۰-۹٠-٩0-9]/.test(sentence))return ''
  return value
 }
 function cite(result){
  if(result.needsTopic)return 'دربارهٔ چی می‌پرسی؟ اسمش رو هم بگو تا توی متن پیداش کنم.'
  if(!result.hits.length)return 'توی متن برای این سؤال مدرک کافی پیدا نکردم.'
  const hits=result.hits.slice(0,3)
  const quotes=hits.map(x=>'[جملهٔ '+x.index.toLocaleString('fa-IR')+'] '+x.sentence).join('\n')
  const values=hits.map(h=>concise(h.sentence,result.detail))
  if(values.every(Boolean)){
   const unique=new Set(values)
   if(unique.size===1)return values[0]+'\n'+quotes
   return 'توی متن چند جواب متفاوت هست. کدوم مورد مدنظرته؟\n'+quotes
  }
  return quotes
 }
 function session(){
  const chat=reader.dialogue()
  let pendingTone='',kind='',raw='',last='',topic=null,waiting=''
  function reset(){pendingTone=kind=raw=last=waiting='';topic=null;chat.reset()}
  function answer(q){
   const text=clean(q)
   if(/^(لغو|بی خیال|ولش کن|گفت وگوی تازه|همه چی رو فراموش کن|پاک کن|از اول)$/.test(text)){reset();return null}
   const reply=(text,choices=[])=>({text,choices,options:[],operation:task})
   const request=q.replace(/^(?:(?:داداش|رفیق|لطفا[ً]?|میشه|می‌شه)[ ،]+)+/,'')
   const inline=request.match(/^(خلاصه کن|رسمی کن|خودمونی کن|اینو بخون|این متن رو بخون|نکات کلیدی|تیتر بزن)[ ،]+(.+)$/s)
   const suffix=request.match(/^(.+?)[،.\s]+(?:اینو |این رو |رو )?(خلاصه کن|رسمیش کن|خودمونیش کن|رسمی کن|خودمونی کن)[.؟!]*$/s)
   const refersBack=suffix&&/^(این|اون|همین|همون|اینو|اونو)( (متن|پیام|مطلب|نوشته|جواب))?$/.test(clean(suffix[1]))
   const parts=request.match(/^([^:\n：]{1,90})[:：\n]+([\s\S]*)$/)||(inline&&!/^(لطفا|برام|برای من)$/.test(clean(inline[2]))&&inline)||(suffix&&[null,suffix[2],refersBack?'':suffix[1]])
   const cmd=clean(parts?parts[1]:request)
   let task=predict(cmd),body=parts?.[2].trim()
   if(!parts&&/چیست|چیه|یعنی چی|توضیح بده/.test(text)){
    const question=clean(request)
    const k=knowledge.find(([name])=>[name+' چیه',name+' یعنی چی',name+' چیست',name+' رو توضیح بده','درباره '+name+' توضیح بده'].includes(question))
    if(k){reset();topic=k;return reply(k[1],['مثال بزن'])}
   }
   if(topic&&task==='example')return reply(topic[2])
   if(task==='example')return null
   let register=tones.find(([,pattern])=>pattern.test(cmd))?.[0]
   if(waiting&&!task){
    if(/^(?:نه|منصرف شدم|لغوش کن|بیخیال|نمی خوام|نمیخوام)$/.test(text)){reset();return reply('باشه، لغوش کردم.')}
    if(/^(لغو|بی خیال|ولش کن|گفت وگوی تازه|سلام|ممنون|خداحافظ)$/.test(text)){reset();return null}
    task=waiting;register=pendingTone;body=q.trim()
   }
   if(!task&&raw&&!parts&&(/^(طبق متن|بر اساس متن|کجا|چه روزی|چرا|چه کسی|کی |چقدر|ساعت چند)/.test(text)||/(?:کجاست|کجاس|کجا بود|چه روزیه|چنده|چه روزی|ساعت چند|چی)$/.test(text)||/[؟?]$/.test(q))){
    const result=chat.turn(raw,q.replace(/^(طبق متن|بر اساس متن)[ ،]+/,''))
    const choices=result.hits.length&&['place','day','clock','price'].includes(result.detail)
     ?Object.entries({place:'کجا؟',day:'چه روزی؟',clock:'ساعت چند؟',price:'قیمتش چنده؟'}).filter(([key])=>key!==result.detail).map(([,label])=>label)
     :['نکات کلیدی']
    return reply(cite(result),choices)
   }
   if(!task)return null
   if(body){reset();raw=body}
   if(!raw){
    waiting=task;pendingTone=register
    const prompt={source:'متن رو بفرست تا بخونم و به سؤال‌هات جواب بدم.',title:'متنی که براش تیتر می‌خوای رو بفرست.',summary:'متن رو بفرست تا خلاصه‌اش کنم.',points:'متن رو بفرست تا نکته‌های مهمش رو جدا کنم.',formal:'پیامت رو بفرست تا رسمی‌ترش کنم.',casual:'پیامت رو بفرست تا خودمونی‌ترش کنم.',invite:'برای چه مراسمی دعوت‌نامه بنویسم؟ زمان و مکان رو هم اگه داری بگو.',announce:'چه خبری رو می‌خوای اعلام کنی؟',thanks:'بابت چی می‌خوای تشکر کنی؟'}
    return reply(prompt[task]+' برای انصراف بگو «لغو».')
   }
   waiting='';topic=null
   if(task==='source')return reply('خوندمش. دربارهٔ همین متن سؤال بپرس یا یکی از این‌ها رو انتخاب کن.',['خلاصه کن','نکات کلیدی','تیتر بزن'])
   if(!['formal','casual'].includes(task))kind=task
   const rows=reader.summarize(raw)
   const line=raw.replace(/[.،!؟]+$/,'')
   if(task==='formal'||task==='casual'){
    const base=body?raw:last||raw
    let result=rewrite(base,task==='formal')
    if(!body&&kind){
     const formal=task==='formal'
     if(kind==='invite')result=formal?'از شما دعوت می‌کنم در '+line+' حضور داشته باشید. لطفاً امکان حضور خود را به من اطلاع دهید.':'سلام رفیق! برای '+line+' دعوتت می‌کنم. اگه می‌تونی بیای، بهم خبر بده.'
     if(kind==='thanks')result=formal?'بابت '+line+' از شما صمیمانه سپاسگزارم.':'بابت '+line+' خیلی ممنونم. خوشحالم که کنارمی!'
     if(kind==='announce')result=formal?'اطلاعیه\n'+line+'. لطفاً این خبر را به دیگران هم برسانید.':'دوستان، یه خبر! '+line+'. به بقیه هم خبر بدین.'
    }
    if(result===base)return reply('توی این متن عبارت مناسبی برای تغییر لحن پیدا نکردم.',['خلاصه کن'])
    last=result
   }else if(task==='summary'||task==='points'){
    last=rows.slice(0,task==='points'?3:Math.max(1,Math.min(2,Math.floor(raw.split(/[.؟!\n]+/).filter(Boolean).length/2)))).map(x=>(task==='points'?'• ':'')+x.sentence).join('\n')
   }else if(task==='title')last=(rows[0]?.sentence||line).split(/\s+/).slice(0,9).join(' ').replace(/[.،؟!]$/,'')
   else if(task==='invite')last='سلام رفیق!\nبرای '+line+' دعوتت می‌کنم. خیلی خوشحال می‌شم کنارمون باشی. اگه می‌تونی بیای، بهم خبر بده.'
   else if(task==='thanks')last='از شما بابت '+line+' صمیمانه سپاسگزارم. همراهی شما برای من ارزشمند است.'
   else if(task==='announce')last='اطلاعیه\n'+line+'‌.\nلطفاً این خبر را به افرادی که به آن نیاز دارند هم برسانید.'
   else return null
   if(['thanks','announce','invite'].includes(task)){
    if(register)return {...answer(register==='formal'?'رسمی کن':'خودمونی کن'),operation:task}
   }
   return reply(last||'متن قابل خوندن پیدا نکردم.',task==='formal'?['خودمونی ترش کن']:['رسمی ترش کن','تیتر بزن'])
  }
  return {answer,reset}
 }
 return {session,predict,examples:docs.length,knowledge}
})()
if(typeof module!=='undefined')module.exports=Workshop
