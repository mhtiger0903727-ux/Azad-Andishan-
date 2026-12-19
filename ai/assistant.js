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
 // This context belongs to a single open tab. It never writes to storage.
 function dialogue(){
  let name='',topic='',step=0,turn=0,last=null;
  const guides={
   audio:['صداتو بدون ساز ضبط کن. بعد توی «ویرایش صدا» برو سراغ «کوک خوانندگی و میکس با آهنگ».','اگه نت‌ها رو نمی‌دونی، کادر نت رو خالی بذار. شدت کوک رو از کم شروع کن تا صدات طبیعی‌تر بمونه.','حالا آهنگ بی‌کلام رو اضافه کن و «کوک و ساخت میکس» رو بزن. بعدش می‌تونی همون صدا رو ببری توی فیلم‌ساز.'],
   video:['توی فیلم‌ساز «شروع بدون فایل مدل» رو بزن. اگه فیلم خودتو داری، توی بخش «موزیک‌ویدیو» انتخابش کن.','آهنگت رو از «موسیقی یا صدای خودم» انتخاب کن و «هماهنگی با آهنگ» رو بزن. صدای اصلی فیلم حذف می‌شه.','حالا قاب رو انتخاب کن، یه نگاه به پیش‌نمایش بنداز و «ضبط فیلم» رو بزن. تا آخر ضبط، صفحه رو باز نگه دار.'],
   music:['توی «ساخت موسیقی» حال‌وهوای آهنگت رو انتخاب کن. شاد می‌خوای یا آروم؟','مدت آهنگ رو مشخص کن. اگه فقط ساز می‌خوای، آوا رو بذار روی «بدون آوا».','«ساخت موسیقی روی دستگاه» رو بزن. بعد می‌تونی گوش بدی، فایل رو بگیری یا باهاش کلیپ بسازی.'],
   image:['برای یه منظره از «شروع بدون فایل مدل» شروع کن. مثلاً بنویس «غروب بارانی با جنگل».','زمان روز و آب‌وهوا رو تنظیم کن. اگه ترکیبش رو دوست نداری، «منظرهٔ تازه» رو بزن.','وقتی از نتیجه راضی بودی، «ذخیرهٔ PNG» رو بزن.'],
   chat:['یه متن یا فایل متنی بذار توی «پرسش از متن». بعد مثلاً بپرس «کنسرت کجاست؟»','برای سؤال بعدی لازم نیست اسم کنسرت رو تکرار کنی. بپرس «چه روزیه؟»','روی شمارهٔ جمله بزن تا ببینی جواب رو کجای متن پیدا کردم.']
  };
  function reset(){name=topic='';turn=step=0;last=null}
  function say(text,options=[],extra={}){return last={text,options,...extra}}
  function answer(raw){
   let s=clean(raw).replace(/[\u064b-\u065fـ]/g,'').replace(/[؟?!.,،…؛🙂😊😀😃❤️🙏👋]+/gu,' ').replace(/\s+/g,' ').trim();
   if(!s||s.length>600||!/[آ-ی]/.test(s))return null;
   const informal=/(^| )(داداش|رفیق|دادا)( |$)/.test(s);
   const greeting=/^(?:سلام+|درود|سلا+م+|صبح بخیر|عصر بخیر|شب بخیر)( |$)/.test(s);
   s=s.replace(/^(?:(?:سلا+م+|درود|داداش|دادا|رفیق|عزیزم|ببین|لطفا|خب|راستی|صبح بخیر|عصر بخیر|شب بخیر)(?: |$))+/,'').replace(/ (داداش|رفیق|دادا|لطفا)$/,'').trim();
   s=s.replace(/^(?:میشه |می شه )?(?:بهم بگی |بهم بگو |بگو ببینم |بگو )/,'');
   const who=name?' '+name:informal?' داداش':'';
   if(/^(گفتگوی تازه|گفتگوی جدید|همه چی رو فراموش کن|اسممو یادت بره)$/.test(s)){reset();return say('باشه، از اول شروع کنیم.',[],{clear:true})}
   if(/^(اسمم چیه|اسم من چیه|یادته اسمم چیه|من کیم|اسممو یادته|اسمم چی بود|اسم من چی بود)$/.test(s))return say(name?'گفتی '+name+' صدات کنم.':'هنوز بهم نگفتی چی صدات کنم. دوست داری چی صدات کنم؟');
   const intro=s.match(/^(?:اسمم|اسم من|منو صدا کن) ([آ-ی]+(?: [آ-ی]+){0,2}?)(?: هست| است| هستش)?$/);
   const call=s.match(/^منو ([آ-ی]+(?: [آ-ی]+){0,2}) صدا (?:کن|بزن)$/);
   if((call||intro)&&!/(چیه|چی بود|یادته|بلدی|میدونی|می دونی|نیست|نکن|نگو|رو |بگو|عوض)/.test(s)){
    name=(call||intro)[1].slice(0,35);
    // Drop a colloquial copula only on unambiguous forms. Keep names like ستاره intact.
    if(intro&&!/ (هست|است|هستش)$/.test(s)&&!s.startsWith('منو'))name=name.replace(/(^| )(محمد|حسین|رضا|علی|مریم|امیر|حسن|سعید|زهرا|محسن|آرش|مهدی|سارا)ه$/,'$1$2');
    return say('خوشبختم '+name+'! توی همین گفت‌وگو این‌طوری صدات می‌کنم.')
   }
   if(/^(محاوره ای|خودمونی|صمیمی) (تر )?(صحبت کن|حرف بزن|حرف بزن باهام)$|^(باهام |با من )?(خودمونی|محاوره ای) (حرف بزن|صحبت کن)$/.test(s))
    return say('حتماً'+who+'، خودمونی حرف می‌زنیم. چی تو ذهنته؟');
   if(/^(خودمونی|محاوره ای|خودمانی|راحت|صمیمی)( تر)? (حرف بزن|باش|جواب بده)$/.test(s))return say('چشم'+who+'، راحت حرف می‌زنیم. چی تو ذهنته؟');
   if(/^(اسمت چیه|کی هستی|تو کی هستی|تو کی ای|تو کیی|خودتو معرفی کن)$/.test(s))return say('من دستیار آزاداندیشانم. می‌تونم توی ساخت آهنگ و کلیپ راهنماییت کنم، حساب‌وکتاب کنم یا از روی متنت جواب بدم.');
   if(/^(خوبی|چطوری|حالت چطوره|حالت خوبه|خوبی چه خبر)$/.test(s))return say((greeting?'سلام'+who+'! ':'')+'مرسی که پرسیدی. من آماده‌م، تو چطوری؟');
   if(/^منم? (خوبم|عالیم)$/.test(s))return say('خوشحالم که خوبی'+who+'! امروز چه خبر؟');
   if(/^(گپ بزنیم|بیا گپ بزنیم|بیا حرف بزنیم|یه کم گپ بزنیم|حرف بزن|با من حرف بزن|می ?خوام باهات حرف بزنم)$/.test(s))return say('حتماً'+who+'. امروزت چطور گذشت؟');
   if(/^(به زبان )?(محاوره ای|خودمونی) (با من |باهام )?حرف بزن$/.test(s))return say('چشم'+who+'، خودمونی حرف می‌زنیم. از چی شروع کنیم؟');
   if(/^(خوب بود|عالی بود|بد نبود|خیلی خوب بود)$/.test(s))return say('چه خوب! کجای روزت بیشتر بهت چسبید؟');
   if(/^(روز بدی بود|بد بود|افتضاح بود|خوب نبود)$/.test(s))return say('متأسفم که سخت گذشت. می‌خوای بگی چی پیش اومد؟');
   if((greeting||informal)&&!s||/^(خوبی|چطوری|حالت چطوره|چه خبر|خوبی چه خبر|حالت خوبه|خسته نباشی)$/.test(s)){
    return say((greeting?'سلام'+who+'! ':'')+['خوش اومدی! امروز چطوری؟','من آماده‌م'+who+'، تو چه خبر؟','بگو ببینم امروز چی تو ذهنته؟'][turn++%3])
   }
   if(/^(خوبم|منم خوبم|عالی ام|عالیم|مرسی خوبم|خوبم مرسی|بد نیستم|خداروشکر خوبم)$/.test(s))return say('چه خوب'+who+'! دوست داری یه کم گپ بزنیم یا با هم چیزی بسازیم؟');
   if(/^(دلم گرفته|حالم خوب نیست|خوب نیستم|ناراحتم|خیلی خسته ام|خستم|خسته ام|حوصله ندارم|حوصلم سر رفته|حوصله م سر رفته)$/.test(s)){
    topic='mood';return say('می‌خوای بگی چی شده یا ترجیح می‌دی یه کم حواست رو پرت کنیم؟')
   }
   if(topic==='mood'&&/حرف بزنیم|بگم|درد دل/.test(s))return say('گوش می‌دم'+who+'. از هر جایی که راحتی شروع کن.');
   if(topic==='mood'&&/حواس|سرگرم|بازی/.test(s))return say('بیا با یه کلمه بازی کنیم. من می‌گم «بارون». تو اولین کلمه‌ای که به ذهنت میاد رو بگو.',[],{game:true});
   if(last?.game&&/^[آ-ی]{2,18}$/.test(s)){
    topic='';return say('پس دو تا کلمه داریم، «بارون» و «'+s+'». اگه اینا اسم یه آهنگ بودن، شاد می‌خوندیش یا غمگین؟')
   }
   if(/^(مرسی|ممنون|ممنونم|دمت گرم|دمت گرم داداش|خیلی ممنون|عالیه|دستت درد نکنه|ممنون ازت|دمت گرم خیلی خوب بود)$/.test(s))return say(['خواهش می‌کنم'+who+'!','قابلی نداشت'+who+'!'][turn++%2]);
   if(/^(فعلا|خداحافظ|خدانگهدار|تا بعد|شب خوش)$/.test(s))return say('فعلاً'+who+'، مراقب خودت باش!');
   if(/^(چی بلدی|چیکارا بلدی|چیا بلدی|چه کارا بلدی|چیکار بلدی|چیکار می ?تونی بکنی|چه کارایی بلدی|چه کار(?:هایی|ایی|ا) می ?تونی انجام بدی|چیکارایی می ?تونی انجام بدی|چه کارایی ازت برمیاد|چه قابلیت هایی داری|چه امکاناتی داری|چه کارایی می ?تونی بکنی|چی کار می ?کنی|کمکم می ?کنی|راهنمایی کن|از کجا شروع کنم)$/.test(s))return say('اگه صداتو ضبط کردی، می‌تونیم کوکش کنیم. اگه آهنگ داری، می‌تونیم براش کلیپ بسازیم. از کدوم شروع کنیم؟',['audio','video','chat']);
   if(/^(یه چیزی بگو|حرف بزنیم دیگه|یه سوال بپرس|یه سؤال بپرس|یه سوال ازم بپرس|یه سوال از من بپرس)$/.test(s)){
    topic='songTalk';return say('اگه قرار بود برای امروزت یه آهنگ بسازی، اسمش رو چی می‌ذاشتی؟')
   }
   if(topic==='songTalk'&&s.length<60&&/^(اسمش رو |اسمشو |می ?ذاشتم |اسمش باشه )/.test(s)){
    const title=s.replace(/^(اسمش رو |اسمشو |اسمش باشه )?(می ?ذاشتم )?/,'').trim();
    if(title){topic='music';step=0;return say('برای «'+title+'» چه حالی تو ذهنت داری؟ شاد باشه یا آروم؟',['music'])}
   }
   if(guides[topic]&&/^(متوجه نشدم|نفهمیدم|نشد|پیداش نکردم|کجاست|کجاس|از کجا برم|پیدا نمی ?کنم|گیر کردم)$/.test(s))
    return say('روی دکمهٔ زیر همین پیام بزن. '+guides[topic][step],[topic]);
   if(/^(دوباره بگو|چی گفتی|یه بار دیگه بگو)$/.test(s)&&last)return last;
   if(/^(بعدش|بعدش چی|بعد چی|حالا چی|ادامه بده|بریم بعدی|بعدی|قدم بعدی|خب بعدش|دیگه چی|حالا چیکار کنم|بعدش چیکار کنم)$/.test(s)){
    if(!guides[topic])return say('کدومو ادامه بدیم؟ کوک صدا، ساخت آهنگ یا کلیپ؟',['audio','music','video']);
    if(step+1>=guides[topic].length)return say('تا آخرش رفتیم. اگه جایی گیر کردی، بگو کدوم قسمت بود.',[topic]);
    return say(guides[topic][++step],[topic])
   }
   if(/^(شاد|آروم|آرام|غمگین|غمگین باشه|شاد باشه|غمگین می خوام|شاد می خوام)$/.test(s)){
    topic='music';step=1;
    const bright=s.includes('شاد');
    return say((bright?'باشه، شادش کنیم. ':'باشه، بریم سراغ یه آهنگ آروم. ')+guides.music[1],['music'],{mood:bright?'day':'dusk'})
   }
   if(/^(بریم|بزن بریم|بریم سراغش|باشه|اوکی|آره|اره)$/.test(s)&&guides[topic])return say('بزن بریم! دکمهٔ پایین رو بزن تا همون بخش باز بشه.',[topic]);
   if(/نساز|نمی ?خوام|نکن|نمی ?خوامش|نمی ?خوام بسازی/.test(s))return null;
   const how=/آموزش|چگونه|چجوری|چطوری|چطور|چه جوری|چی کار کنم|چیکار کنم|راهنما|یادم بده|میشه بگی|از کجا|کمکم کن|می ?خوام|بلد نیستم|کمک می ?کنی/.test(s);
   if(how||/^(صدا|کوک صدا|کلیپ|آهنگ|فیلم|ساخت آهنگ|ساخت کلیپ)$/.test(s)){
    const kind=/کلیپ|فیلم|وید[یئ]و/.test(s)?'video':/کوک|صدا|صدای|صدام|صدامو|میکس|وکال|بخونم/.test(s)?'audio':/آهنگ|موزیک|ملودی|موسیقی/.test(s)?'music':/منظره|عکس|تصویر/.test(s)?'image':/از متن|خلاصه|مقایسه متن/.test(s)?'chat':'';
    if(kind&&!/هویت|صدای خواننده|صدای یکی دیگه|شبیه صدای|تقلید|متن آهنگ|ترانه بنویس/.test(s)){
     topic=kind;step=0;
     return say(guides[kind][0],[kind])
    }
   }
   return null
  }
  return {answer,reset}
 }
 return {route,count,dialogue}
})();
if(typeof module!=='undefined')module.exports=StudioAssistant;
