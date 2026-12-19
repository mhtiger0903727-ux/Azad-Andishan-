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
  const answer=math(s);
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
 return {route,count}
})();
if(typeof module!=='undefined')module.exports=StudioAssistant;
