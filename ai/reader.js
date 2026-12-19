// Original bilingual sentence selection data. No user text is used for training.
const AzadReader=(()=>{
 const clean=text=>text.normalize('NFKC').toLowerCase().replace(/ك/g,'ک').replace(/[ىي]/g,'ی')
  .replace(/[\u064b-\u065fـ\u200c]/g,'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
 const stop=new Set(('رنگ color colour چیست کیست چه کی چهوقت چهزمانی زمانی موقع کجا چند چقدر چندتا چقدره کدام کدوم چرا کسی تاریخی تاریخ تعداد مبلغ ساعت روز سال است هست بود شد شده میشود میشه دارد داشت در با از به را رو برای این آن و یا یک متن طبق بر اساس بگو لطفا کن شدهاند '+
  'a an the what which is was were are when where who how many much why in of on at did does do will be for by to please tell me about and this it its date time').split(' '))
 const aliases=new Map(Object.entries({قیمت:'هزینه',بها:'هزینه',برگزاری:'برگزار',برگزارشد:'برگزار',انتشار:'منتشر',آغاز:'شروع',محل:'مکان',price:'cost',costs:'cost',released:'release',starts:'start',started:'start',opened:'open',held:'hold',published:'publish',recorded:'record'}))
 const terms=s=>new Set((s.match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>!stop.has(w)).map(w=>aliases.get(w)||w))
 const slots=[
  [/رنگ|\bcolou?r\b/,/قرمز|آبی|زرد|سبز|بنفش|نارنجی|مشکی|سیاه|سفید|صورتی|قهوهای|خاکستری|\b(red|blue|yellow|green|purple|orange|black|white|pink|brown|gr[ae]y)\b/],
  [/چه (زمان|موقع|روز|تاریخ|ساعت|سال)|چهوقت|چهزمان|تاریخ|(?:^| )کی (?!بود)|ساعت چند|\b(when|date|time)\b/,/شنبه|جمعه|ساعت|امروز|فردا|دیروز|صبح|عصر|شب|فروردین|اردیبهشت|خرداد|تیر |مرداد|شهریور|مهر |آبان|آذر|دی |بهمن|اسفند|\d{4}|\d+:\d+|\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(today|tomorrow|yesterday|am|pm|noon)\b/],
  [/کجا|چه (شهر|مکان|محل)|کدام شهر|\bwhere\b/,/(^| )(در|داخل|نزدیک|شهر|کنار|at|in|near|inside) /],
  [/چند|چقدر|تعداد|how (many|much)/,/\d|(^| )(دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|one|two|three|four|five|six|seven|eight|nine|ten)( |$)/],
  [/چرا|چه دلیل|\bwhy\b/,/زیرا|چون|به (دلیل|علت|خاطر)|because|due to/],
  [/چه کسی|کی بود|\bwho\b/,/توسط|مسئول|بر عهده|نویسنده|خواننده|\bby\b/]
 ]
 function parse(q){
  const text=clean(q).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
  return {keys:terms(text),slot:slots.find(([re])=>re.test(text))?.[1]}
 }
 function features({keys,slot},text){
  const words=terms(text);
  let overlap=0;
  for(const key of keys)if(words.has(key))overlap++;
  const match=!!slot&&slot.test(text);
  return [1,overlap/Math.max(1,keys.size),Math.min(3,overlap),+match,+(!!slot&&!match),+(overlap>0&&match),+(overlap===keys.size&&overlap>0)]
 }
 // Each row contains a question, supporting sentence, and two distractors.
 const samples=[
  ['جلسه چه زمانی برگزار شد','جلسه شنبه برگزار شد','جلسه در تالار برگزار شد','کلاس شنبه برگزار شد'],
  ['قیمت کتاب چقدر است','هزینه کتاب ۵۰ تومان است','کتاب روی میز است','هزینه دفتر ۳۰ تومان است'],
  ['تمرین کجا بود','تمرین در پارک بود','تمرین لغو شد','جشن در پارک بود'],
  ['چرا سفر لغو شد','سفر به علت باران لغو شد','سفر لغو شد','پرواز به علت باران لغو شد'],
  ['نویسنده داستان چه کسی بود','نویسنده داستان مینا بود','داستان طولانی بود','نویسنده نمایش سارا بود'],
  ['رنگ خودرو چیست','رنگ خودرو سفید است','رنگ خانه سفید است','خودرو گران است'],
  ['تعداد اعضای گروه چند نفر است','گروه ما ۱۲ نفر دارد','گروه فعال است','تیم ۱۰ نفر دارد'],
  ['زمان شروع مسابقه چه ساعتی است','مسابقه ساعت ۱۰ شروع شد','مسابقه شروع شد','ساعت ۱۰ بارید'],
  ['when did class start','class started on Monday','class started here','work started on Monday'],
  ['where was music recorded','music was recorded in town','music was recorded yesterday','speech was recorded in town'],
  ['how many tickets','we sold 25 tickets','tickets sold out','we sold 4 books'],
  ['why did trains stop','trains stop because of rain','trains stop here','cars stop because of rain'],
  ['who published the book','the book was published by Ali','the book was published','a song was published by Ali'],
  ['what is the product name','the product name is Green','the name is Red','the product is cheap'],
  ['when was the film released','the film was released in 2024','the film was released','the album was released in 2024'],
  ['how much does coffee cost','coffee costs 3 dollars','coffee costs more','tea costs 2 dollars']
 ]
 const train=[];
 for(const [q,yes,...no] of samples){
  const parsed=parse(q);
  for(const sentence of [yes,...no])train.push([features(parsed,clean(sentence)),+(sentence===yes)])
 }
 const weights=Array(7).fill(0);
 function predict(x){return 1/(1+Math.exp(-x.reduce((s,v,i)=>s+v*weights[i],0)))}
 for(let step=0;step<350;step++){
  for(const [x,y] of train){
   const delta=(y-predict(x))*.06;
   for(let i=0;i<weights.length;i++)weights[i]+=delta*x[i]
  }
 }
 function split(raw){
  if(raw.length>60000)throw RangeError('متن باید حداکثر ۶۰ هزار نویسه باشد.');
  return raw.split(/\r?\n+|(?<=[!؟?؛;])\s*|(?<=\.)\s+/u).map(s=>s.trim()).filter(Boolean)
 }
 function ask(raw,question){
  const q=parse(question.slice(0,600));
  if(!q.keys.size)return [];
  const hits=[];
  split(raw).forEach((sentence,i)=>{
   const x=features(q,clean(sentence)),score=predict(x);
   if(x[1]>=.5&&score>=.5&&!x[4])hits.push({sentence,index:i+1,score})
  });
  return hits.sort((a,b)=>b.score-a.score).slice(0,3)
 }
 function summarize(raw){
  const rows=split(raw).map((sentence,i)=>({sentence,index:i+1,words:terms(clean(sentence))}));
  const freq=new Map(),used=new Set(),out=[];
  for(const row of rows)for(const w of row.words)freq.set(w,(freq.get(w)||0)+1);
  while(out.length<3){
   let best=null,high=0;
   for(const row of rows){
    let score=0;
    for(const word of row.words)if(!used.has(word))score+=freq.get(word);
    score/=Math.sqrt(row.words.size||1);
    if(score>high){best=row;high=score}
   }
   if(!best)break;
   out.push({sentence:best.sentence,index:best.index});
   for(const w of best.words)used.add(w)
  }
  if(!out.length&&rows.length)out.push({sentence:rows[0].sentence,index:1});
  return out.sort((a,b)=>a.index-b.index)
 }
 return {ask,summarize,examples:train.length}
})();
if(typeof module!=='undefined')module.exports=AzadReader;
