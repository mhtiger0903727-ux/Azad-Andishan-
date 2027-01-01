// Train a small Persian example classifier on this device. No user messages in the corpus.
const Workshop=(()=>{
 const reader=typeof module==='undefined'?AzadReader:require('./reader.js')
 const publicKnowledge=typeof module==='undefined'?AzadKnowledge:require('./knowledge.js')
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
  cheaper:['کدوم ارزون تره','کدوم ارزان تر است','کدومش ارزون تره و چقدر','کدوم کمتره','کدوم قیمتش پایین تره','کدوم به صرفه تره','کدام ارزان تر است','ارزون ترین کدومه'],
  dearer:['کدوم گرون تره','کدام گران تر است','کدومش بیشتره','کدوم قیمتش بالاتره','گرون ترین کدومه','کدوم گرون تره و چقدر'],
  gap:['اختلاف قیمت چقدره','فرقشون چنده','چقدر فرق دارن','اختلافشون چقدره','تفاوت قیمت رو بگو','قیمت ها رو مقایسه کن','اختلاف رو حساب کن','چقدر اختلاف دارن','چقدر اختلاف قیمت دارن'],
  total:['جمعشون چنده','جمعشون چقدر میشه','روی هم چند میشه','جمع قیمت ها رو بگو','جفتش چقدر میشه','هر دو با هم چقدر میشن','جمع رو حساب کن','جمع دو مبلغ چقدره','در مجموع چقدر میشه','روی هم چند تومن میشه'],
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
 const mathTasks=new Set(['cheaper','dearer','gap','total'])
 function moneyText(plan,task){
  const fa=str=>{
   const [whole,fraction]=str.split('.')
   return BigInt(whole).toLocaleString('fa-IR')+(fraction?'٫'+fraction.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]):'')
  }
  const {rows,low,unit,amounts,gap,sum}=plan
  const total=task==='total'
  const result=fa(total?sum:gap)+' '+unit
  const who=low===null?'قیمت هر دو یکیه.':task==='dearer'?rows[1-low].label+'، '+result+' گرون‌تره.':rows[low].label+'، '+result+' ارزون‌تره.'
  const ordered=total||low!==0?amounts:[amounts[1],amounts[0]]
  const formula=ordered.map(fa).join(total?' + ':' − ')+' = '+result
  return (total?'جمع هر دو مبلغ '+result+' می‌شه.':who)+'\n\u2066'+formula+'\u2069\n'+rows.map(x=>'[جملهٔ '+x.index.toLocaleString('fa-IR')+'] '+x.sentence).join('\n')
 }
 function predict(input){
  if(!input||input.length>120)return ''
  // A correction like «رسمی نه، صمیمی بنویس» replaces only the rejected clause.
  const correction=clean(input).match(/(?:^| )(?:نه|نکن|نباشه|نمی خوام|نمیخوام)[،,؛ ]+(?:فقط |بلکه )?(.+)$/)
  const s=(correction?correction[1]:clean(input)).replace(/[،,؛]+/g,' ').replace(/\s+/g,' ').trim()
  if(!s||/نکن|نویسنده|ننویس|نگو|نمی ?خوا|نساز|نخون|نخوان|نباش|ندهید|لازم نیست|بی خیال|چطور|چجور|یعنی چی|چیست|^(?:فرق(?! قیمت)|تفاوت(?! قیمت)|چرا|تعریف|منظور از|آموزش) /.test(s))return ''
  if(!/درصد|تخفیف|میانگین|چند برابر|\d/.test(s)){
   if(/^(?:مجموع|جمعش|جمع قیمت|جمع دو مبلغ|روی هم|جفتش|هر دو با هم)/.test(s)&&/چقدر|چند|حساب کن|بگو/.test(s))return 'total'
   if(/^(?:تفاوتشون|اختلافشون|فرقشون|اختلاف قیمت|تفاوت قیمت|فرق قیمت)/.test(s)&&/چیه|چند|چقدر|بگو/.test(s))return 'gap'
  }
  if(/چیه$/.test(s)&&!/(?:نکات|نکته|اصل (?:حرف|مطلب)).*چیه$/.test(s))return ''
  if(exact.has(s))return exact.get(s)
  if(/درصد|چند برابر|چند تا|چندتا|میانگین|تخفیف/.test(s))return ''
  if(/^(?:کدوم|کدام|کدومش|کدومشون) (?:یکی |بلیت |بلیط |قیمتش )?(?:ارزون|ارزان|گرون|گران) ?تر/.test(s))return /گرون|گران/.test(s)?'dearer':'cheaper'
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
   if(mathTasks.has(d.label)&&!/مجموع|جمع|جفت|روی هم|هر دو|مقایسه|تفاوت|اختلاف|فرق|ارزون|ارزان|گرون|گران|به صرفه|کمتر|بیشتر/.test(s))continue
   let n=0
   for(const w of d.words)if(x.has(w))n+=weight(w)
   scores[d.label]=Math.max(scores[d.label]||0,n/(size*d.norm))
  }
  const [a,b]=Object.entries(scores).sort((a,b)=>b[1]-a[1])
  return a[1]>=.57&&a[1]-b[1]>.075?a[0]:''
 }
 const knowledge=[
  ['اسم','واژه‌ای برای نامیدن آدم‌ها، جاها، چیزها یا مفهوم‌هاست.','در «پرنده پرید»، پرنده اسم است.'],
  ['فعل','واژه یا گروهی از واژه‌هاست که کار، رخداد یا حالت را در جمله بیان می‌کند.','در «پرنده پرید»، پرید فعل است.'],
  ['صفت','ویژگی یک اسم را بیان می‌کند.','در «صدای گرم»، گرم صفت است.'],
  ['قید','زمان، مکان یا چگونگی یک کار یا شدت یک ویژگی را نشان می‌دهد.','در «آرام خواند»، آرام قید است.'],
  ['ضمیر','به شخص یا چیزی اشاره می‌کند و می‌تواند جای اسم بنشیند.','در «مینا رسید و او نشست»، او ضمیر است.'],
  ['مصدر','نام یک کار یا حالت است و به‌خودی‌خود شخص و زمان ندارد.','نوشتن و خواندن مصدرند.'],
  ['نهاد','بخشی از جمله است که درباره‌اش خبری می‌دهیم.','در «قطار رسید»، قطار نهاد است.'],
  ['گزاره','بخشی از جمله است که دربارهٔ نهاد خبر می‌دهد.','در «قطار به شهر رسید»، به شهر رسید گزاره است.'],
  ['ردیف','واژه یا عبارتی است که بعد از قافیه با همان معنی تکرار می‌شود.','در «بهار آمد» و «نگار آمد»، آمد ردیف است.'],
  ['مصرع','هر یک از دو بخش یک بیت شعر است.','«بنی‌آدم اعضای یکدیگرند» یک مصرع است.'],
  ['بیت','در شعر کلاسیک فارسی از دو مصرع تشکیل می‌شود.','یک غزل پنج‌بیتی ده مصرع دارد.'],
  ['آکورد','چند نت است که در کنار هم یک ترکیب هارمونیک می‌سازند.','دو، می و سل آکورد دو ماژور را می‌سازند.'],
  ['میکس','تنظیم بلندی، رنگ و جای صداهای جداگانه در یک قطعه است.','در میکس می‌شود صدای گیتار را کمی پایین آورد تا کلمات واضح‌تر شوند.'],
  ['مسترینگ','آماده‌سازی نسخهٔ نهایی قطعه برای انتشار است.','هماهنگ کردن بلندی قطعات یک آلبوم بخشی از مسترینگ است.'],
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
 const pairs=[['بیایم','بیام'],['بخواهی','بخوای'],['بیاورم','بیارم'],['می‌آیی','میای'],['بدانم','بدونم'],['بروم','برم'],['بیایی','بیای'],['بگویم','بگم'],['بگویی','بگی'],['بروید','برین'],['خانه','خونه'],['نزد تو','پیشت'],['نزد من','پیشم'],['می‌روم','میرم'],['می‌آیم','می‌آم'],['می‌خواهید','می‌خواید'],['به تو','بهت'],['می‌خواهم','می‌خوام'],['می‌توانم','می‌تونم'],['می‌توانید','می‌تونید'],['می‌خواهم','میخوام'],['می‌خواهیم','می‌خوایم'],['می‌شود','می‌شه'],['می‌شود','میشه'],['نمی‌شود','نمیشه'],['نمی‌توانم','نمیتونم'],['هستند','هستن'],['برای','واسه'],['می‌دانم','می‌دونم'],['می‌دانید','می‌دونید'],['می‌آیم','میام'],['نمی‌توانم','نمی‌تونم'],['می‌توانی','می‌تونی'],['می‌خواهی','می‌خوای'],['می‌توانیم','می‌تونیم'],['می‌گویند','میگن'],['بدهید','بدین'],['بفرستید','بفرستین'],['بیایید','بیاین'],['برویم','بریم'],['بگویید','بگید'],['اگر','اگه'],['یک','یه'],['را','رو'],['آن','اون'],['کنید','کنین'],['بگویید','بگین'],['سپاسگزارم','ممنونم'],['متشکرم','مرسی'],['به من','بهم'],['اطلاع بده','خبر بده'],['می‌توانید','میتونید']]
 function rewrite(s,formal){
  if(formal)s=s.replace(/(^|\s)(ن?می) ?(تونی|تونم|خوام|خوای|تونید|خوایم|دونم|دونید)(?=\s|$|[.؟!،])/g,'$1$2‌$3')
  for(const [a,b] of pairs){
   const from=formal?b:a,to=formal?a:b
   s=s.replace(new RegExp('(^|[^\\p{L}‌])'+from+'(?=$|[^\\p{L}‌])','gu'),(_,p)=>p+to)
  }
  return s
 }
 // Only lift a short answer when a single, unqualified span is present.
 const spans={
  duration:/(?:^|\s)(?:[۰-۹٠-٩0-9]+|یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده)\s+(?:دقیقه|ساعت|روز|هفته)(?=$|[\s،؛.!؟])/gu,
  day:/(?<![\p{L}\u200c])(?:پس[ ‌]?فردا|پریروز|امروز|فردا|دیروز|(?:(?:یک|دو|سه|چهار|پنج)[ ‌]?)?شنبه|جمعه)(?![\p{L}\u200c])/gu,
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
  if(detail==='duration'&&/و نیم|و ربع|قبل|بعد|زودتر|دیرتر|تأخیر|تاخیر|الی/.test(sentence))return ''
  if(detail==='clock'&&/و نیم|و ربع|دقیقه|الی|[۰-۹٠-٩0-9] و [۰-۹٠-٩0-9]/.test(sentence))return ''
  if(detail==='price'&&/[۰-۹٠-٩0-9]\s*[-–—]\s*[۰-۹٠-٩0-9]/.test(sentence))return ''
  return value
 }
 function cite(result){
  if(result.needsTopic)return 'دربارهٔ چی می‌پرسی؟ اسمش رو هم بگو تا توی متن پیداش کنم.'
  if(result.rows)return result.rows.map(row=>row.topic+'\n'+cite(row)).join('\n\n')
  if(result.parts){
   const labels={day:'روز',clock:'ساعت',place:'محل',price:'قیمت'}
   const evidence=new Map()
   const lines=result.parts.map(part=>{
    const values=new Set(part.hits.map(h=>h.shared?'':concise(h.sentence,part.detail)))
    for(const h of part.hits)evidence.set(h.index,h.sentence)
    const value=!values.size?'توی متن پیدا نکردم':values.has('')?'متن دقیق رو ببین':values.size>1?'چند جواب متفاوت هست':[...values][0]
    return labels[part.detail]+' — '+value.replace(/^ساعت /,'')
   })
   for(const [i,s] of evidence)lines.push('[جملهٔ '+i.toLocaleString('fa-IR')+'] '+s)
   return lines.join('\n')
  }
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
 // Local, finite reference tables. Match complete entity names, never a substring.
 const factKey=s=>clean(s).replace(/[\s‌ـ\u064b-\u065f]/g,'').replace(/آ/g,'ا')
 function table(label,pairs){
  const entries=pairs.split('|').map(p=>p.split('='))
  return {label,entries,find:(s,i=0)=>entries.filter(row=>factKey(row[i])===factKey(s))}
 }
 const capitals=table('پایتخت','ایران=تهران|افغانستان=کابل|پاکستان=اسلام‌آباد|هند=دهلی نو|ژاپن=توکیو|کره جنوبی=سئول|کره شمالی=پیونگ‌یانگ|چین=پکن|مغولستان=اولان‌باتور|تایلند=بانکوک|ویتنام=هانوی|بنگلادش=داکا|نپال=کاتماندو|عراق=بغداد|ترکیه=آنکارا|ارمنستان=ایروان|آذربایجان=باکو|گرجستان=تفلیس|روسیه=مسکو|تاجیکستان=دوشنبه|ترکمنستان=عشق‌آباد|ازبکستان=تاشکند|قزاقستان=آستانه|لبنان=بیروت|اردن=امان|عربستان=ریاض|امارات=ابوظبی|قطر=دوحه|بحرین=منامه|عمان=مسقط|مصر=قاهره|مراکش=رباط|کنیا=نایروبی|نیجریه=آبوجا|اتیوپی=آدیس آبابا|غنا=آکرا|فرانسه=پاریس|آلمان=برلین|ایتالیا=رم|اسپانیا=مادرید|پرتغال=لیسبون|بریتانیا=لندن|ایرلند=دوبلین|اتریش=وین|سوئد=استکهلم|نروژ=اسلو|دانمارک=کپنهاگ|فنلاند=هلسینکی|ایسلند=ریکیاویک|بلژیک=بروکسل|هلند=آمستردام|لهستان=ورشو|یونان=آتن|مجارستان=بوداپست|رومانی=بخارست|چک=پراگ|کانادا=اتاوا|آمریکا=واشینگتن دی‌سی|مکزیک=مکزیکوسیتی|برزیل=برازیلیا|آرژانتین=بوئنوس آیرس|پرو=لیما|کلمبیا=بوگوتا|شیلی=سانتیاگو|استرالیا=کانبرا|نیوزیلند=ولینگتون')
 const provinces=table('مرکز استان','آذربایجان شرقی=تبریز|آذربایجان غربی=ارومیه|اردبیل=اردبیل|اصفهان=اصفهان|البرز=کرج|ایلام=ایلام|بوشهر=بوشهر|تهران=تهران|چهارمحال و بختیاری=شهرکرد|خراسان جنوبی=بیرجند|خراسان رضوی=مشهد|خراسان شمالی=بجنورد|خوزستان=اهواز|زنجان=زنجان|سمنان=سمنان|سیستان و بلوچستان=زاهدان|فارس=شیراز|قزوین=قزوین|قم=قم|کردستان=سنندج|کرمان=کرمان|کرمانشاه=کرمانشاه|کهگیلویه و بویراحمد=یاسوج|گلستان=گرگان|گیلان=رشت|لرستان=خرم‌آباد|مازندران=ساری|مرکزی=اراک|هرمزگان=بندرعباس|همدان=همدان|یزد=یزد')
 const authors=table('پدیدآورندهٔ','شاهنامه=فردوسی|بوستان=سعدی|گلستان=سعدی|مثنوی معنوی=مولوی|دیوان شمس=مولوی|منطق الطیر=عطار نیشابوری|لیلی و مجنون=نظامی گنجوی|هفت پیکر=نظامی گنجوی|خسرو و شیرین=نظامی گنجوی|بوف کور=صادق هدایت|سووشون=سیمین دانشور|هشت کتاب=سهراب سپهری|تولدی دیگر=فروغ فرخزاد|شازده کوچولو=آنتوان دو سنت اگزوپری')
 const substances=table('فرمول','آب=H2O|دی اکسید کربن=CO2|کربن دی اکسید=CO2|متان=CH4|گلوکز=C6H12O6|نمک طعام=NaCl|اکسیژن=O2|نیتروژن=N2|هیدروژن=H2|اوزون=O3|کربنات کلسیم=CaCO3|جوش شیرین=NaHCO3')
 const elements={H:'هیدروژن',O:'اکسیژن',C:'کربن',Na:'سدیم',Cl:'کلر',Ca:'کلسیم',N:'نیتروژن'}
 function composition(name){
  const row=substances.find(name)[0]||substances.find(name,1)[0]
  if(!row)return null
  const parts=[...row[1].matchAll(/([A-Z][a-z]?)(\d*)/g)].map(([,symbol,n])=>Number(n||1).toLocaleString('fa-IR')+' اتم '+elements[symbol])
  return row[0]+' ('+row[1]+') از '+parts.join(' و ')+' تشکیل شده.'
 }
 const science=[
  [/فصل ها|فصلها|فصل های سال|تابست[او]ن و زمست[او]ن|زمست[او]ن و تابست[او]ن/,'محور چرخش زمین کجه. وقتی زمین دور خورشید می‌گرده، زاویهٔ تابش و طول روز در هر نیمکره تغییر می‌کنه. روزهای بلندتر و نور مستقیم‌تر باعث گرم‌تر شدن اون نیمکره در تابستون می‌شن.'],
  [/شب و روز|روز و شب/,'چرخش زمین به دور محور خودش باعث شب و روز می‌شه. هر بخش رو به خورشید روز داره و وقتی از نور مستقیم دور می‌شه، شب می‌رسه.'],
  [/شکل ماه|ماه شکلش|هلال ماه|فازهای ماه/,'خورشید همیشه تقریباً نیمی از ماه رو روشن می‌کنه. با گردش ماه دور زمین، سهمی از نیمهٔ روشن که می‌بینیم تغییر می‌کنه.'],
  [/خورشید گرفتگی|کسوف/,'وقتی ماه بین زمین و خورشید قرار می‌گیره و سایه‌اش روی بخشی از زمین می‌افته، اونجا خورشیدگرفتگی رخ می‌ده.'],
  [/ماه گرفتگی|خسوف/,'وقتی زمین بین خورشید و ماه قرار می‌گیره و ماه از سایهٔ زمین عبور می‌کنه، ماه‌گرفتگی رخ می‌ده.']
 ]
 function lookup(text,lastTable){
  if(text.length>160||/[.:：\n]|طبق متن|بر اساس متن|قبلا|قدیم|تاریخی/.test(text))return null
  const q=text.replace(/^(?:میشه |لطفا |بهم |بگو )+/,'').replace(/(?: رو| را)? (?:بگو|نام ببر|کجاست|کجاس|کجا است|چیست|چیه|کیست|کیه|چه کسی است|کدام است|کدومه|کدام شهر است)$/,'')
  const reverse=q.match(/^(.+?) (پایتخت|مرکز) (?:کدوم|کدام|چه) (?:کشور|استان)(?:ه| است| هست)?$/)
  if(reverse){
   const t=reverse[2]==='پایتخت'?capitals:provinces
   const row=t.find(reverse[1],1)[0]
   if(row)return [row[1]+' '+t.label+' '+row[0]+' است.',t]
  }
  const ask=q.match(/^(پایتخت|مرکز استان|نویسنده|سراینده|شاعر|پدیدآورنده) (?:کشور |کتاب )?(.+)$/)
  const follow=lastTable&&q.match(/^(.+?) (?:چی|چطور)$/)
  if(ask||follow){
   const t=ask?(ask[1]==='پایتخت'?capitals:ask[1]==='مرکز استان'?provinces:authors):lastTable
   const value=ask?ask[2]:follow[1]
   const keys=t.find(value).length?[value]:value.replace(/،/g,' و ').split(/\s+و\s+/)
   const rows=keys.map(k=>t.find(k)[0])
   if(rows.length<=5&&rows.every(Boolean))return [rows.map(([a,b])=>t.label+' '+a+'، '+b+' است.').join('\n'),t]
  }
  const planet=q.match(/^(بزرگ|کوچک|نزدیک|دور) ?ترین سیاره(?: (?:در )?منظومه شمسی)?(?: (?:به|از) خورشید)?$/)
  if(planet){
   const planets=[['عطارد',4879],['زهره',12104],['زمین',12756],['مریخ',6792],['مشتری',142984],['زحل',120536],['اورانوس',51118],['نپتون',49528]]
   const order={بزرگ:planets.reduce((a,b)=>a[1]>b[1]?a:b),کوچک:planets.reduce((a,b)=>a[1]<b[1]?a:b),نزدیک:planets[0],دور:planets.at(-1)}
   return [order[planet[1]][0]+' '+planet[1]+'‌ترین سیارهٔ منظومهٔ شمسی'+(/نزدیک|دور/.test(planet[1])?' نسبت به خورشید':'')+' است.']
  }
  if(/پایتون|python/i.test(q)&&/رشته|متن|string/i.test(q)&&!/بدون|نکن|نمی خوام/.test(q)){
   const fn=[[/حروف بزرگ/,'upper'],[/حروف کوچک/,'lower'],[/تکه تکه|جدا کردن کلمات/,'split'],[/حذف فاصله های ابتدا و انتها/,'strip']].filter(([re])=>re.test(q))
   if(fn.length===1)return ['در پایتون از این متد استفاده کن.\ntext = "Hello World"\nprint(text.'+fn[0][1]+'())']
  }
  const chemical=q.match(/^(?:فرمول(?: شیمیایی)? |عناصر تشکیل دهنده )(.+)$/)||q.match(/^(.+?) از چه (?:عناصر|مواد|اتم ها)ی تشکیل شده(?: است)?$/)
  if(chemical&&composition(chemical[1]))return [composition(chemical[1])]
  if(/^(?:چرا|علت|دلیل|چگونه)|چطور|چگونه/.test(q)&&/تغییر|وجود|ایجاد|تشکیل|رخ|عوض|دلیل|علت/.test(q)){
   const found=science.filter(([re])=>re.test(q))
   if(found.length===1)return [found[0][1]]
  }
  return null
 }
 function session(){
  const chat=reader.dialogue()
  let lastTable=null
  let pendingTone='',kind='',raw='',last='',topic=null,waiting=''
  function reset(){lastTable=null;pendingTone=kind=raw=last=waiting='';topic=null;chat.reset()}
  function answer(q){
   const text=clean(q)
   if(/^(لغو|بی خیال|ولش کن|گفت وگوی تازه|همه چی رو فراموش کن|پاک کن|از اول)$/.test(text)){reset();return null}
   const reply=(text,choices=[])=>({text,choices,options:[],operation:task})
   const request=q.replace(/^(?:(?:داداش|رفیق|لطفا[ً]?|میشه|می‌شه)[ ،]+)+/,'')
   const inline=request.match(/^(خلاصه کن|رسمی کن|خودمونی کن|اینو بخون|این متن رو بخون|نکات کلیدی|تیتر بزن)[ ،]+(.+)$/s)
   const suffix=request.match(/^(.+?)[،.\s]+(?:اینو |این رو |رو )?(خلاصه کن|رسمیش کن|خودمونیش کن|رسمی کن|خودمونی کن)[.؟!]*$/s)
   const refersBack=suffix&&/^(این|اون|همین|همون|اینو|اونو)( (متن|پیام|مطلب|نوشته|جواب))?$/.test(clean(suffix[1]))
   // Explicit separate knowledge mode; a supplied passage or pending task
   // cannot be answered from this public knowledge base.
   if(!raw&&!waiting){
    const ask=request.match(/^(?:دانشنامه|دانش عمومی)[:：]\s*(.+)$/s)
    if(ask){
     const hit=publicKnowledge.lookup(ask[1])
     return {text:hit?hit.answer+'\nمنابع: '+hit.sources.map(s=>s.name+'\n'+s.url).join('\n'):'در دانشنامهٔ محلی هنوز پاسخ تأییدشده‌ای برای این سؤال ندارم.',choices:[],options:[],operation:'knowledge'}
    }
    if(/^(موضوع یادگیری بعدی|پیشنهاد یادگیری)[؟?!]*$/.test(text)){
     const plan=publicKnowledge.nextStudy()
     return {text:'موضوع پیشنهادی: '+plan.topic+'\nسؤال آموزشی: '+plan.question+'\nنیازمند بررسی و تأیید منبع است.',choices:[],options:[],operation:'learning-plan'}
    }
   }
   const parts=request.match(/^([^:\n：]{1,90})[:：\n]+([\s\S]*)$/)||(inline&&!/^(لطفا|برام|برای من)$/.test(clean(inline[2]))&&inline)||(suffix&&[null,suffix[2],refersBack?'':suffix[1]])
   const cmd=clean(parts?parts[1]:request)
   let task=predict(cmd),body=parts?.[2].trim()
   const fact=!waiting&&!parts&&!raw&&lookup(clean(request),lastTable)
   lastTable=null
   if(fact){
    lastTable=fact[1]
    return reply(fact[0])
   }
   if(!task&&!waiting&&/تومان|تومن|ریال|دلار/.test(q)&&reader.pair(q)){
    task='source';body=q
   }
   if(mathTasks.has(task)){
    if(!raw&&!body&&!/قیمت|تومن|تومان|مبلغ|ارزون|ارزان|گرون|گران/.test(cmd))return null
    if(body){reset();raw=body}
    const plan=reader.pair(raw,task==='total')
    if(plan?.rows.length>2){
     const show=s=>{const [a,b]=s.split('.');return BigInt(a).toLocaleString('fa-IR')+(b?'٫'+b.replace(/\d/g,d=>String.fromCharCode(1776+Number(d))):'')}
     return reply('جمع مبالغ '+show(plan.sum)+' '+plan.unit+' می‌شه.\n'+plan.rows.map(r=>'[جملهٔ '+r.index.toLocaleString('fa-IR')+'] '+r.sentence).join('\n'))
    }
    if(!plan)return reply('دو مبلغ دقیق یا برای جمع، دو تا ده مبلغ با واحد یکسان لازم دارم. هر مورد رو با اسمش توی یک جمله بنویس. مثلاً «متن: بلیت رشت ۱۲۰ هزار تومان است. بلیت ساری ۱۵۰ هزار تومان است.»')
    return reply(moneyText(plan,task),task==='total'?['کدوم ارزون‌تره؟']:['جمعشون چنده؟'])
   }
   if(!parts){
    const comparison=text.match(/^(?:فرق|تفاوت)(?: بین)? (.+?) (?:و|با) (.+?)(?: در (?:دستور زبان|موسیقی|شعر|فارسی))? (?:چیست|چیه|چیه دقیقا|رو بگو)$/)
    if(comparison){
     const pair=comparison.slice(1).map(term=>knowledge.find(([name])=>name===term))
     if(pair.every(Boolean)&&pair[0]!==pair[1]){
      topic=['', '',pair.map(k=>k[2]).join('\n')]
      return reply(pair.map(k=>k[0]+' — '+k[1]).join('\n'),['مثال بزن'])
     }
    }
    if(/(?:پایتون|python)/i.test(text)&&/لیست|آرایه|list/i.test(text)&&!/نکن|نمی خوام|بدون|چند بعدی|تو در تو|دوبعدی|شرط|تکراری/.test(text)){
     const actions=[
      [/طول|تعداد (?:اعضا|عضو|عنصر|عناصر|آیتم)/,'len(items)','تعداد عناصر','3'],
      [/مجموع|جمع (?:اعضا|اعداد|عناصر)/,'sum(items)','جمع اعداد','12'],
      [/بزرگ ?ترین|بیشینه|حداکثر/,'max(items)','بزرگ‌ترین عدد','7'],
      [/کوچک ?ترین|کمینه|حداقل/,'min(items)','کوچک‌ترین عدد','2'],
      [/مرتب|صعودی|نزولی/,'sorted(items'+(/نزولی/.test(text)?', reverse=True':'')+')','نسخهٔ مرتب‌شده',/نزولی/.test(text)?'[7, 3, 2]':'[2, 3, 7]'],
      [/معکوس|برعکس/,'items[::-1]','نسخهٔ معکوس','[3, 7, 2]'],
      [/آخرین (?:عضو|عنصر|آیتم)/,'items[-1]','آخرین عضو','3'],
      [/اولین (?:عضو|عنصر|آیتم)/,'items[0]','اولین عضو','2']
     ].filter(([pattern])=>pattern.test(text))
     if(actions.length===1){
      const [,code,name,value]=actions[0]
      return reply('برای گرفتن '+name+' در پایتون از '+code+' استفاده کن.\nitems = [2, 7, 3]\nprint('+code+')  # '+value)
     }
    }
   }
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
   if(!task&&raw&&!parts&&(/^(?:نه[ ،]+)?منظورم |^(اون|آن) یکی( چطور)?$/.test(text)||/^(طبق متن|بر اساس متن|کجا|چه روزی|چرا|چه کسی|کی |چقدر|ساعت چند)/.test(text)||/(?:کجاست|کجاس|کجا بود|چه روزیه|چنده|چه روزی|ساعت چند|چی|چطور)$/.test(text)||/چه روزی|ساعت چند/.test(text)||/[؟?]$/.test(q)||/^(?:ساعت|روز|محل|مکان|هزینه|قیمت) .+ (?:بگو|میگی|بگی)$/.test(cmd))){
    const transfer=reader.handover(raw,request.replace(/^(طبق متن|بر اساس متن)[ ،]+/,''))
    if(transfer!==null){
     if(!transfer.length)return reply('توی متن برای این سؤال مدرک کافی پیدا نکردم.')
     const answers=[...new Set(transfer.map(h=>h.answer).filter(Boolean))]
     return reply(answers.join('، ')+'\n'+transfer.slice(0,32).map(h=>'[جملهٔ '+h.index.toLocaleString('fa-IR')+'] '+h.sentence).join('\n'))
    }
    const longAnswer=!/چه روزی|ساعت چند|چه ساعتی|هزینه|قیمت|چند ساعت|چند دقیقه|به کجا رفت|از کجا رفت/.test(text)&&reader.passage(raw,request.replace(/^(طبق متن|بر اساس متن)[ ،]+/,''))
    if(longAnswer){
     if(longAnswer.unknown)return reply('توی متن برای این سؤال مدرک کافی پیدا نکردم.')
     const {answer,index,sentence,suggestion}=longAnswer
     if(!answer)return reply('برای جواب قطعی مدرک کافی ندارم. این بخش ممکنه مرتبط باشه.'+(suggestion?'\nعبارت پیشنهادی برای بررسی «'+suggestion+'»':'')+'\n[جملهٔ '+index.toLocaleString('fa-IR')+'] '+sentence)
     return reply((answer?answer+'\n':'')+'[جملهٔ '+index.toLocaleString('fa-IR')+'] '+sentence)
    }
    const focus=reader.focus(raw,text.replace(/^(طبق متن|بر اساس متن)[ ،]+/,''))
    if(focus.length)return reply(focus.map(h=>h.answer+'\n[جملهٔ '+h.index.toLocaleString('fa-IR')+'] '+h.sentence).join('\n'),['نکات کلیدی'])
    const result=chat.turn(raw,q.replace(/^(طبق متن|بر اساس متن)[ ،]+/,''))
    if(result.alternatives?.length)return reply('منظورت کدومه؟',result.alternatives.map(s=>'منظورم '+s+' بود'))
    if(result.parts||result.rows)return reply(cite(result),['نکات کلیدی'])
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
   if(task==='source')return reply('خوندمش. دربارهٔ همین متن سؤال بپرس یا یکی از این‌ها رو انتخاب کن.',reader.pair(raw)?['کدوم ارزون‌تره؟','جمعشون چنده؟','خلاصه کن']:['خلاصه کن','نکات کلیدی','تیتر بزن'])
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
  return {answer,reset,source:()=>raw}
 }
 return {session,predict,examples:docs.length,knowledge}
})()
if(typeof module!=='undefined')module.exports=Workshop
