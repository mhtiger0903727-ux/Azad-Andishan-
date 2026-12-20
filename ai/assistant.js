// Local intent suggestions and bounded exact calculations. No remote execution.
const StudioAssistant=(()=>{
 const clean=text=>text.normalize('NFKC').toLowerCase().replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/[\s\u200c]+/g,' ').trim();
 const [examples,topics]=typeof module!=='undefined'?require('./phrases.js'):StudioPhrases;
 const features=text=>{
  const set=new Set((text.match(/[\p{L}\p{N}_]+/gu)||[]).map(w=>'w:'+w));
  for(const n of [3,4])for(let i=0;i+n<=text.length;i++)set.add('c:'+text.slice(i,i+n));
  return set
 };
 const vocab=new Set(),model=[];
 let count=0;
 for(const [name,templates] of Object.entries(examples)){
  const freq=new Map();let total=0;
  for(const tpl of templates)for(const topic of tpl.includes('{x}')?topics:['']){
   count++;
   for(const f of features(clean(tpl.replace('{x}',topic)))){
    vocab.add(f);freq.set(f,(freq.get(f)||0)+1);total++
   }
  }
  model.push({name,freq,total})
 }
 function predict(text){
  const fs=[...features(text)].filter(f=>vocab.has(f));
  if(!fs.length)return 'clarify';
  const scores=model.map(({name,freq,total})=>({name,score:fs.reduce((score,f)=>score+Math.log(((freq.get(f)||0)+1)/(total+vocab.size)),0)}));
  return scores.sort((a,b)=>b.score-a.score)[0].name
 }
 function fraction(n,d){
  if(!d)throw RangeError('zero');
  let a=n<0n?-n:n,b=d<0n?-d:d;
  while(b)[a,b]=[b,a%b];
  const gcd=d<0n?-a:a;
  if((n/gcd).toString(2).length>160||(d/gcd).toString(2).length>160)throw RangeError();
  return [n/gcd,d/gcd]
 }
 function evaluate(text){
  const tokens=text.match(/\d+(?:\.\d+)?|\S/g)||[];
  if(tokens.length>64||text.length>160)throw RangeError();
  let i=0;
  function atom(){
   const token=tokens[i++];
   if(token==='('){
    const value=expr(0);
    if(tokens[i++]!==')')throw Error();
    return value
   }
   if(token==='+'||token==='-'){
    const [n,d]=atom();return [token==='-'?-n:n,d]
   }
   if(!/^\d{1,10}(?:\.\d{1,10})?$/.test(token))throw Error();
   const [whole,part='']=token.split('.');
   return fraction(BigInt(whole+part),10n**BigInt(part.length))
  }
  function expr(min){
   let [a,b]=atom();
   const precedence={'+':1,'-':1,'*':2,'/':2};
   while(precedence[tokens[i]]>min){
    const op=tokens[i++],[c,d]=expr(precedence[op]);
    [a,b]=op==='*'?fraction(a*c,b*d):op==='/'?fraction(a*d,b*c):fraction(a*d+(op==='+'?1n:-1n)*b*c,b*d)
   }
   return [a,b]
  }
  const value=expr(0);if(i!==tokens.length)throw Error();return value
 }
 function format([n,d]){
  if(d===1n)return String(n);
  let multiplier=1n;
  for(let i=1;i<=12;i++){
   multiplier*=10n;
   if(multiplier%d===0n){
    const s=((n<0n?-n:n)*multiplier/d).toString().padStart(i+1,'0');
    return (n<0n?'-':'')+s.slice(0,-i)+'.'+s.slice(-i)
   }
  }
  return n+'/'+d
 }
 function math(text){
  if(text.length>192)return null;
  const s=text.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/٫/g,'.').replace(/[؟?=]+$/,'').trim();
  const parity=s.match(/^([+-]?\d{1,10})\s+(زوج یا فرد|even or odd)$/);
  if(parity)return (parity[2].startsWith('زوج')?['زوج','فرد']:['even','odd'])[Number(BigInt(parity[1])%2n!==0n)];
  const compare=s.match(/^(?:مقایسه|compare)\s*:?\s*([0-9.()+*/ -]+?)\s+(?:و|and)\s+([0-9.()+*/ -]+)$/);
  const formula=s.replace(/^(?:محاسبه|حاصل|نتیجه|calculate|compute|sum)\s*:?\s*/,'').replace(/\s*(?:چند میشه|چند میشود|چقدر است|چنده)$/,'');
  try{
   if(compare){
    const x=evaluate(compare[1]),y=evaluate(compare[2]),diff=x[0]*y[1]-y[0]*x[1];
    return format(x)+(diff>0n?' > ':diff<0n?' < ':' = ')+format(y)
   }
   if(!/^[0-9.()+*/ -]+$/.test(formula)||!/[+*/-]/.test(formula)||!/[0-9]/.test(formula))return null;
   return format(evaluate(formula))
  }catch(e){return e.message==='zero'?'تقسیم بر صفر تعریف نشده است.':'عبارت نامعتبر یا بیش از حد طولانی است.'}
 }
 function route(raw){
  const s=clean(raw);
  if(!s||s.length>1200)return {intent:'clarify'};
  const friendly=s.replace(/^(?:(?:سلام|داداش|ببین|لطفا|رفیق|بگو|حساب کن)[، ]+)+/,'').replace(/به علاوه|بعلاوه/g,'+').replace(/منهای/g,'-').replace(/ضربدر|ضرب در/g,'*').replace(/تقسیم بر/g,'/').replace(/چند می شه|چقد میشه|چقدره|میشه چند/g,'چند میشه');
  const answer=math(friendly);
  if(answer!==null)return {intent:'calculation',answer};
  if(/نساز|تولید نکن|جستجو نکن|سرچ نکن|نمی ?خوام.{0,40}(عکس|فیلم|آهنگ|تصویر|جستجو)|\b(do not|don't|dont|never|no need to)\b/.test(s))return {intent:'clarify'};
  if(/^(سلام|درود|hello|hi|hey)([ !؟?.]|$)/.test(s)&&s.split(' ').length<=2)return {intent:'chat',greet:true};
  if(/^(چطور|چگونه|چرا|چه فرقی|راهنمای|آموزش|معنی|توضیح)|ترانه.{0,40}بنویس|متن آهنگ.{0,40}بنویس|\b(how to|how do|what is|what are|what does|why|explain|tutorial|guide to|write .*lyrics)\b/.test(s))return {intent:'chat'};
  if(/صدای خواننده.{0,55}(تغییر|عوض|تبدیل)|تبدیل (هویت )?صدای خواننده|صدای.{0,30}شبیه صدای دیگری|voice conversion|clone (the )?voice|replace (the )?singer voice|convert (the )?voice identity/.test(s))return {intent:'voice_conversion'};
  const candidates=[];
  if(/جست ?(و )?جو|سرچ کن|در اینترنت|در وب|منابع?.{0,35}پیدا کن|آخرین اخبار|وضعیت فعلی آب و هوا|\b(search|look up|find .{1,60} online|browse the web|latest news|current weather)\b/.test(s))candidates.push('search');
  if(/آهنگ|صدا|صوت|موزیک|\b(audio|wav|mp3|recording|track|sound)\b/.test(s)&&/تنظیم|ویرایش|سرعت|زیر و بم|بلندی|اکولایزر|\b(adjust|edit|volume|tempo|pitch|speed)\b/.test(s))candidates.push('audio');
  if(/بساز|تولید کن|طراحی کن|بکش|خلق کن|درست کن|بخوان|نقاشی کن|\b(create|generate|make|draw|design|render|compose|sing|produce)\b/.test(s)||s.split(' ').length<=2){
   const media=s.replace(/موزیک وید[یئ]و|music video/g,'ویدیو');
   if(/فیلم|وید[یئ]و|کلیپ|انیمیشن|\b(video|movie|clip|animation)\b/.test(media))candidates.push('video');
   if(/تصویر|عکس|پوستر|کاور|نقاشی|\b(image|picture|poster|illustration|cover art)\b/.test(media))candidates.push('image');
   if(!candidates.includes('audio')&&/موسیقی|آهنگ|ترانه|موزیک|ملودی|\b(song|music|melody|track)\b/.test(media))candidates.push('music')
  }
  if(candidates.length)return candidates.length===1?{intent:candidates[0]}:{intent:'clarify',candidates};
  if(/میانگین|جمع فروش|اختلاف عددی|جمع دو|\baverage\b/.test(s))return {intent:'numbers'};
  const choice=predict(s);
  return {intent:choice==='chat'||/بنویس|تحلیل|خلاصه|توضیح|\b(write|describe|summarize|analyze)\b/.test(s)?'chat':'clarify',suggestion:choice}
 }
 // A classifier may suggest a guide or a conversational reply, never run a tool.
 const spoken=typeof module!=='undefined'?require('./spoken.js'):text=>typeof AzadSpoken==='function'?AzadSpoken(text):null;
 const evidence={
  mic:/میکروف[و]?ن|ضبط|رکورد|ویس/,
  frame:/قاب|عمودی|افقی|مربع|استوری|ابعاد|بریده|برش|کناره|گوشه|نسبت تصویر/,
  export:/دانلود|پس زمینه|صفحه|برنامه دیگه|بخش|قسمت|دقیقه|تیکه|تکه|تقسیم|گوشی|ضبط فیلم|خروجی فیلم/,
  pitch:/بم|زیرتر|زیر و بم|زیره|گام|پیچ صدا|نیم ?پرده|نازک/,
  happy:/ذوق|خوشحال|خبر.{0,12}(خوب|عالی)|حالم.{0,10}خوب|موفق|خوش گذشت|بال در/,
  tired:/خست|له شدم|جون ندارم|کوفته|انرژی ندارم/,
  listen:/دلخور|شنونده|شنیده بشم|حرفم|درد ?دل|دلم|ناراحت|کلافه|حالم|حرفام|تنهایی|خوب نیستم|غمگینم|گوش بده/,
  thanks:/ممنون|مرسی|دمت|لطف کردی|دستت|حال دادی|زحمت|کمکم کردی|راه افتاد/,
  bored:/حوصل|بیکاری|سرگرم|بازی|حواسم/,
  goodbye:/خدا|فعلا|شب|وقت خواب|بخواب|بعدا|می ?بینمت|برم دیگه/,
  captions:/زیر ?نویس|متن|نوشته|تران|کلم|حروف|شعر|جمله/,
  sync:/کوتاه ?تر|طولانی ?تر|زودتر|بیشتر|کمتر|ضرب|صحنه|ریتم|برش|زمان|مدت|تایم|طول|کات/,
  mix:/میکس|بیت|وکال|ساز|بی ?کلام|قاطی|ترکیب|روی (آهنگ|موزیک)/,
  tune:/فالش|کوک|وکال|نت|خوندن|خوندم/,
  gallery:/ذخیر|گالری|خصوصی|پروژه|قبلی|قبلا|نگه دار/,
  summary:/خلاص|چکیده|اصل|نکت|نکات|کوتاه|لب کلام/,
  compare:/مقایسه|فرق|اختلاف|یکی|دو تا|دوتا|دو متن|تفاوت/
 };
 function understand(s){
  if(!spoken||/نمی ?خواهم|نریز|نیار|نه ممنون|نساز|نکن(?!ه)|نذار|ننداز|(^| )نگو( |$)|انجام نده|نباش|حذف کن|شبیه|هویت|صدای خواننده|ایمیل|رمز عبور|خودکشی|خودمو بکشم|خوشحال نیستم|خوب نیست|خبر بد/.test(s))return null;
  if(/نخر|نزن|پاک نکن|دست نزن|نمی ?خواد|نمی ?شه خرید|قیمت میکروف|میکروف.{0,15}بخر/.test(s))return null;
  const label=spoken(s);
  if(/نمی ?خوام/.test(s)&&!(label==='frame'&&/بریده|برش بخوره|ببره/.test(s)))return null;
  if(label==='frame'&&!/وید[یئ]و|کلیپ|تصویر|فیلم|استوری|قاب|خروجی/.test(s))return null;
  if(label==='sync'&&!/ریتم|ضرب|صحنه|فیلم|تصویر|کلیپ|وید[یئ]و/.test(s))return null;
  return label&&evidence[label]?.test(s)?label:null
 }
 const help={
  mic:['microphone','همین پایین کنار کادر پیام، روی میکروفون بزن و اجازهٔ ضبط بده. برای تموم کردن ضبط، دوباره همون دکمه رو بزن.','اگه ضبط شروع نشد، مجوز میکروفون این سایت رو توی مرورگر و مجوز خود مرورگر رو توی تنظیمات گوشی بررسی کن. بعد از ضبط می‌ری بخش تنظیم صدا.'],
  frame:['video','توی فیلم‌ساز بخش «موزیک‌ویدیو» رو باز کن. از «قاب خروجی» برای استوری حالت عمودی و برای پست مربعی حالت مربع رو انتخاب کن.','اگه گوشه‌های فیلم بریده می‌شن، «جای تصویر» رو بذار روی «نمایش کامل بدون برش». ممکنه کنار تصویر حاشیه بیفته.'],
  pitch:['audio','فایل رو انتخاب کن و سرعت رو روی ۱ نگه دار. توی «تغییر زیر و بمی با حفظ زمان» عدد منفی صدا رو بم‌تر و عدد مثبت زیرتر می‌کنه.','اول با یه نیم‌پرده امتحان کن. این تنظیم روی کل فایل اثر می‌ذاره. اگه فقط صدای خواننده رو می‌خوای تغییر بدی، فایل آواز تنها رو بذار.'],
  export:['video','تا آخر ضبط همین صفحه رو باز نگه دار. برای فیلم طولانی تقریباً هر دقیقه یه فایل جدا ساخته می‌شه. روی «دانلود فیلم» هر بخش بزن تا ذخیره بشه.','اگه وسط ضبط از صفحه بری بیرون، ضبط متوقف می‌شه. بخش‌های آماده رو قبل از بستن صفحه دانلود کن.'],
  tune:['audio','اگه صدات یه جاهایی از نت خارج شده، اول صدای بدون ساز رو انتخاب کن. توی «کوک خوانندگی و میکس با آهنگ» کادر نت رو خالی بذار تا خودش نزدیک‌ترین نت رو پیدا کنه.','شدت کوک رو از کم شروع کن. یه بار گوش بده و اگه هنوز فالش بود، یه کم بیشترش کن.'],
  mix:['audio','صدای تنها رو بالا انتخاب کن، بعد توی «کوک خوانندگی و میکس با آهنگ» فایل بی‌کلام رو بذار. هر دو از اول با هم پخش می‌شن.','اگه فقط میکس می‌خوای، شدت کوک رو صفر کن. بلندی آهنگ رو جوری بگیر که صدات زیر ساز گم نشه. بعد «کوک و ساخت میکس» رو بزن.'],
  captions:['video','توی فیلم‌ساز آهنگت رو انتخاب کن. توی «موزیک‌ویدیو» متن ترانه رو خط‌به‌خط بنویس. آهنگ رو پخش کن و اول هر خط «ثبت زمان سطر» رو بزن.','اگه فایل LRC داری، «ورود متن» رو بزن. قبل از ضبط، جای نوشته رو توی پیش‌نمایش ببین.'],
  sync:['video','توی فیلم‌ساز، فهرست صحنه‌ها رو فعال کن و آهنگت رو بذار. حالا «هماهنگی با آهنگ» رو بزن تا مرز صحنه‌ها بره نزدیک ضرب‌ها.','اگه ضرب واضح نباشه، زمان صحنه‌ها متناسب با طول آهنگ تنظیم می‌شه. فیلم شخصی رو خودش برش نمی‌زنه.'],
  gallery:['projects','از پایین صفحه برو توی «گالری من» و با همون حساب قبلی وارد شو. فقط کارهایی که ذخیره کردی اونجا هستن.','اگه می‌خوای خروجی‌های بعدی هم برن تو گالریت، «ذخیرهٔ خودکار» رو روشن کن.'],
  summary:['chat','متنت رو بذار توی «پرسش از متن» و «خلاصهٔ سه‌جمله‌ای» رو بزن. برای هر متن تا سه جمله از خودش برات جدا می‌کنم.','اگه خواستی یه بخش رو دقیق‌تر ببینی، روی شمارهٔ جمله بزن.'],
  compare:['chat','توی «پرسش از متن» اولی رو بذار و با «متن دیگر» دومی رو اضافه کن. بعد یه سؤال مشترک از هر دو بپرس.','مثلاً بپرس «هزینهٔ بلیت چقدره؟». برای مقایسهٔ عددی، واحدها باید یکی باشن.']
 };
 // Compare two options within one conversation, without inventing weights.
 function decisionSession(){
  const criteria=['هزینه','زمان','کیفیت']
  const fmt=n=>n.toLocaleString('fa-IR',{maximumFractionDigits:2})
  const reply=(text,choices=[])=>({text,choices,small:'decision'})
  let pair,values,priority,pending,history,active
  function reset(){
   pair=null;values=new Map();priority=pending='';history=[];active=false
  }
  reset()
  function remember(){
   history.push({values:new Map(values),priority})
   if(history.length>20)history.shift()
  }
  function winner(key){
   const [a,b]=values.get(key)
   if(a===b)return -1
   return Number(key==='کیفیت'?a<b:a>b)
  }
  function numbers(key){
   const [a,b]=values.get(key)
   return key+(key==='کیفیت'?' از ۱۰':'')+' · '+pair[0]+' '+fmt(a)+'، '+pair[1]+' '+fmt(b)+(a===b?' (مساوی)':'')
  }
  function more(){
   return [...criteria.filter(k=>!values.has(k)),...(values.size?['جمع‌بندی','اصلاح عددها']:[])]
  }
  function prompt(key){
   pending=key;active=true
   return reply('اول «'+pair[0]+'»، بعد «'+pair[1]+'». '+(key==='کیفیت'?'به کیفیت هر کدوم از ۱۰ نمره بده.':'برای '+key+' دو عدد با یه واحد بگو.')+' مثلاً «۳ و ۵».')
  }
  function summary(){
   active=true;pending=''
   if(!values.size)return reply('هنوز عددی ندارم. اول چی رو مقایسه کنیم؟',criteria)
   const lines=[...values.keys()].map(numbers)
   const keys=[...values.keys()].filter(k=>winner(k)!==-1)
   const bySide=[0,1].map(i=>keys.filter(k=>winner(k)===i))
   const conflict=bySide.every(a=>a.length)
   const actions=['اصلاح عددها','تصمیم تازه']
   if(priority&&!values.has(priority))return prompt(priority)
   if(!keys.length)lines.push('با این عددها هر دو برابرن. معیار دیگه‌ای داری؟')
   else if(conflict){
    lines.push(...bySide.map((list,i)=>'«'+pair[i]+'» از نظر '+list.join(' و ')+' جلوتره.'))
    if(!priority||winner(priority)===-1){
     lines.push((priority?'از نظر '+priority+' مساوی‌ان. ':'')+'کدوم معیار برات مهم‌تره؟')
     pending='priority'
     return reply(lines.join('\n'),[...keys,'اصلاح عددها'])
    }
    lines.push('چون '+priority+' رو مهم‌تر دونستی، پیشنهاد من «'+pair[winner(priority)]+'»ه.')
   }else{
    const best=winner(keys[0])
    lines.push('با معیارهایی که گفتی «'+pair[best]+'» جلوتره. توی '+keys.join(' و ')+' بهتره'+(keys.length<values.size?' و توی بقیه مساویه.':'.'))
   }
   return reply(lines.join('\n'),[...criteria.filter(k=>!values.has(k)),...(conflict?['تغییر اولویت']:[]),...actions])
  }
  function turn(raw,starting){
   const s=clean(raw).replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/٫/g,'.')
    .replace(/[؟?!]+$/,'').replace(/^(?:(?:خب|حالا|داداش|راستی|نه)[ ،]+)+/,'').trim()
   const askPair=s.match(/^(?:بین |مقایسه کن بین )([آ-ی0-9 ]{1,32}?) (?:و|یا) ([آ-ی0-9 ]{1,32}?)(?: موندم| گیر کردم| مرددم| کدوم بهتره| کدومو انتخاب کنم)?$/)
    ||(starting&&s.match(/^([آ-ی0-9 ]{1,32}?) (?:و|یا) ([آ-ی0-9 ]{1,32}?)(?: موندم| گیر کردم)?$/))
   if(askPair&&!/^(?:دو گزینه|این دو|این دو تا|دو تا گزینه)$/.test(askPair[1])&&!/کدوم|کدام|چند|کجاست|بزرگتر|کمتر|بیشتر|فرق|تفاوت|مقایسه|بلندتر/.test(askPair[2])){
    const names=askPair.slice(1).map(n=>n.trim())
    if(names[0]===names[1])return {text:'این دو گزینه یکی‌ان. دو اسم متفاوت بگو.',small:'decide'}
    reset();pair=names;active=true
    return reply('بین «'+pair[0]+'» و «'+pair[1]+'»، چی برات مهم‌تره؟',criteria)
   }
   if(!pair)return null
   if(/^(تصمیم تازه|تصمیم جدید|پاک کردن تصمیم)$/.test(s)){
    reset();return {text:'باشه، تصمیم قبلی رو پاک کردم. حالا بین چه گزینه‌هایی موندی؟',small:'decide'}
   }
   if(/^(جمع ?بندی تصمیم|برگردیم به تصمیم|مرور تصمیم)$/.test(s))return summary()
   if(!active&&!/^(?:هزینه|زمان|کیفیت) (?:رو |را )?اشتباه گفتم/.test(s))return null
   active=true
   if(/^(جمع ?بندی|نتیجه|نتیجه چی شد|آخرش چی شد|بالاخره کدوم|کدوم بهتره|کدومو انتخاب کنم|چرا|دلیلش چیه|خب کدوم|تو چی میگی|تو بگو|پس کدوم بهتره)$/.test(s))return summary()
   if(s==='تغییر اولویت'||s==='اولویت'){
    pending='priority';return reply('کدوم برات مهم‌تره؟',criteria)
   }
   if(s==='اصلاح عددها'||s==='اشتباه گفتم'){
    pending='edit';return reply('کدوم عددها رو دوباره وارد می‌کنی؟',[...values.keys(),'برگرد یه مرحله'])
   }
   if(s==='برگرد یه مرحله'||s==='اصلاح رو لغو کن'){
    const old=history.pop()
    if(!old)return reply('تغییری برای برگشت ندارم.',more())
    values=old.values;priority=old.priority;return summary()
   }
   const pref=s.match(/^(هزینه|زمان|کیفیت) (?:برام )?مهم ?تره$/)||s.match(/^اولویت(?:م)? (هزینه|زمان|کیفیت)$/)
   if(pref||(pending==='priority'&&criteria.includes(s))){
    remember();priority=pref?pref[1]:s;return summary()
   }
   if(criteria.includes(s))return prompt(s)
   const input=s.replace(/^(?:اصلاح کن|اصلاح|اشتباه گفتم)[ ،:]+/,'').replace(/ (?:رو |را )?اشتباه گفتم/,'')
   const named=input.match(/^(هزینه|زمان|کیفیت)[ ،:]+(.+)$/)
   const key=named?named[1]:pending
   if(!criteria.includes(key))return null
   const numbersText=(named?named[2]:input).replace(/(\d)٬(?=\d{3}(?:٬| |$))/g,'$1')
   const digits=numbersText.match(/^(\d{1,12}(?:\.\d{1,2})?)\s*(?:و|،|,)\s*(\d{1,12}(?:\.\d{1,2})?)$/)
   if(!digits){
    if(/\d/.test(numbersText)&&!/[+*/=]/.test(numbersText)){
     pending=key;return reply('دو عدد نامنفی با حداکثر دو رقم اعشار و یه واحد بنویس، مثلاً «۳٫۵ و ۵».')
    }
    return null
   }
   const [a,b]=digits.slice(1).map(Number)
   if(key==='کیفیت'&&Math.max(a,b)>10){pending=key;return reply('نمره‌ها رو بین صفر تا ده بگو.')}
   const update=values.has(key)
   remember();values.set(key,[a,b]);pending=''
   if(update||priority){const r=summary();if(update)r.text='عددهای '+key+' رو اصلاح کردم.\n'+r.text;return r}
   if(a===b)return reply('از نظر '+key+' مساوی‌ان. چی رو بررسی کنیم؟',more())
   return reply('فقط از نظر '+key+'، «'+pair[winner(key)]+'» جلوتره. '+fmt(Math.abs(a-b))+(key==='کیفیت'?' امتیاز بیشتر گرفته.':' واحد کمتر می‌خواد.'),more())
  }
  return {turn,reset,pause(){active=false;pending=''}}
 }
 // This context belongs to a single open tab. It never writes to storage.
 function dialogue(){
  let name='',topic='',song='',step=0,last=null,pendingGuide=null;
  const decisions=decisionSession();
  const logic=(typeof module!=='undefined'?require('./relations.js'):AzadRelations).session();
  const counts=new Map();
  function pick(key,...lines){
   const n=counts.get(key)||0;
   counts.set(key,n+1);
   return lines[n%lines.length]
  }
  const guides={
   audio:['صداتو بدون ساز ضبط کن. بعد توی «ویرایش صدا» برو سراغ «کوک خوانندگی و میکس با آهنگ».','اگه نت‌ها رو نمی‌دونی، کادر نت رو خالی بذار. شدت کوک رو از کم شروع کن تا صدات طبیعی‌تر بمونه.','حالا آهنگ بی‌کلام رو اضافه کن و «کوک و ساخت میکس» رو بزن. بعدش می‌تونی همون صدا رو ببری توی فیلم‌ساز.'],
   video:['توی فیلم‌ساز «شروع بدون فایل مدل» رو بزن. اگه فیلم خودتو داری، توی بخش «موزیک‌ویدیو» انتخابش کن.','آهنگت رو از «موسیقی یا صدای خودم» انتخاب کن و «هماهنگی با آهنگ» رو بزن. صدای اصلی فیلم حذف می‌شه.','حالا قاب رو انتخاب کن، یه نگاه به پیش‌نمایش بنداز و «ضبط فیلم» رو بزن. تا آخر ضبط، صفحه رو باز نگه دار.'],
   music:['توی «ساخت موسیقی» حال‌وهوای آهنگت رو انتخاب کن. شاد می‌خوای یا آروم؟','مدت آهنگ رو مشخص کن. اگه فقط ساز می‌خوای، آوا رو بذار روی «بدون آوا».','«ساخت موسیقی روی دستگاه» رو بزن. بعد می‌تونی گوش بدی، فایل رو بگیری یا باهاش کلیپ بسازی.'],
   image:['برای یه منظره از «شروع بدون فایل مدل» شروع کن. مثلاً بنویس «غروب بارانی با جنگل».','زمان روز و آب‌وهوا رو تنظیم کن. اگه ترکیبش رو دوست نداری، «منظرهٔ تازه» رو بزن.','وقتی از نتیجه راضی بودی، «ذخیرهٔ PNG» رو بزن.'],
   chat:['یه متن یا فایل متنی بذار توی «پرسش از متن». بعد مثلاً بپرس «کنسرت کجاست؟»','برای سؤال بعدی لازم نیست اسم کنسرت رو تکرار کنی. بپرس «چه روزیه؟»','روی شمارهٔ جمله بزن تا ببینی جواب رو کجای متن پیدا کردم.']
  };
  function reset(){logic.reset();decisions.reset();name=topic=song='';step=0;last=pendingGuide=null;counts.clear()}
  function say(text,options=[],extra={}){
   if(!help[extra.skill]&&extra.skill!=='thanks'&&extra.small!=='thanks')pendingGuide=null;
   return last={text,options,...extra}
  }
  function songMood(title){
   song=title;
   topic='music';step=0;
   return say('برای «'+title+'» چه حالی تو ذهنت داری؟ شاد باشه یا آروم؟',[],{small:'mood',title,choices:['شاد','آروم','تو بگو']})
  }
  function answer(raw){
   if(raw.length>600)return null;
   const derived=logic.turn(raw);
   if(derived){decisions.pause();topic='';return say(derived.text,[],derived)}
   logic.interrupt();
   const decision=decisions.turn(raw,last?.small==='decide');
   if(decision){topic='';return say(decision.text,[],decision)}
   decisions.pause();
   const original=clean(raw).replace(/[\u064b-\u065fـ]/g,'').replace(/[؟?!.,،…؛\p{Extended_Pictographic}\uFE0F\u200d\p{Emoji_Modifier}]+/gu,' ').replace(/\s+/g,' ').trim();
   if(!original||!/[آ-ی]/.test(original))return null;
   // Collapse expressive spellings for matching.
   const casual=original.replace(/([آ-ی])\1{2,}/g,'$1').replace(/سلا+م+/g,'سلام');
   const informal=casual.match(/(?:^| )(داداش|رفیق|دادا|داش|داداشی|رفیقم)(?= |$)/)?.[1];
   const greeting=/^(?:سلام|درود|صبح ?بخیر|ظهر ?بخیر|عصر ?بخیر|شب ?بخیر)( |$)/.test(casual);
   let s=casual.replace(/^(?:(?:سلام|درود|داداش|دادا|داش|داداشی|رفیق|رفیقم|عزیزم|ببین|لطفا|خب|راستی|صبح ?بخیر|ظهر ?بخیر|عصر ?بخیر|شب ?بخیر)(?: |$))+/,'').replace(/ (داداش|دادا|داش|داداشی|رفیق|رفیقم|لطفا)$/,'').trim();
   s=s.replace(/^(?:میشه |می شه )?(?:بهم بگی |بهم بگو |بگو ببینم |بگو )/,'');
   if(!s&&casual==='خب'&&(pendingGuide||guides[topic]))s='بعدش';
   const who=informal?' '+informal:name?' '+name:'';
   // Short replies only apply to the immediately preceding question.
   const yes=/^(آره|اره|بله|آها|اوهوم|آره خب|آره چرا که نه|باشه|اوکی|حتما|صد درصد)$/.test(s);
   const no=/^(نه|نخیر|نه مرسی|نه ممنون|نه اصلا|فعلا نه)$/.test(s);
   const you=/^(تو|تو بگو|خودت بگو|تو شروع کن|تو چی|تو چی میگی|تو چی می گی|تو انتخاب کن|نظرت چیه|تو پیشنهاد بده)$/.test(s);
   const prev=last?.small;
   if(/^(?:گفتگوی تازه|گفتگوی جدید|همه چی رو فراموش کن|اسممو یادت بره)$/.test(s)){
    reset();return say('باشه، از اول شروع کنیم.',[],{clear:true})
   }
   const style=spoken?.(original);
   if((style==='vent'&&/نصیحت|گوش|شنونده|حرفم|حرفام|حرف بزنم|بشنو|قضاوت|خالی|درد ?دل|راه ?حل|توصیه|راهنمایی/.test(s))||/^(فقط گوش بده|فقط گوش کن|فقط شنونده باش)$/.test(s)){
    topic='';pendingGuide=null;
    return say('باشه'+who+'، گوش می‌دم. هر جا دوست داری شروع کن.',[],{small:'vent',skill:'listen',choices:['حرفم تموم شد','با هم راه حل پیدا کنیم']})
   }
   if(style==='repair'&&/اشتباه|نگرفتی|منظورم|حرفم|نپرسیدم|نفهمیدی|نخواستم|جواب سوال|بد فهمیدی/.test(s)){
    topic='';pendingGuide=null;
    return say('انگار بد فهمیدم. تکه‌ای که اشتباه گرفتم رو می‌گی؟',[],{small:'repair',skill:'repair'})
   }
   if(prev==='repair')s=s.replace(/^(نه |منظورم |می گم |میگم )+/,'');
   if(style==='advice'&&/راه ?حل|راهکار|گزینه|انتخاب|تصمیم|سبک سنگین|دو راه|دودل|دو دل|راه بهتر|بین دو کار|مرددم/.test(s)&&!/نمی ?خوام|نده|نکن/.test(s)){
    topic='';pendingGuide=null;
    return say('بیا با هم سبک‌سنگینش کنیم. بین چه گزینه‌هایی موندی؟ مثلاً «بین خرید و اجاره».',[],{small:'decide',skill:'advice'})
   }
   if(prev==='vent'&&/^(حرفم تموم شد|تموم شد|همین|همین بود|بسه|مرسی|تمومه)$/.test(s))return say('مرسی که برام گفتی'+who+'.',[],{choices:['با هم راه حل پیدا کنیم','موضوع رو عوض کن']});
   if(prev==='vent'&&!/[؟?]|خودکشی|خودمو بکشم|آسیب|بساز|بی ?خیال|موضوع رو عوض کن|راهنمایی|کمکم کن|می ?خوام بمیرم|بیشتر بگو/.test(raw)){
    const line=/قطع کرد|نذاشت.+حرف|گوش نداد/.test(s)?'انگار فقط می‌خواستی حرفت رو تا آخر بشنوه.':/قول داد|زیر قول/.test(s)?'روی قولش حساب کرده بودی، آره؟':pick('listening','گوشم با توئه'+who+'.','اگه هنوز حرفی مونده، بگو.','عجله‌ای نیست. هرقدر دوست داری بگو.');
    return say(line,[],{small:'vent',choices:['حرفم تموم شد','با هم راه حل پیدا کنیم']})
   }
   if(/^(صدامو درست کن|صدای منو درست کن|صدامو بهتر کن|صدام مشکل داره|صدا رو درست کن)$/.test(s)){
    return say('کجای صدا رو می‌خوای عوض کنیم؟',[],{choices:['فالش می‌خونم','صدامو بم کن','وکالمو میکس کن']})
   }

   if(/^(موضوع رو عوض کن|یه چیز دیگه بگو|بیا از یه چیز دیگه حرف بزنیم|بحثو عوض کن|بحث رو عوض کن)$/.test(s)){
    pendingGuide=null;topic='';step=0;
    return say('باشه، عوضش کنیم. الان بیشتر دلت یه جای شلوغ می‌خواد یا یه گوشهٔ دنج؟',[],{small:'escape',choices:['یه جای شلوغ','یه گوشه دنج']})
   }
   if(prev==='escape'&&/^(یه جای شلوغ|شلوغ|یه گوشه دنج|دنج)$/.test(s))
    return say(s.includes('شلوغ')?'پس بریم وسط شلوغی! کنسرت یا بازار شب؟':'مثلاً یه کلبه وسط جنگل؟ یا لب دریا؟',[],{small:'place'});
   if(prev==='how'&&(yes||no))return no?say('چی شده'+who+'؟ اگه دلت خواست بگو.',[],{small:'listen'}):say('چه خوب'+who+'! امروز چه خبر؟',[],{small:'news'});
   if(prev==='news'&&you)return say('من که همین‌جام پای گپ با تو 😄 یه سؤال بپرسم؟',[],{small:'ask',choices:['بپرس','نه مرسی']});
   if(prev==='ask'&&(no||yes||s==='بپرس')){
    if(no)return say('باشه، هر چی خودت دوست داری بگو.');
    s='یه سوال بپرس'
   }
   if(prev==='chat'&&/^(من|خودم|من بگم|من شروع کنم)$/.test(s))return say('بگو'+who+'، گوشم با توئه.');
   if((prev==='chat'||prev==='place')&&you)
    return prev==='chat'?say('اگه همین الان می‌تونستی بری یه جا، کجا می‌رفتی؟',[],{small:'place',choices:['لب دریا','جنگل','کوه']}):say('من می‌گم لب دریا، دم غروب. تو چایی میاری یا آهنگ می‌ذاری؟',[],{small:'beach'});
   if(prev==='place'){
    if(/^(دریا|کنار دریا|لب دریا|شمال|ساحل|می رفتم شمال|میرفتم شمال)$/.test(s))
     return say('لب دریا، صدای موج... چایی داغ یا یه آهنگ توی گوش؟',[],{small:'beach',choices:['چایی','آهنگ','هر دو']});
    if(/^(جنگل|کلبه|کوه|کوهستان|وسط جنگل|دشت)$/.test(s))
     return say('چه انتخابی! اونجا ترجیح می‌دی تنها باشی یا با رفیقات؟',[],{small:'company',choices:['تنها','با رفیقام']});
    if(/^(کنسرت|بازار شب)$/.test(s))return say(s==='کنسرت'?'اگه انتخاب خواننده با تو باشه، کی رو می‌ذاری رو صحنه؟':'اول می‌ری سراغ خوراکیا یا یه دور می‌زنی؟')
   }
   if(prev==='company'&&/^(تنها|تنهایی|خودم تنها|با رفیقام|با دوستام)$/.test(s))
    return say(s.includes('تنها')?'گاهی آدم فقط دلش می‌خواد یه کم با خودش خلوت کنه.':'اون رفیقی که همیشه آهنگ می‌ذاره کیه؟ خودتی؟',[],{small:s.includes('تنها')?'quiet':'dj'});
   if(prev==='dj'&&(yes||no))return say(yes?'پس پلی‌لیست دست خودته 😄 اولین آهنگ چیه؟':'پس تو فقط سفارش آهنگ می‌دی 😄 چی سفارش می‌دی؟',[],{small:'track'});
   if(prev==='beach'&&/^(چای|چایی|چایی داغ|آهنگ|موزیک|هر دو|هردو|هر دوتاش|جفتش|جفتشون|هر دوش|هردوش|هردوتاش)$/.test(s)){
    if(s.startsWith('چای'))return say('اونم چایی آتیشی کنار موج‌ها... می‌چسبه!');
    return say(/دو|جفت/.test(s)?'چایی و آهنگ با هم، چه بهتر! چی پخش کنیم؟':'خب دی‌جی، چه آهنگی بذاریم؟',[],{small:'track'})
   }
   if((prev==='title'||prev==='track')&&(you||/^(نمی دونم|نمیدونم|نظری ندارم)$/.test(s))){
    const title=pick('title','یه فنجون بارون','تا خود صبح','سمت دریا');
    return say('برای اسم آهنگ، «'+title+'» چطوره؟',[],{small:'suggest',title,choices:['آره','یه اسم دیگه']})
   }
   if(prev==='suggest'&&/^(نه مرسی|نه ممنون|فعلا نه)$/.test(s))return say('باشه، فعلاً بی‌خیالش.');
   if(prev==='suggest'&&(no||s==='یه اسم دیگه'||s==='یکی دیگه')){
    const title=pick('title','یه فنجون بارون','تا خود صبح','سمت دریا');
    return say('پس «'+title+'» چطور؟',[],{small:'suggest',title,choices:['آره','یه اسم دیگه']})
   }
   if(prev==='suggest'&&(yes||s==='خوبه'||s==='عالیه'))return songMood(last.title);
   if(prev==='mood'&&you)s='آروم';
   if(prev==='title'&&no)return say('باشه، ولش کنیم.');
   if(prev==='mood'&&no)return say('باشه، خودت بگو چه حسی تو ذهنت بود؟');
   if(!s&&casual==='خب')return say(pick('prompt','خب، بگو ببینم چی تو ذهنته؟','گوشم با توئه، بگو.'));
   if(/^(اسمم چیه|اسم من چیه|یادته اسمم چیه|من کیم|اسممو یادته|اسمم چی بود|اسم من چی بود)$/.test(s))return say(name?'گفتی '+name+' صدات کنم.':'هنوز بهم نگفتی چی صدات کنم. دوست داری چی صدات کنم؟');
   const intro=s.match(/^(?:اسمم|اسم من|منو صدا کن) ([آ-ی]+(?: [آ-ی]+){0,2}?)(?: هست| است| هستش)?$/);
   const call=s.match(/^منو ([آ-ی]+(?: [آ-ی]+){0,2}) صدا (?:کن|بزن)$/);
   if((call||intro)&&!/(چیه|چی بود|یادته|بلدی|میدونی|می دونی|نیست|نکن|نگو|رو |بگو|عوض)/.test(s)){
    name=(call||intro)[1].slice(0,35);
    // Drop a colloquial copula only on unambiguous forms. Keep names like ستاره intact.
    if(intro&&!/ (هست|است|هستش)$/.test(s)&&!s.startsWith('منو'))name=name.replace(/(^| )(محمد|حسین|رضا|علی|مریم|امیر|حسن|سعید|زهرا|محسن|آرش|مهدی|سارا)ه$/,'$1$2');
    return say('حله '+name+'! از این به بعد همین‌جوری صدات می‌کنم.')
   }
   if(/^(?:بازم |یه کم |یکم )?(?:باهام |با من |به زبان )?(?:محاوره ای|خودمونی|خودمانی|صمیمی|راحت) ?(?:تر )?(?:باهام |با من )?(?:صحبت کن|حرف بزن|حرف بزنه|باش|جواب بده)(?: باهام)?$|^(?:اینقدر |انقدر |اینقد )?رسمی حرف نزن$/.test(s)){
    return say(pick('style','حله'+who+'، خودمونیم دیگه 😄','چشم، بی‌خیال تعارف!','باشه، راحتِ راحت.'))
   }
   if(/^(اسمت چیه|کی هستی|تو کی هستی|تو کی ای|تو کیی|خودتو معرفی کن)$/.test(s))return say('من دستیار آزاداندیشانم'+(name?'، '+name+'!':'.'));
   const hello=greeting?'سلام'+who+'! ':'';
   if(/^(خوبی|چطوری|چطورا|حالت چطوره|حالت خوبه|خوبی چه خبر|چه خبر خوبی|خوبی خوشی|تو خوبی|خوبی تو|تو چطوری|خوبی چطوری|چطوری خوبی|رو به راهی|روبراهی)$/.test(s))
    return say(hello+pick('how','مرسی، تو چطوری؟ 😄','دمت گرم که پرسیدی! تو چه خبر؟','مرسی'+(greeting?'':who)+'، همه‌چی روبه‌راهه؟'),[],{small:'how'});
   if(/^(چه خبر|چخبر|چه خبرا|چخبرا|چه خبرها|خبرا چیه|چه خبر ازت|چیکارا می ?کنی|چیکار می ?کنی|چه می ?کنی|چی کار می ?کنی)$/.test(s))
    return say(hello+pick('news','خبر خاصی نیست'+(greeting?'':who)+'، تو چه خبرا؟','از تو چه پنهون، منتظرم ببینم تو چی تعریف می‌کنی 😄','تو بگو، این روزا سرت به چی گرمه؟'),[],{small:'news'});
   if(/^(هیچی|هیچ خبری نیست|خبری نیست|هیچی سلامتی|سلامتی|مثل همیشه|سلامتی تو|همون همیشگی)$/.test(s))
    return say(pick('quiet','سلامتی خودت'+who+'!','گاهی همین که خبری نیست خودش خوبه.','پس امروز آروم گذشته. خوش گذشت؟'));
   if(/^(گپ بزنیم|بیا گپ بزنیم|بیا حرف بزنیم|یه کم گپ بزنیم|حرف بزن|با من حرف بزن|می ?خوام باهات حرف بزنم|بیا یکم حرف بزنیم|بیا یکم گپ بزنیم|حرف بزنیم|باهام حرف بزن)$/.test(s))
    return say(pick('chat','پایه‌م'+who+'! امروزت چطور گذشت؟','بزن بریم. این روزا چی بیشتر تو فکرته؟','بیا گپ بزنیم. دلت می‌خواد تو شروع کنی یا من؟'),[],{small:'chat',choices:['تو بگو','من شروع کنم']});
   if(/^(خوب بود|عالی بود|خیلی خوب بود|خوش گذشت|عالی گذشت)$/.test(s))return say('ایول! چی بیشتر از همه بهت چسبید؟');
   if(/^(بد نبود|بد نیستم|ای بدک نیست|ای بد نیستم|بدک نیستم|می ?گذره|یه جوری می ?گذره)$/.test(s))return say('همین «بد نیستم» خودش کلی حرف داره. دلت می‌خواد بگی؟',[],{small:'listen'});
   if(/^(خوبم|منم خوبم|من خوبم|خوبم تو خوبی|عالی ام|عالیم|منم عالیم|مرسی خوبم|خوبم مرسی|خوبم ممنون|خوبم خداروشکر|خداروشکر خوبم|خوبم تو|خوبم تو چطوری)$/.test(s))
    return say(pick('fine','خدا رو شکر'+who+'!','چه خوب! امروزت چطور گذشت؟','خوشحالم که خوبی 😄'));
   if(/^(چه باحال|باحالی|چقدر باحالی|خیلی باحالی|عجب|باحال بود|باریکلا|آفرین)$/.test(s))return say(pick('nice','ایول، پس خوب شد 😄','دمت گرم'+who+'!'));
   if(/^(خسته نباشی|خسته نباشید)$/.test(s))return say('سلامت باشی'+who+'، تو هم خسته نباشی!');
   if(/^(صبح|ظهر|عصر|شب) ?بخیر/.test(original)&&!s)return say(original.startsWith('شب')?'شبت آروم'+who+' 🌙':original.split('بخیر')[0].trim()+'ت بخیر'+who+'!');
   if(greeting&&!s)return say(pick('hi','سلام'+who+'! چه خبرا؟','به‌به، سلام'+who+' 😄','سلام! خوبی؟'));
   if(!s&&informal)return say(pick('call','جانم'+who+'؟','بگو، گوشم با توئه.','ها'+who+'، چی شده؟'));
   if(/^(می تونم یه چیزی بپرسم|میتونم یه چیزی بپرسم|یه چیزی بگم|یه چیزی بپرسم|میشه یه چیزی بگم|یه سوال دارم|یه سؤال دارم|هستی|کجایی|بیداری)$/.test(s))
    return say(pick('here','آره'+who+'، بگو.','گوشم با توئه.','بپرس، ببینم چیه.'));
   if(/^(خیلی |امروز |یه کم |یکم )?(دلم گرفته|حالم خوب نیست|خوب نیستم|ناراحتم|خستم|خسته ام|خسته شدم|حوصله ندارم|حوصله شو ندارم|روز بدی بود|بد بود|افتضاح بود|خوب نبود|داغونم|کلافه ام|حالم بده)$/.test(s))
    return say(/خست/.test(s)?'خسته نباشی'+who+'. امروز خیلی بهت فشار اومد؟':'اگه دلت می‌خواد بگی چی شده، گوش می‌دم'+who+'.',[],{small:'listen'});
   if(/^(حوصلم سر رفته|حوصله م سر رفته|حوصله ام سر رفته|حوصلم سر رفت|حواسمو پرت کن|سرگرمم کن|بیا بازی کنیم)$/.test(s))
    return say('بیا یه بازی کنیم. من می‌گم «بارون»، تو اولین کلمه‌ای که اومد تو ذهنت رو بگو.',[],{game:true});
   if(/^(بریم|بزن بریم|بریم بعدی|اوکی|باشه|ادامه بده)$/.test(s)&&last?.small==='chat')return say('خب، اگه امشب فقط یه آهنگ می‌تونستی گوش بدی، کدومو می‌ذاشتی؟');
   if(/^(بی ?خیال|ولش کن|نمی ?خوام بگم|حوصله ندارم بگم|نمی ?خوام حرف بزنم|هیچی ولش کن)$/.test(s))return say('باشه'+who+'، هر وقت خودت خواستی.');
   if(last?.small==='listen'&&/^(آره|اره|باشه|بگم|آره خیلی|خیلی|درد دل کنیم|می ?خوام باهات درد دل کنم)$/.test(s))
    return say('از هر جا راحتی شروع کن. چی شد؟',[],{small:'listen'});
   if(last?.small==='listen'&&/^(نه|نخیر|نه مرسی|نه ممنون)$/.test(s))return say('باشه، اصرار نمی‌کنم.');
   if(last?.small==='listen'&&/کارم|سر کار|فشار کاری|کار زیاد|کلی کار/.test(s)&&!/بساز|حساب کن/.test(s))return say('انگار کار حسابی خسته‌ت کرده. بیشتر حجم کار اذیتت کرد یا اتفاقی افتاد؟');
   if(/^(مرسی|ممنون|ممنونم|دمت گرم|دمتم گرم|دم شما گرم|دمتون گرم|دمتگرم|خیلی ممنون|عالیه|دستت درد نکنه|ممنون ازت|دمت گرم خیلی خوب بود|ایول|عشقی|عشقی به مولا|نوکرتم|چاکرم|قربونت|مرسی ازت|عالی بودی|دمت گرم عالی بود)$/.test(s))
    return say(pick('thanks','فدات'+who+' ❤️','دمت گرم خودت!','قابلی نداشت'+who+'!'),[],{small:'thanks'});
   if(/^(فعلا|خداحافظ|خدانگهدار|تا بعد|شب خوش|بای|خدافظ|فعلا خدافظ)$/.test(s))return say('فعلاً'+who+'، مراقب خودت باش!');
   if(last?.game&&!yes&&!no&&/^[آ-ی]{2,18}$/.test(s))
    return say('«بارون» و «'+s+'»... اگه این دو تا توی یه ترانه بودن، شاد می‌خوندیش یا غمگین؟');
   if(/^(چی بلدی|چیکارا بلدی|چیا بلدی|چه کارا بلدی|چیکار بلدی|چیکار می ?تونی بکنی|چه کارایی بلدی|چه کار(?:هایی|ایی|ا) می ?تونی انجام بدی|چیکارایی می ?تونی انجام بدی|چه کارایی ازت برمیاد|چه قابلیت هایی داری|چه امکاناتی داری|چه کارایی می ?تونی بکنی|کمکم می ?کنی|راهنمایی کن|از کجا شروع کنم)$/.test(s))return say('اگه صداتو ضبط کردی، می‌تونیم کوکش کنیم. اگه آهنگ داری، می‌تونیم براش کلیپ بسازیم. از کدوم شروع کنیم؟',['audio','video','chat']);
   if(/^(یه چیزی بگو|حرف بزنیم دیگه|یه سوال بپرس|یه سؤال بپرس|یه سوال ازم بپرس|یه سوال از من بپرس)$/.test(s)){
    return say('اگه قرار بود برای امروزت یه آهنگ بسازی، اسمش رو چی می‌ذاشتی؟',[],{small:'title',choices:['تو پیشنهاد بده']})
   }
   if(/^(یادته اسم آهنگ چی بود|اسم آهنگ چی بود|اسمش چی بود|اسم آهنگم چی بود)$/.test(s))
    return say(song?'«'+song+'» بود.':'هنوز اسمی انتخاب نکردیم.');
   if(['title','track','suggest'].includes(prev)&&s.length<60&&!yes&&!no&&!/[؟?]|بساز|نکن|نساز|می ?خوام|چطور|چجور|ادامه بده|بعدش|حساب کن|بکش|بگو|سرچ|چرا|کجا|خلاصه|بنویس/.test(raw)){
    const title=s.replace(/^(اسمش رو |اسمشو |اسمش باشه )?(می ?ذاشتم )?/,'').trim();
    if(/^[آ-ی]+(?: [آ-ی]+){0,6}$/.test(title))return songMood(title)
   }
   if(pendingGuide&&/^(خب|بعدی|ادامه بده|بعدش|بعدش چی|حالا چی|بعد چی|بیشتر بگو|حالا چیکار کنم)$/.test(s||casual)){
    const [mode,,more]=pendingGuide;pendingGuide=null;
    return say(more,[mode],{guide:last?.skill})
   }
   const learned=understand(original);
   if(learned){
    const tag={skill:learned};
    if(help[learned]){
     const [mode,line]=help[learned];
     pendingGuide=help[learned];topic='';step=0;
     return say(line,[mode],{...tag,choices:['بیشتر بگو']})
    }
    if(learned==='happy')return say(pick('happy','ایول'+who+'! چی شده؟ تعریف کن 😄','چه خبر خوبی! بگو چی شد که این‌قدر ذوق کردی؟'),[],tag);
    if(learned==='listen')return say('اگه دوست داری، از همون جایی بگو که بیشتر اذیتت کرد. گوش می‌دم'+who+'.',[],{...tag,small:'listen'});
    if(learned==='tired')return say('خسته نباشی'+who+'. امروز چی این‌قدر خسته‌ت کرد؟',[],{...tag,small:'listen'});
    if(learned==='bored')return say('بیا یه بازی کنیم. من می‌گم «بارون». اولین چیزی که به ذهنت رسید چی بود؟',[],{...tag,game:true});
    if(learned==='thanks')return say(pick('thanks2','قربونت'+who+'، خوشحالم به کارت اومد!','دمت گرم خودت ❤️'),[],tag);
    if(learned==='goodbye')return say(/شب|خواب/.test(s)?'شبت آروم'+who+' 🌙':'فعلاً'+who+'، به خودت برس!',[],tag)
   }
   if(guides[topic]&&/^(متوجه نشدم|نفهمیدم|نشد|پیداش نکردم|کجاست|کجاس|از کجا برم|پیدا نمی ?کنم|گیر کردم)$/.test(s))
    return say('روی دکمهٔ زیر همین پیام بزن. '+guides[topic][step],[topic]);
   if(/^(دوباره بگو|چی گفتی|یه بار دیگه بگو)$/.test(s)&&last)return last;
   if(/^(بعدش|بعدش چی|بعد چی|حالا چی|ادامه بده|بریم بعدی|بعدی|قدم بعدی|خب بعدش|دیگه چی|حالا چیکار کنم|بعدش چیکار کنم)$/.test(s)){
    if(!guides[topic])return say('کجای حرفمون بودیم؟ یه اشاره کن یادم بیاد.');
    if(step+1>=guides[topic].length)return say('تا آخرش رفتیم. اگه جایی گیر کردی، بگو کدوم قسمت بود.',[topic]);
    return say(guides[topic][++step],[topic])
   }
   if(/^(شاد|آروم|آرام|غمگین|غمگین باشه|شاد باشه|غمگین می خوام|شاد می خوام)$/.test(s)){
    topic='music';step=1;
    const bright=s.includes('شاد');
    const title=topic==='music'?song:'';
    const lead=title?'پس «'+title+'» رو '+(bright?'شاد می‌گیریم! ':'آروم می‌گیریم. '):bright?'باشه، شادش کنیم. ':'باشه، بریم سراغ یه آهنگ آروم. ';
    return say(lead+guides.music[1],['music'],{mood:bright?'day':'dusk',title})
   }
   if(no&&guides[topic]){topic='';step=0;return say('باشه، فعلاً بی‌خیالش.')}
   if((yes||/^(بریم|بزن بریم|بریم سراغش)$/.test(s))&&guides[topic])return say('بزن بریم! دکمهٔ پایین رو بزن تا همون بخش باز بشه.',[topic]);
   if(/نساز|نمی ?خوام|نکن|نمی ?خوامش|نمی ?خوام بسازی/.test(s))return null;
   const how=/آموزش|چگونه|چجوری|چطوری|چطور|چه جوری|چی کار کنم|چیکار کنم|راهنما|یادم بده|میشه بگی|از کجا|کمکم کن|می ?خوام|بلد نیستم|کمک می ?کنی/.test(s);
   if(how||/^(صدا|کوک صدا|کلیپ|آهنگ|فیلم|ساخت آهنگ|ساخت کلیپ)$/.test(s)){
    const kind=/کلیپ|فیلم|وید[یئ]و/.test(s)?'video':/کوک|صدا|صدای|صدام|صدامو|میکس|وکال|بخونم/.test(s)?'audio':/آهنگ|موزیک|ملودی|موسیقی/.test(s)?'music':/منظره|عکس|تصویر/.test(s)?'image':/از متن|خلاصه|مقایسه متن/.test(s)?'chat':'';
    if(kind&&!/هویت|صدای خواننده|صدای یکی دیگه|شبیه صدای|تقلید|متن آهنگ|ترانه بنویس/.test(s)){
     pendingGuide=null;topic=kind;step=0;
     return say(guides[kind][0],[kind])
    }
   }
   last=null;return null
  }
  function missed(){
   return say(pick('miss','این تیکه رو نگرفتم. یه جور دیگه می‌گی؟','یه کم بیشتر برام بگو، منظورت چی بود؟','فکر کنم درست نفهمیدم. یه مثال می‌زنی؟'))
  }
  return {answer,reset,missed,interrupt(){logic.interrupt();decisions.pause();last=pendingGuide=null}}
 }
 return {route,count,dialogue,understand}
})();
if(typeof module!=='undefined')module.exports=StudioAssistant;
