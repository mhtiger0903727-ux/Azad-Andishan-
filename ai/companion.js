// Local routing, original lyric fragments and deterministic tools. No user text leaves this module.
const Companion=(()=>{
 const local=typeof module!=='undefined'
 const classify=local?require('./companion-model'):AzadCompanion
 const search=local?require('./local-search'):localSearch
 const norm=s=>s.normalize('NFKC').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[‌\s]+/g,' ').replace(/[؟?!،.]+$/,'').trim()
 const fa=n=>n.toLocaleString('fa-IR')
 const verses={
  rain:['بارون روی شیشه','از پشت شیشه‌های خیس / چراغ کوچه تار می‌شه','یه چتر مونده پشت در / هنوز چشم‌انتظار می‌شه','هر بار بارون می‌زنه / تو از خیابون رد می‌شی','من پشت شیشه ماتتم / هی دور و هی گم می‌شی','تو نیستی و بارون میاد / رو شونه‌های خسته‌م','من زیر چتر خاطرات / هنوز به تو دل بستم'],
  mother:['صدای خونه','هر بار خسته می‌رسم / بوی تو توی خونه‌ست','چاییِ تازه‌دم تو / واسه نشستن بهونه‌ست','از پشت خط که می‌پرسی / شامِ امشبت چی شد','انگار هزار کیلومتر / یه کوچه تا خونه شد','مامان تو با یه خنده‌ت / دنیا رو رامم می‌کنی','هر قدر دورم از خودت / بازم صدام می‌کنی'],
  bright:['صبح دونفره','کلیدو چرخوندی و باز / تو خونه آفتاب شد','اون گلدون لب پنجره / از خنده‌هات بیدار شد','از خونه تا اولین پیچ / قدم‌هامون یه ساز شد','همین که دستمو گرفتی / یه جاده پیش روم باز شد','با تو دلم می‌خواد برم / تا ته این خیابونو','بیا از این کوچه بریم / بدیم به بارون دستامونو'],
  night:['رد پای تو','هر شب دوباره ساعتم / رو وقت رفتنت می‌ایسته','اون عکسِ تاخورده هنوز / ته کشوی بسته‌ست','آخرین اتوبوس که رفت / میدون خالی شد از صدا','من موندم و نیمکتی / که جا داره واسه ما','من هر شب این راهو میام / شاید تو برگردی یه بار','با هر صدای پایی از دور / دلم می‌لرزه باز هزار بار']
 }
 const dictionary=[
 ['درخت','tree','گیاهی با تنهٔ چوبی','The tree is tall.','درخت بلنده.'],
 ['گل','flower','بخش شکوفای گیاه','This flower is red.','این گل قرمزه.'],
 ['رودخانه','river','جریان طبیعی آب','The river is deep.','رودخونه عمیقه.'],
 ['ساحل','beach','کنارهٔ آب','We walked on the beach.','کنار ساحل قدم زدیم.'],
 ['دریا','sea','پهنهٔ آب','The sea is calm.','دریا آرومه.'],
 ['جنگل','forest','پهنه‌ای از درخت‌ها','We walked through the forest.','از جنگل گذشتیم.'],
 ['برف','snow','بارش بلورهای یخ','Snow covered the road.','برف جاده رو پوشوند.'],
 ['گیتار','guitar','ساز زهی','I play guitar.','گیتار می‌زنم.'],
 ['آسمان','sky','فضای بالای سر','The sky is clear.','آسمون صافه.'],
 ['کوه','mountain','بلندی طبیعی زمین','We climbed the mountain.','از کوه بالا رفتیم.'],
 ['ماه','moon','قمر زمین','The moon is bright.','ماه روشنه.'],
 ['خورشید','sun','ستارهٔ منظومهٔ شمسی','The sun rose.','خورشید طلوع کرد.'],
 ['صدا','sound','چیزی که می‌شنویم','Record the sound.','صدا رو ضبط کن.'],
 ['آهنگ','song','قطعهٔ موسیقی','I wrote a song.','یه آهنگ نوشتم.'],
 ['پیانو','piano','ساز کلاویه‌دار','She plays the piano.','اون پیانو می‌زنه.'],
 ['شعر','poem','اثر منظوم','Read the poem.','شعر رو بخون.'],
 ['داستان','story','روایت','Tell a story.','یه داستان بگو.'],
 ['بهار','spring','فصل شکوفه‌ها','Spring is here.','بهار اومده.'],
 ['ریتم','rhythm','الگوی صدا و سکوت','Keep the rhythm.','ریتم رو نگه دار.'],
 ['تمپو','tempo','سرعت ضرب‌ها','Slow the tempo down.','تمپو رو کم کن.'],
 ['ملودی','melody','توالی نت‌های آهنگ','I remember the melody.','ملودی یادمه.'],
 ['قافیه','rhyme','شباهت آوایی پایان واژه‌ها','These words rhyme.','این کلمه‌ها هم‌قافیه‌ان.'],
 ['ترجیع بند','chorus','بخش تکرارشوندهٔ آهنگ','Sing the chorus.','قسمت تکراری رو بخون.'],
 ['بند','verse','بخش روایی ترانه','Write another verse.','یه بند دیگه بنویس.'],
 ['غروب','sunset','زمان پایین رفتن خورشید','Film at sunset.','موقع غروب فیلم بگیر.'],
 ['باران','rain','بارش قطره‌های آب','Listen to the rain.','به صدای بارون گوش بده.'],
 ['قاب','frame','محدودهٔ تصویر','Keep it in the frame.','توی قاب نگهش دار.'],
 ['تدوین','editing','انتخاب و چیدن نماها','Editing takes time.','تدوین زمان می‌بره.']
 ]
 const reply=(text,choices=[],extra={})=>({text,choices,options:[],...extra})
 function time(body){
  body=(local?require('./brief'):CreativeBrief).normalize(body)

  const parts=[],pattern=/(\d+)\s*(ساعت|دقیقه|ثانیه)/g
  let sum=0
  for(const [,n,u] of body.matchAll(pattern)){
   sum+=Number(n)*({ساعت:3600,دقیقه:60,ثانیه:1})[u]
   parts.push(fa(Number(n))+' '+u)
  }
  if(/\d[.٫]\d|\d+ ساعت و (?:نیم|ربع)/.test(body)||!parts.length||parts.length>30||!Number.isSafeInteger(sum)||/[\d+*×/−-]|منها|کم کن|نیم|تقریب|حدود|برابر|بار |یا |تا |هر |و ربع/.test(body.replace(pattern,'')))return reply('زمان هر قسمت رو با عدد و واحد بنویس. مثلاً «جمع زمان: ۱۵ ثانیه، ۲ دقیقه و ۱۰ ثانیه».')
  const h=Math.floor(sum/3600),m=Math.floor(sum/60)%60,s=sum%60
  return reply('در مجموع '+[h&&fa(h)+' ساعت',m&&fa(m)+' دقیقه',(s||!sum)&&fa(s)+' ثانیه'].filter(Boolean).join(' و ')+'\n'+parts.join(' + ')+' = '+fa(sum)+' ثانیه')
 }
 function session(){
  let song='',second=false,feeling='',word=null,hook=''
  function reset(){song=feeling=hook='';second=false;word=null}
  function lines(){
   const [,a,b,c,d,e,f]=verses[song]
   return [...(second?[c,d]:[a,b]),hook||e,f].join('\n').replaceAll(' / ','\n').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  }
  function verse(){
   const [title,a,b,c,d,e,f]=verses[song]
   return reply('«'+title+'»\n'+(second?'بند دوم':'بند اول')+'\n'+[...(second?[c,d]:[a,b]),'','ترجیع‌بند',hook||e,f].join('\n').replaceAll(' / ','\n'),[second?'بند اول':'بند دوم','براش آهنگ بساز','براش کلیپ بساز','طرح کاور منظره'])
  }
  function turn(input,source=''){
   const q=norm(input),[head]=q.split(/[:：]/),label=classify(head)
   const body=input.slice(input.search(/[:：]/)+1).trim()
   if(/^(?:لغو|بی خیال|از اول|گفت وگوی تازه|همه چی رو فراموش کن)$/.test(q)){reset();return null}
   if(song){
    if(/^ترجیع بند من[:：]/.test(q)){
     if(!body||body.length>200||body.split('\n').length>2||body.split('\n').some(x=>x.length>100))return reply('بعد از «ترجیع‌بند من:» یک یا دو خط تا ۲۰۰ حرف بنویس.')
     hook=body;return verse()
    }
    if(/^بند (اول|دوم)( رو بگو)?$/.test(q)){second=q.includes('دوم');return verse()}
    const happy=['bright','mother'].includes(song)
    const scene=happy?'از صبح تا غروب با جنگل':song==='rain'?'از غروب بارونی تا شب با جنگل':'از غروب تا شب'
    if(q==='براش آهنگ بساز')return {prompt:'یه آهنگ پاپ '+(happy?'شاد با تمپو ۱۱۲':'غمگین با تمپو ۷۶')+' بی‌کلام ۳۰ ثانیه‌ای بساز'}
    if(q==='براش کلیپ بساز')return {lines:lines(),prompt:'یه فیلم عمودی ۳۰ ثانیه‌ای '+scene+(happy?' شاد':'')+' بساز'}
    if(q==='طرح کاور منظره')return picture(happy?'روز با جنگل':song==='rain'?'غروب بارانی با جنگل':'شب مهتابی')
   }
   if(word&&q==='مثال انگلیسی')return reply(word[3]+'\n'+word[4])
   if(feeling&&q==='فقط گوش بده'){feeling='listen';return reply('باشه، پیشنهاد نمی‌دم. از هر جا که راحتی شروع کن.')}
   if(feeling&&q==='کمکم کن مرتبش کنم'){feeling='';return reply('اول اتفاقی رو که افتاد توی یه جمله بگو. بعد بگو کدوم بخشش بیشتر اذیتت کرد و الان چه چیزی دست خودته.')}
   if(feeling==='listen'&&q.length<=200&&!/[؟?]|بساز|بنویس|حساب کن|بخون|[:：]|خلاصه|خداحافظ|خودکشی|آسیب|مرگ/.test(input)){
    feeling='';return reply('گفتی «'+input+'». کجای این ماجرا بیشتر توی ذهنت مونده؟',['فقط گوش بده','کمکم کن مرتبش کنم'])
   }
   feeling=''
   if(/^(?:متن|متن مرجع|این متن رو بخون|خلاصه کن|رسمی کن|خودمونی کن)[:：]/.test(q)){reset();return null}
   if(/^(?:بررسی|چک کن|بررسی کد) json[:：]/i.test(q)){
    try{
     const obj=JSON.parse(body)
     return reply('ساختار JSON درسته. '+(Array.isArray(obj)?'تعداد اعضای آرایه '+fa(obj.length):obj&&typeof obj==='object'?'تعداد کلیدهای اصلی '+fa(Object.keys(obj).length):'یک مقدار تکیه.'))
    }catch(e){
     const pos=Number(e.message.match(/position (\d+)/)?.[1]??body.length)
     const rows=body.slice(0,pos).split('\n')
     const hint=/,\s*[}\]]/.test(body)?'ویرگول اضافه قبل از بسته شدن رو بردار.':/['‘’]/.test(body)?'برای رشته‌ها از کوتیشن دوتایی استفاده کن.':'بسته شدن کوتیشن‌ها و جفت بودن آکولادها و براکت‌ها رو چک کن.'
     return reply('JSON معتبر نیست. '+(/position |end of/i.test(e.message)?'نزدیک خط '+fa(rows.length)+'، ستون '+fa(rows.at(-1).length+1)+'. ':'')+hint)
    }
   }
   if(/^(?:معنی |ترجمه |انگلیسی |فارسی |translate |meaning of )/i.test(q)||/ به انگلیسی| به فارسی/.test(q)){
    const term=q.toLowerCase().replace(/^(معنی|ترجمه|انگلیسی|فارسی|translate|meaning of) /,'').replace(/ (به فارسی|به انگلیسی|یعنی چی|چیه)( چی میشه| چیه)?$/,'').replace(/^بارون$/,'باران')
    word=dictionary.find(row=>row.slice(0,2).includes(term))
    if(word)return reply(word[0]+' · '+word[1]+'\n'+word[2],['مثال انگلیسی'])
    if(term.length<=35)return reply('این واژه رو توی واژه‌نامهٔ کوچک موسیقی و تصویر ندارم.',['معنی chorus','ملودی به انگلیسی'])
   }
   if(source&&((label==='lookup'&&/[:：]/.test(q))||/^(?:توی متن پیدا کن|جستجو در متن|در متن جستجو کن|سرچ داخل متن|کجای متن گفته|کجای متن نوشته|تو متن پیدا کن|جستجو کن)[:： ]/.test(q))){
    const query=q.replace(/^[^:：]+[:：]\s*|^(?:توی متن پیدا کن|جستجو در متن|در متن جستجو کن|سرچ داخل متن|کجای متن گفته|کجای متن نوشته|تو متن پیدا کن|جستجو کن) /,'')
    try{
     const hits=search([{name:'متن',text:source.replace(/(?<=[.؟!؛])\s+/gu,'\n')}],query).slice(0,3)
     return reply(hits.length?hits.map(x=>'[بخش '+fa(x.line)+'] '+x.text).join('\n'):'توی متن چیزی با این واژه‌ها پیدا نکردم.')
    }catch(e){return reply(e.message)}
   }
   if(label==='lookup'&&/متن|مطلب/.test(head)&&!source&&!/بخون|خلاصه|بنویس/.test(head))return reply('اول متن رو با «متن:» بفرست، بعد بنویس «جستجو در متن:» و واژه‌هات رو اضافه کن.')
   if(/^(?:متن(?! آهنگ)|خلاصه کن|رسمی کن|اینو بخون|خودمونی کن|متن مرجع)[:： ]|نساز|نمی خوام|ننویس|نکش|چطور|چجوری|نکن/.test(q))return null
   if((label==='time'||/^(جمع زمان|مدت کل|زمان کل)/.test(head))&&/ثانیه|دقیقه|ساعت|ربع/.test(q)&&/جمع|مجموع|روی هم|کل|حساب/.test(q))return time(norm(body).replace(/\+/g,' و '))
   if(label==='support'&&q.length<100&&!/بساز|بنویس|بگو|شعر|ترانه|موزیک|[؟?]|خودکشی|مرگ|آسیب/.test(input)&&/دلگیرم|دلم گرفته|خسته شدم|دلتنگم|حوصله هیچی|درد دل|گوش بدی|ناراحتم/.test(q)){
    feeling='open';return reply(/خسته/.test(q)?'انگار امروز حسابی خسته شدی. دوست داری از چیزی که انرژی‌ت رو گرفت بگی؟':'دوست داری فقط گوش بدم یا با هم ببینیم چی بیشتر اذیتت کرده؟',['فقط گوش بده','کمکم کن مرتبش کنم'])
   }
   if((label==='lyrics'||/ترانه|شعر|متن آهنگ/.test(head))&&/شعر|ترانه|متن آهنگ|ترجیع بند/.test(head)&&/بنویس|بگو|بساز|میخوام|می خوام|بسرای/.test(head)){
    reset()
    song=/مادر|مامان/.test(q)?'mother':/شاد|امید|عشق تازه/.test(q)?'bright':/باران|بارون|بارونی/.test(q)?'rain':/شب|غم|دلتنگ|تنها|جدایی/.test(q)?'night':''
    if(song&&input.includes(':')&&body.length<=100)hook=body
    return song?verse():reply('برای پیش‌نویس ترانه یکی از این چهار فضا رو انتخاب کن.',['ترانه بارونی بنویس','شعر برای مادر بگو','ترانه شاد بساز','شعر دلتنگی بگو'])
   }
   if(label==='picture'&&!/فیلم|کلیپ|ویدیو|آدم|چهره|شخص|ماشین/.test(q)&&/عکس|تصویر|منظره/.test(q)&&/جنگل|طبیعت|غروب|بارون|باران|برف|شب/.test(q)){
    return picture([/غروب/.test(q)?'غروب':/شب/.test(q)?'شب':'روز',/بارون|باران/.test(q)?'بارانی':/برف/.test(q)?'برفی':'',/جنگل/.test(q)?'با جنگل':''].filter(Boolean).join(' '))
   }
   return null
  }
  function picture(prompt){return reply('پیشنهاد برای تصویر منظره\n'+prompt,[],{picture:prompt})}
  return {turn,reset}
 }
 // Spread captions evenly with a short lead-in. These are editable estimates.
 function captions(lines,seconds){
  if(!lines?.length||seconds>59999999||seconds<lines.length)return ''
  return lines.map((line,i)=>{
   const cs=Math.floor(seconds*100*(i+.35)/lines.length)
   const pad=n=>String(n).padStart(2,'0')
   return '['+pad(Math.floor(cs/6000))+':'+pad(Math.floor(cs/100)%60)+'.'+pad(cs%100)+'] '+line
  }).join('\n')
 }
 return {session,captions}
})()
if(typeof module!=='undefined')module.exports=Companion
