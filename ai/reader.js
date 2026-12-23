// Original bilingual sentence selection data. No user text is used for training.
const AzadReader=(()=>{
 const clean=text=>text.normalize('NFKC').toLowerCase().replace(/ك/g,'ک').replace(/[ىي]/g,'ی')
  .replace(/[\u064b-\u065fـ\u200c]/g,'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
 const stop=new Set(('رنگ color colour چیست کیست چه کی چهوقت چهزمانی زمانی روزی ساعتی موقع کجا چند چقدر چندتا چقدره کدام کدوم چرا کسی تاریخی تاریخ تعداد مبلغ ساعت روز سال است هست بود شد شده میشود میشه دارد داشت در با از به را رو برای این آن و یا یک متن طبق بر اساس بگو لطفا کن شدهاند '+
  'a an the day what which is was were are when where who how many much why in of on at did does do will be for by to please tell me about and this it its date time').split(' '))
 const aliases=new Map(Object.entries({بلیط:'بلیت',قیمت:'هزینه',بها:'هزینه',برگزاری:'برگزار',برگزارشد:'برگزار',انتشار:'منتشر',آغاز:'شروع',محل:'مکان',price:'cost',costs:'cost',released:'release',starts:'start',started:'start',opened:'open',held:'hold',published:'publish',recorded:'record'}))
 const terms=s=>new Set((s.match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>!stop.has(w)).map(w=>aliases.get(w)||w))
 // Keep precise question types in the saved dialogue, even when the subject changes.
 const day=/شنبه|جمعه|امروز|فردا|دیروز|فروردین|اردیبهشت|خرداد|تیر(?: |$)|مرداد|شهریور|(?:^| )مهر(?: |$)|آبان|آذر|(?:^| )دی(?: |$)|بهمن|اسفند|\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/
 const clock=/(?:ساعت\s*(?:\d|یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|یازده|دوازده)|\d{1,2}:\d{2})/
 const price=/(?:\d|هزار|میلیون|میلیارد)\s*(?:تومان|تومن|ریال|دلار|dollars?|euros?)|رایگان|مجانی|\bfree\b|(?:قیمت|هزینه|بها|\b(?:price|costs?)\b|[$€])\s*[^،؛.\d]{0,40}\d+(?![\d:])/
 const duration=/(?:^|\s)(?:\d+|یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده)\s+(?:دقیقه|ساعت|روز|هفته)(?=$|[\s،؛.!؟])/
 const slots=[
  [/رنگ|\bcolou?r\b/,/قرمز|آبی|زرد|سبز|بنفش|نارنجی|مشکی|سیاه|سفید|صورتی|قهوهای|خاکستری|\b(red|blue|yellow|green|purple|orange|black|white|pink|brown|gr[ae]y)\b/],
  [/چه (زمان|موقع|روز|تاریخ|ساعت|سال)|چهوقت|چهزمان|تاریخ|کدوم روز|کدام روز|(?:^| )کی (?!بود)|ساعت چند|\b(when|date|time|what day|which day)\b/,/شنبه|جمعه|ساعت|امروز|فردا|دیروز|صبح|عصر|شب|فروردین|اردیبهشت|خرداد|تیر |مرداد|شهریور|مهر |آبان|آذر|دی |بهمن|اسفند|\d{4}|\d+:\d+|\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(today|tomorrow|yesterday|am|pm|noon)\b/],
  [/کجا|چه (شهر|مکان|محل)|کدام شهر|\bwhere\b/,/(^| )(در|داخل|نزدیک|شهر|کنار|at|in|near|inside) /],
  [/چند|چقدر|تعداد|how (many|much)/,/\d|(^| )(دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|one|two|three|four|five|six|seven|eight|nine|ten)( |$)/],
  [/چرا|چه دلیل|\bwhy\b/,/زیرا|چون|به (دلیل|علت|خاطر)|because|due to/],
  [/چه کسی|کی بود|\bwho\b/,/توسط|مسئول|بر عهده|نویسنده|خواننده|\bby\b/],
  [/(?:چه روزی|کدوم روز|کدام روز|\bwhat day\b)/,day],
  [/ساعت چند|چه ساعتی/,clock],
  [/(?:^| )(?:قیمتش|هزینهاش|قیمت|هزینه|بها)(?: |$)|\b(?:cost|price)\b/,price],
  [/چند (?:دقیقه|ساعت|روز|هفته)(?: |$)|چقدر طول|چه مدت/,duration]
 ]
 function casual(q){
  return clean(q).replace(/[،؟?!]+/g,' ').replace(/\s+/g,' ').trim()
   .replace(/^(?:(?:خب|حالا|پس|داداش|راستی|میشه|بهم|بگو|بگی|لطفا) )+/,'')
   .replace(/کجاست|کجاس|کجا بودش|کجایه/g,'کجا').replace(/چه روزیه|چه روزی بودش|کدوم روزه|چه روزی میشه/g,'چه روزی')
   .replace(/ساعت چنده|ساعت چند بودش|ساعتش چنده/g,'ساعت چند').replace(/چند تومنه|چند تومن|چند پول|چنده/g,'چقدر')
   .replace(/بلیط/g,'بلیت').replace(/(?:قیمت |هزینه )?بلیتش (?=چقدر|چند|چیه)/g,'قیمتش ').replace(/قیمتش چیه/g,'قیمتش چقدر')
   .replace(/(?:قیمت|هزینه)(?:شون|هاشون) (?:چقدران|چقدره|چقدر)/g,'قیمتش چقدر')
   .replace(/کیه$/,'چه کسی').replace(/چه موقعه/g,'چه موقع').replace(/کی برگزار میشه/g,'کی برگزار')
 }
 function parse(q){
  const text=casual(q).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
  const precise=slots.slice(6).find(([re])=>re.test(text))
  return {keys:terms(text),slot:precise?.[1]||slots.find(([re])=>re.test(text))?.[1]}
 }
 // A time after "at" or "در" is not evidence of a venue.
 function supports(slot,text){
  if(slot===price&&/ساعت|\d+:\d+/.test(text)&&!/تومان|تومن|ریال|دلار|رایگان|مجانی|[$€]/.test(text))return false
  if(slot===slots[2][1]){
   const stripped=text.replace(/(?:^|\s)(?:در|at|in)\s+(?:روز |سال |ماه )?(?:ساعت|صبح|عصر|شب|امروز|دیروز|فردا|\S*شنبه|جمعه|فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند|noon|midnight|the morning|the evening|\d[\d:./-]*)(?=$|[\s،,.!?؛؟])/gu,' ');
   return slot.test(stripped)
  }
  return slot?.test(text)||false
 }
 function features({keys,slot},text){
  const words=terms(text);
  let overlap=0;
  for(const key of keys)if(words.has(key))overlap++;
  const match=supports(slot,text);
  return [1,overlap/Math.max(1,keys.size),Math.min(3,overlap),+match,+(!!slot&&!match),+(overlap>0&&match),+(overlap===keys.size&&overlap>0)]
 }
 // Each row contains a question, supporting sentence, and two distractors.
 const samples=[
  ['گردش کجا بود','گردش در باغ بود','گردش در بهمن بود','نمایش در باغ بود'],
  ['اردو چه روزی بود','اردو پنجشنبه بود','اردو در سالن بود','مسابقه پنجشنبه بود'],
  ['جلسه کجا بود','جلسه در دانشگاه بود','جلسه در ساعت ۱۰ بود','جشن در دانشگاه بود'],
  ['کارگاه چه زمانی بود','کارگاه صبح بود','کارگاه در شهر بود','مراسم صبح بود'],
  ['where was rehearsal','rehearsal was at school','rehearsal was at noon','lunch was at school'],
  ['what day was registration','registration was on Tuesday','registration was in Paris','training was on Tuesday'],
  ['where was lunch','lunch was in Oslo','lunch was at 12:00','dinner was in Oslo'],
  ['when was practice','practice was yesterday','practice was in Madrid','lunch was yesterday'],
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
 function ask(raw,question){return rank(raw,parse(question.slice(0,600)))}
 function rank(raw,q,required=[]){
  if(!q.keys.size)return [];
  const hits=[];
  split(raw).forEach((sentence,i)=>{
   const text=clean(sentence);
   if(required.length){
    const words=terms(text);
    if(!required.every(w=>words.has(w)))return
   }
   const x=features(q,text),score=predict(x);
   if(x[1]>=.5&&score>=.5&&!x[4])hits.push({sentence,index:i+1,score})
  });
  return hits.sort((a,b)=>b.score-a.score).slice(0,3)
 }
 // Only keep the last grounded topic. A new named topic never inherits the old one.
 const generic=new Set('کرد کردند شدن بودن بودند هستن برگزار شروع منتشر مکان شهر محل زمانی کجا بودش هم پس حالا اون آنجا اونجا اونم چی چطور هزینه چقدره قیمتش هزینهاش هزینهش دلیل اولش open start hold publish release happen happened there then that cost'.split(' '));
 const prompts={day:'چه روزی',clock:'ساعت چند',place:'کجا',price:'قیمتش چقدر'}
 // Train a small nearest-neighbour classifier on question words only.
 // Subject names stay out of the training set and must still match the source.
 const intentExamples={
  day:['کدام روز است','روز رو بگو','روز برگزاری رو بگو','چه روزی هست','روز شروع رو میگی'],
  place:['محل برگزاری رو بگو','تو کدوم شهر برگزار میشه','در چه شهری','کدام شهر است','کدوم شهره','مکان رو بگو'],
  clock:['ساعت رو بگو','ساعت آغاز رو بگو','ساعت چند بود','ساعت شروع چنده','چه ساعتیه','ساعتش رو بگو'],
  price:['قیمت چقدره','هزینه چنده','چقدر هزینه داشت','چقدر هزینه داره','چند تومن درمیاد','بلیت چنده','چقدر باید پرداخت کنم','چقدر باید بدم','چقدر پول میخواد'],
  other:['چند ساعت طول کشید','چند روز بود','چند روز طول کشید','چند بلیت بود','چه تعداد بلیت','چقدر زمان میبره','چقدر طول میکشه','چند شهر','چه کسی برگزار کرد','چند تا بود']
 }
 const intentWords=q=>casual(q).replace(/قیمتش/g,'قیمت').replace(/هزینهاش/g,'هزینه').replace(/چقدره/g,'چقدر').split(' ').filter(w=>!['را','رو','لطفا','بهم','برای','تو','در','شد','بگو','بگی','میشه','میگی','است','بود','برگزار'].includes(w))
 const vocabulary=new Set()
 const examples=Object.entries(intentExamples).flatMap(([label,rows])=>rows.map(row=>{
  const words=new Set(intentWords(row))
  for(const w of words)vocabulary.add(w)
  return {label,words}
 }))
 function inferField(text){
  const words=new Set(intentWords(text).filter(w=>vocabulary.has(w)))
  let best=0,next=0,label=''
  for(const sample of examples){
   let overlap=0
   for(const w of sample.words)if(words.has(w))overlap++
   const score=2*overlap/(words.size+sample.words.size)
   if(score>best){
    if(sample.label!==label)next=best
    best=score;label=sample.label
   }else if(sample.label!==label)next=Math.max(next,score)
  }
  return best>=.75&&best-next>=.12&&label!=='other'?label:''
 }
 const fillers=new Set('تو شهری شهره ساعتیه ساعتش میگی بهم بگی داره درمیاد میخواد باید بدم پرداخت کنم پول'.split(' '))
 function dialogue(){
  let source='',topic=[],lastSlot,group=[];
  function reset(){source='';topic=[];lastSlot=undefined;group=[]}
  function setSources(raw){
   const docs=Array.isArray(raw)?raw:[raw];
   if(!docs.length||docs.length>5||docs.some(t=>typeof t!=='string')||docs.reduce((n,t)=>n+t.length,0)>60000)
    throw RangeError('حداکثر ۵ متن با مجموع ۶۰ هزار نویسه وارد کن.');
   const key=JSON.stringify(docs);
   if(source!==key){reset();source=key}
   return docs
  }
  function context(){
   return {...(group.length?{group:[...group]}:{}),words:[...topic],slot:slots.findIndex(pair=>pair[1]===lastSlot)}
  }
  function restore(raw,state){
   reset();setSources(raw);
   if(!state||!Array.isArray(state.words)||state.words.some(w=>typeof w!=='string')||
      state.words.join(' ').length>1200||!Number.isInteger(state.slot)||state.slot< -1||state.slot>=slots.length)
     throw TypeError('Invalid context');
   if(state.group!==undefined){
    const fields=state.group
    if(!Array.isArray(fields)||fields.length<2||fields.length>4||new Set(fields).size!==fields.length||
       fields.some(k=>typeof k!=='string'||!Object.hasOwn(prompts,k))||!state.words.length||
       !fields.some(k=>parse(prompts[k]).slot===slots[state.slot]?.[1]))throw TypeError('Invalid question fields')
    group=[...fields]
   }
   topic=[...state.words];lastSlot=slots[state.slot]?.[1]
  }
  function turn(raw,question){
   const docs=setSources(raw);
   let text=casual(question.slice(0,600));
   const correction=text.match(/^(?:نه )?منظورم (.+?)(?: بود| هست| است)?[.]?$/)
   const other=/^(?:اون|آن) یکی(?: چی| چطور)?$/.test(text)
   if(other||correction){
    const unclear={hits:[],needsTopic:true,topic:topic.join(' ')}
    if(!lastSlot||!topic.length)return unclear
    if(other){
     const subjects=new Set()
     const requested=group.length?group.map(k=>parse(prompts[k]).slot):[lastSlot]
     for(const doc of docs)for(const line of split(doc)){
      const row=clean(line)
      if(!requested.some(slot=>supports(slot,row)))continue
      const label=row.match(/^([آ-ی]+(?: [آ-ی]+){0,2}?) (?:در|روز|ساعت|[آ-ی]*شنبه|جمعه|امروز|فردا|دیروز|توسط|به دلیل|رایگان|\d+)(?: |[.،]|$)/)?.[1]
      if(!label)return unclear
      subjects.add(label)
     }
     const current=[...subjects].filter(s=>topic.every(w=>terms(s).has(w)))
     if(current.length!==1)return unclear
     subjects.delete(current[0])
     if(subjects.size!==1)return {...unclear,alternatives:[...subjects].slice(0,4)}
     text=[...subjects][0]
    }else text=correction[1]
    text+=' چی'
   }
   // The conjunction between topics comes before the first requested field.
   let prefix=text
   const fields=[]
   const subject=text.replace(/(?:^| )(چه روزی|کدوم روز|کدام روز|ساعت چند|چه ساعتی|کجا|کدوم شهر|چه شهری|قیمتش چقدر|هزینهاش چقدر)(?= |$)/g,(_,part,offset)=>{
    if(!fields.length)prefix=text.slice(0,offset).trim()
    const key=/روز/.test(part)?'day':/ساعت/.test(part)?'clock':/کجا|شهر/.test(part)?'place':'price'
    if(!fields.includes(key))fields.push(key)
    return ' '
   }).trim()
   const follow=group.length&&!fields.length&&!parse(text).slot&&/(?:^| )(چی|چطور)$/.test(text)
   if((other||correction||follow)&&!fields.length)fields.push(...group)
   group=[]
   const names=s=>[...terms(s)].filter(w=>!generic.has(w))
   const namedFields=names(subject)
   const inheritedTopics=!namedFields.length&&topic.includes('و')
   const labels=(inheritedTopics?topic.join(' '):prefix).split(' و ')
   const prefixWords=new Set(names(prefix))
   function details(anchors){
    return fields.map(detail=>{
     const query={keys:new Set(anchors),slot:parse(prompts[detail]).slot}
     const hits=docs.flatMap((doc,docIndex)=>rank(doc,query,anchors).map(h=>({...h,docIndex})))
     return {detail,hits}
    })
   }
   if(fields.length&&labels.length>=2&&labels.length<=4&&labels.every(label=>names(label).length)&&
      (inheritedTopics||namedFields.every(w=>prefixWords.has(w)))){
    const topics=labels.map(names)
    const rows=topics.map(words=>({topic:words.join(' '),parts:details(words)}))
    const evidence=new Map()
    for(const row of rows)for(const part of row.parts)for(const hit of part.hits){
     const key=hit.docIndex+':'+hit.index
     // A shared sentence may describe different events in separate clauses.
     if(!evidence.has(key))evidence.set(key,{rows:new Set(),matches:[]})
     const entry=evidence.get(key)
     entry.rows.add(row)
     entry.matches.push(hit)
    }
    const hits=[]
    for(const entry of evidence.values()){
     if(entry.rows.size>1)for(const hit of entry.matches)hit.shared=true
     hits.push(entry.matches[0])
    }
    topic=hits.length?rows.map(r=>r.topic).join(' و ').split(' '):[]
    lastSlot=hits.length?parse(prompts[fields[0]]).slot:undefined
    if(hits.length&&fields.length>1)group=[...fields]
    return {rows,hits,topic:topic.join(' '),inherited:inheritedTopics}
   }
   if(fields.length>1){
    const named=namedFields
    const anchors=named.length?named:topic
    const parts=details(anchors)
    const best=parts.find(x=>x.hits.length)
    if(best){
     group=[...fields];topic=anchors;lastSlot=parse(prompts[best.detail]).slot
    }else if(named.length){topic=[];lastSlot=undefined}
    return {...(best||parts[0]),topic:topic.join(' '),inherited:!named.length||!!follow,needsTopic:!anchors.length,parts}
   }
   const q=parse(text);
   if(/(?:^| )(قیمتش|هزینهاش|قیمت|هزینه)(?: |$|[؟?])|\bcost\b/.test(text)&&!q.slot)q.slot=slots[3][1];
   let named=[...q.keys].filter(w=>!generic.has(w));
   if(q.slot===price&&named.includes('بلیت')&&named.length>1)named=named.filter(w=>w!=='بلیت');
   if(q.slot===duration){
    named=named.filter(w=>!['مدت','دقیقه','هفته','طول','کشید','میکشه'].includes(w))
    q.keys=new Set(named)
   }
   const inferred=inferField(text)
   if(inferred&&(!q.slot||q.slot===slots[3][1]||q.slot===slots[1][1]||q.slot===parse(prompts[inferred]).slot)){
    q.slot=parse(prompts[inferred]).slot
    named=named.filter(w=>!fillers.has(w))
    q.keys=new Set(named)
   }
   const previous=!named.length&&!!q.slot&&topic.length>0&&!topic.includes('و');
   const shift=named.length&&!q.slot&&lastSlot&&(/(?:چی|چطور)\s*[؟?]?$/.test(text)||/^(and |what about |how about )/.test(text));
   if(shift)q.slot=lastSlot;
   const anchors=previous?topic:named;
   if(previous||shift)q.keys=new Set(anchors);
   const hits=[];
   if(anchors.length)docs.forEach((doc,docIndex)=>{
    for(const match of rank(doc,q,anchors))hits.push({...match,docIndex})
   });
   if(named.length)topic=(hits.length||named.every(w=>topic.includes(w)))?named:[];
   if(hits.length||previous)lastSlot=q.slot;
   if(!topic.length)lastSlot=undefined;
   return {hits,detail:q.slot===duration?'duration':q.slot===day?'day':q.slot===clock?'clock':q.slot===price?'price':q.slot===slots[2][1]?'place':'',topic:topic.join(' '),inherited:!!(previous||shift),needsTopic:!anchors.length&&!!q.slot}
  }
  return {turn,reset,context,restore}
 }
 function locate(raw,index){
  let start=0;
  for(const [i,sentence] of split(raw).entries()){
   const pos=raw.indexOf(sentence,start);
   start=pos+sentence.length;
   if(i+1===index)return [pos,start]
  }
  return null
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
 // Compare only explicit, single quantities in matching units. Keep the original citations.
 function quantities(hits){
  const values=[];
  for(const {sentence} of hits){
   const text=clean(sentence).replace(/تومن/g,'تومان').replace(/([:：])(?=\d)/g,'$1 ');
   if(/حدود|تقریبا|بیش از|کمتر از|نیست|نبود|نشد|تا |[+−–-]|\b(about|not|under|over|around)\b/.test(text))return null;
   const nums=text.match(/\d+(?:[.,٫٬]\d+)*/g);
   if(nums?.length!==1)return null;
   const m=text.match(/(?:^|\s)(\d+(?:[,٬]\d{3})*(?:[.٫]\d+)?)\s*(هزار|میلیون|میلیارد|thousand|million|billion)?\s*(تومان|ریال|دلار|نفر|درصد|کیلوگرم|کیلومتر|دقیقه|ساعت|متر|people|dollars?|minutes?|hours?|kg|km|[%٪])(?=$|[\s،,.!?؛؟])/u);
   if(!m||m[1]!==nums[0])return null;
   const scale=({هزار:3,میلیون:6,میلیارد:9,thousand:3,million:6,billion:9})[m[2]]||0;
   const [whole,fraction='']=m[1].replace(/[,٬]/g,'').split(/[.٫]/);
   if(whole.length>18||fraction.length>6)return null;
   const value=BigInt(whole+fraction.padEnd(6,'0'))*10n**BigInt(scale);
   const unit=({people:'نفر',dollar:'دلار',dollars:'دلار',minute:'دقیقه',minutes:'دقیقه',hour:'ساعت',hours:'ساعت',kg:'کیلوگرم',km:'کیلومتر','%':'درصد','٪':'درصد'})[m[3]]||m[3];
   values.push({value,unit})
  }
  if(values.some(v=>v.unit!==values[0].unit))return null;
  return values
 }
 function decimal(value){
  const fraction=String(value%1000000n).padStart(6,'0').replace(/0+$/,'')
  return String(value/1000000n)+(fraction?'.'+fraction:'')
 }
 function compare(hits){
  if(hits.length<2||new Set(hits.map(h=>h.docIndex)).size!==hits.length)return null
  const values=quantities(hits)
  if(!values)return null
  const numbers=values.map(v=>v.value)
  const gap=numbers.reduce((a,b)=>a>b?a:b)-numbers.reduce((a,b)=>a<b?a:b)
  return {equal:gap===0n,gap:decimal(gap),unit:values[0].unit}
 }
 // Arithmetic is restricted to two unambiguous amounts in the supplied text.
 function pair(raw,allowMany=false){
  const hits=split(raw).map((sentence,i)=>({sentence,index:i+1}))
    .filter(h=>/تومان|تومن|ریال|دلار|رایگان|مجانی/.test(h.sentence))
  if(hits.length<2||hits.length>(allowMany?10:2))return null
  const values=quantities(hits)
  if(!values||!['تومان','ریال','دلار'].includes(values[0].unit))return null
  const rows=[]
  for(const [i,{sentence,index}] of hits.entries()){
   if(/حداقل|حداکثر|تخفیف|درصد|قسط|تقریب|نزدیک به|بازه|الی |ازای|قبلا|قبلاً|سابق|لغو|بالاتر|پایین تر|بیشتر|ارزان|گران|گرون|ارزون|اضافه|نمی|رایگان|مجانی|[؟?٪%—]| و | یا /.test(sentence))return null
   const label=sentence.split(/[۰-۹٠-٩0-9]/)[0].replace(/^\s*(?:قیمت|هزینه|بهای)\s+/,'').replace(/[،:：\s]+$/,'').trim()
   if(!label||label.length>65||!/[\p{L}]/u.test(label))return null
   rows.push({label,sentence,index,value:values[i].value})
  }
  if(new Set(rows.map(r=>clean(r.label))).size!==rows.length)return null
  if(rows.length>2)return {rows,sum:decimal(rows.reduce((s,r)=>s+r.value,0n)),unit:values[0].unit}
  const [a,b]=rows.map(x=>x.value)
  return {rows,unit:values[0].unit,low:a===b?null:a<b?0:1,gap:decimal(a>b?a-b:b-a),sum:decimal(a+b),amounts:[decimal(a),decimal(b)]}
 }
 function unpack(snapshot){
  const valid=(s,n)=>typeof s==='string'&&s.length<=n&&!s.includes('\0');
  if(snapshot?.version!==1||!Array.isArray(snapshot.docs)||snapshot.docs.some(d=>!valid(d?.name,120)||!valid(d?.text,60000))||
     !valid(snapshot.question,600)||!Array.isArray(snapshot.turns)||snapshot.turns.length>8)throw TypeError('Invalid project');
  const docs=snapshot.docs.map(d=>d.text);
  const session=dialogue();session.restore(docs,snapshot.context);
  const rows=docs.map(split);
  const turns=snapshot.turns.map(t=>{
   // Up to four topics × four fields × five documents × three hits.
   if(!valid(t?.q,600)||!Array.isArray(t.refs)||!t.refs.length||t.refs.length>240)throw TypeError('Invalid turn');
   const hits=t.refs.map(ref=>{
    if(!Array.isArray(ref)||ref.length!==2||!ref.every(Number.isInteger))throw TypeError('Invalid citation');
    const [docIndex,index]=ref,sentence=rows[docIndex]?.[index-1];
    if(!sentence)throw TypeError('Unknown citation');
    return {docIndex,index,sentence}
   });
   return {q:t.q,hits}
  });
  return {turns,session}
 }
 // Extract handovers in narrative order. Only infer custody from an unbroken chain.
 function handover(raw,question){
  const norm=s=>clean(s).replace(/(?:^| )رو(?= |$)/g,' را').replace(/[؟?.!]+$/,'').replace(/\s+/g,' ').trim()
  const item=s=>norm(s).replace(/^(?:یک|یه) /,'')
  const q=norm(question).replace(/^آیا /,'').replace(/چه کسی|چه شخصی|کدام شخص/g,'کی').replace(/چه چیزی|چه چیز/g,'چی')
  const held=q.match(/^(.+?) (?:الان |حالا |اول |آخر |در نهایت )?(?:دست|پیش) (?:کیه|کی بود|کی است|کی هست|کی)$/)
  const ask=q.match(/^(.+?) (به|از) (.+?) (داد|گرفت)$/)
  const what=q.match(/^(.+?) چی(?: را)? (داد|گرفت)$/)
  const polar=ask&&!/(?:^| )(کی|چی)( |$)/.test(q)
  if(!held&&!what&&!ask)return null
  if(polar&&!ask[1].endsWith(' را'))return null
  const lines=split(raw)
  const events=[],people=new Set()
  for(let i=0;i<lines.length;i++){
   const sentence=lines[i],s=sentence.replace(/[.؛!]+$/,'').trim()
   if(s.length>350||/(?:^| )(شاید|اگر|اگه|احتمالا|قرار|نه|او|آنها|من|تو|دیروز|امروز|فردا)( |$)|[؟?،]| و | یا /.test(norm(s)))continue
   const m=s.match(/^(.+?) (?:را|رو) (به|از) (.+?) (داد|گرفت)$/)
   if(!m||(m[2]==='به')!==(m[4]==='داد'))continue
   const tokens=m[1].split(/\s+/)
   if(tokens.length<2||tokens.length>12||m[3].split(/\s+/).length>3)continue
   people.add(norm(m[3]))
   events.push({tokens,person:m[3],give:m[2]==='به',index:i+1,sentence})
  }
  if(!events.length&&!held)return null
  const knownItems=new Set()
  if(held)knownItems.add(item(held[1]))
  if(ask&&ask[1].startsWith('کی '))knownItems.add(item(ask[1].slice(3).replace(/ را$/,'')))
  if(what)people.add(what[1])
  if(ask&&/ چی(?: را)?$/.test(ask[1]))people.add(ask[1].replace(/ چی(?: را)?$/,''))
  for(const e of events){
   const cut=e.tokens.findIndex(t=>t==='یک'||t==='یه')
   if(cut>0&&cut<=3){e.cut=cut;knownItems.add(item(e.tokens.slice(cut).join(' ')))}
  }
  for(const e of events){
   if(!e.cut){
    const cuts=[]
    for(let i=1;i<=3&&i<e.tokens.length;i++){
     if(people.has(norm(e.tokens.slice(0,i).join(' ')))||knownItems.has(item(e.tokens.slice(i).join(' '))))cuts.push(i)
    }
    if(cuts.length>1){e.ambiguous=true;continue}
    e.cut=cuts[0]||1
   }
   const subject=e.tokens.slice(0,e.cut).join(' ')
   e.object=e.tokens.slice(e.cut).join(' ')
   e.from=e.give?subject:e.person
   e.to=e.give?e.person:subject
  }
  if(held){
   const target=item(held[1])
   const chain=events.filter(e=>!e.ambiguous&&item(e.object)===target)
   if(!chain.length)return []
   const inconsistent=chain.some((e,i)=>i&&norm(chain[i-1].to)!==norm(e.from))
   const incomplete=lines.some((s,i)=>norm(s).includes(target)&&!chain.some(e=>e.index===i+1)&&/گم |دزدید|شکست|جا گذاشت|دزدیده|سوخت|پس داد|فروخت|بخشید|برداشت|تحویل| داد| گرفت|دست |پیش /.test(norm(s)))
   if(inconsistent||incomplete)return lines.map((sentence,i)=>({sentence,index:i+1})).filter(h=>norm(h.sentence).includes(target)).map((h,i)=>({...h,answer:i?'':'مسیر جابه‌جایی در متن روشن نیست.'}))
   const answer=/ اول (دست|پیش) /.test(q)?chain[0].from:chain.at(-1).to
   return chain.map((e,i)=>({...e,answer:i?'':answer}))
  }
  const hits=[]
  for(const e of events){
   if(e.ambiguous)continue
   const giving=(what?what[2]:ask[4])==='داد'
   const subject=giving?e.from:e.to,other=giving?e.to:e.from
   let answer
   if(what){
    if(norm(subject)===what[1])answer=e.object
   }else{
    if(giving!==(ask[2]==='به'))continue
    const left=ask[1].replace(/ را$/,'')
    if(ask[3]!=='کی'&&ask[3]!==norm(other))continue
    if(polar&&left.startsWith(norm(subject)+' ')&&item(left.slice(norm(subject).length+1))===item(e.object))answer='بله'
    else if(left.startsWith('کی ')&&item(left.slice(3))===item(e.object))answer=subject
    else if(left===norm(subject)+' چی')answer=e.object
    else if(ask[3]==='کی'&&left.startsWith(norm(subject)+' ')&&item(left.slice(norm(subject).length+1))===item(e.object))answer=other
   }
   if(answer)hits.push({...e,answer})
  }
  return hits
 }
 // Passage QA features shared with the CPU trainer. All offsets refer to original text.
 function passageFeatures(raw,question){
  const words=s=>Array.from(s.matchAll(/[\p{L}\p{M}\p{N}‌]+/gu),m=>({v:clean(m[0]),start:m.index,end:m.index+m[0].length})).filter(t=>t.v)
  const ignore=new Set('که این آن را می به از با بر برای چه کدام چند کسی کجا کی چرا چقدر چگونه شده شد است بود هستند میشود شدهاست در یک و یا ای سال دارد مورد زمانی نام عنوان عبارت'.split(' '))
  const stem=w=>w.length>4?w.replace(/هایی|های|ها|ترین|تر|ی$/,''):w
  const q=words(question).map(t=>t.v),all=new Set(q),keys=[...new Set(q.filter(w=>!ignore.has(w)))]
  const qt=clean(question)
  const kind=[/چند|چقدر|سال|تاریخ|زمان|تعداد/,/کجا|کشور|شهر|مکان/,/چه کسی|نام|کیست|کسانی|شخص/,/چرا|دلیل|علت/,/چگونه|چطور/,/چیست|یعنی/].map(p=>+p.test(qt))
  const num=w=>/^\d+$/.test(w)
  const prep=w=>/^(از|در|تا|به|با|توسط|بر|برای|بین|سال|نام|عنوان|حدود)$/.test(w)
  let cursor=0
  const freq=new Map()
  const rows=split(raw).map((text,index)=>{
   const offset=raw.indexOf(text,cursor)
   cursor=offset+text.length
   const tokens=words(text),seq=tokens.map(t=>t.v),set=new Set(seq)
   for(const w of set)freq.set(w,(freq.get(w)||0)+1)
   return {text,index,offset,tokens,seq,set}
  })
  const weight=w=>1/Math.sqrt(freq.get(w)||1)
  const pairs=new Set(q.slice(1).map((w,i)=>q[i]+' '+w))
  const total=keys.reduce((a,w)=>a+weight(w),0)||1
  const missing=keys.filter(w=>!freq.has(w)).length
  for(const row of rows){
   const {seq,set,index,tokens,text}=row,n=seq.length
   const hits=keys.filter(w=>set.has(w)),match=hits.reduce((a,w)=>a+weight(w),0)
   const roots=new Set(seq.map(stem))
   const common=seq.map(w=>+(all.has(w)&&!ignore.has(w)))
   let longest=0,run=0
   for(const w of seq){run=all.has(w)?run+1:0;longest=Math.max(longest,run)}
   const positions=common.flatMap((v,i)=>v?[i]:[])
   const nums=seq.filter(w=>num(w)&&!all.has(w))
   const near=i=>positions.length?Math.min(...positions.slice(0,200).map(j=>Math.abs(i-j))):100
   row.x=[...kind,index,index/rows.length,n,keys.length,hits.length,hits.length/(keys.length||1),match,match/total,match/Math.sqrt(n||1),missing,keys.length-hits.length,
    keys.filter(w=>roots.has(stem(w))).length,seq.filter((w,i)=>i&&pairs.has(seq[i-1]+' '+w)).length,longest,nums.length,
    +nums.some(w=>w.length===4),+seq.some(prep),+(/زیرا|چون|علت|دلیل/.test(text)),+keys.some(w=>num(w)&&!set.has(w)),+(set.has(q.at(-1))),positions.length?positions.at(-1)-positions[0]:-1]
   row.span=(i,j)=>{
    const seq2=seq.slice(i,j+1),len=seq2.length
    const overlap=seq2.filter(w=>all.has(w)).length
    const non=seq2.filter(w=>!ignore.has(w)).length
    const p=seq[i-1]||'',s=seq[j+1]||''
    const pre=seq.slice(Math.max(0,i-5),i),post=seq.slice(j+1,j+6)
    return [...kind,i,n-j,len,len/n,overlap,overlap/len,non/len,
     +num(seq[i]),+num(seq[j]),+seq2.some(num),+seq2.some(w=>num(w)&&w.length===4),
     +prep(p),+prep(seq[i]),+prep(s),+ignore.has(seq[j]),+ignore.has(seq[i]),
     +all.has(p),+all.has(s),+all.has(seq[i]),+all.has(seq[j]),
     +/^(است|شد|بود|دارد|کرد|میشود|هستند|شدهاست|را|که)$/.test(s),
     +/^(است|شد|بود|کرد|میشود|که)$/.test(seq[j]),+seq2.includes('و'),
     +/[^\s]/.test(text.slice(tokens[i-1]?.end||0,tokens[i].start)),+/[^\s]/.test(text.slice(tokens[j].end,tokens[j+1]?.start)),
     pre.filter(w=>all.has(w)).length,post.filter(w=>all.has(w)).length,keys.length,
     +seq2.includes('سال'),+seq2.includes('در'),+seq2.includes('از'),+seq2.includes('به'),
     +seq2.some(w=>/میلیون|هزار|درصد|متر|میلادی/.test(w)),+seq2.some(w=>/^[a-z]/.test(w)),
     +/^(سال|نام|توسط|عنوان)$/.test(p),+seq2.includes('را'),+seq2.includes('که')]
   }
   row.boundary=i=>{
    const word=seq[i],prev=seq[i-1]||'',next=seq[i+1]||''
    const f=[...kind,i,n-i,i/n,word.length,+num(word),+(num(word)&&word.length===4),+ignore.has(word),+all.has(word),+prep(word),+prep(prev),+prep(next),+num(prev),+num(next),near(i),
     +/^(است|شد|بود|دارد|کرد|میشود|هستند|شدهاست)$/.test(word),+(/^[a-z]/.test(word)),+(/^(که|و|را|یا)$/.test(next)),+(/^(که|و|را|یا)$/.test(prev)),
     +/[^\s]/.test(text.slice(tokens[i-1]?.end||0,tokens[i].start)),+/[^\s]/.test(text.slice(tokens[i].end,tokens[i+1]?.start))]
    for(let d=-3;d<=3;d++)f.push(+(all.has(seq[i+d])),common[i+d]||0)
    return f
   }
  }
  const top=rows.map(r=>r.x[13]).sort((a,b)=>b-a)
  for(const row of rows)row.x.push(row.x[13]-(row.x[13]===top[0]?top[1]||0:top[0]))
  return rows
 }
 // Quantized thresholds and leaf scores from training/pqa-fit.py.
 const forests=[[-2.487741530186916,[27,0.0578765,[27,-0.0820995,[12,0.6666667,-0.09125,0.00335],[6,0.5,[16,1.5,[0,0.5,0.9189,0.07331],[8,22.5,0.11826,0.31919]],[12,0.9855986,-0.02315,0.22599]]],[13,0.5,[12,1.7071068,0.478,0.69999],[25,0.5,0.81149,1.04997]]],[27,0.0,[27,-0.1,[12,0.5,[27,-0.2240092,-0.10141,-0.05701],-0.01424],[6,1.5,[13,0.2139388,[8,22.5,0.02426,0.16685],0.25375],[12,0.6666667,[17,1.5,-0.06078,0.28144],0.10902]]],[27,0.126132,0.21271,[26,2.5,0.26922,0.3776]]],[12,0.9855986,[27,-0.0820995,[27,-0.2240092,-0.09397,-0.04422],[6,0.5,[5,0.5,[13,0.1566169,0.06264,0.19212],0.37059],[12,0.5,[17,1.5,-0.0461,0.23844],0.03905]]],[27,0.1071109,[27,-0.1365271,0.01097,0.12593],[19,3.5,0.22055,0.32317]]],[12,0.9855986,[27,-0.2240092,[6,1.5,-0.04967,-0.09886],[6,2.5,[13,0.1365271,[8,20.5,-0.0337,0.06052],0.11401],[17,1.5,[12,0.5773503,-0.06332,0.05014],[10,1.5,0.16288,-0.03878]]]],[27,0.1071109,[27,-0.2025209,-0.01311,0.09411],0.17589]],[12,0.9855986,[27,-0.2240092,[6,2.5,-0.05557,-0.09805],[6,2.5,[13,0.1397683,[8,20.5,-0.03007,0.05031],0.09101],[17,1.5,-0.05274,0.01605]]],[27,0.0,[13,0.344599,[10,1.5,0.11251,0.01203],0.11402],[17,2.5,0.10665,0.16087]]],[12,0.6666667,[6,0.5,[27,-0.002406,-0.01794,0.10193],[27,-0.2240092,-0.088,[17,1.5,[6,4.5,-0.01474,-0.06671],0.08386]]],[27,-0.0336271,[10,1.5,0.05646,-0.02054],[12,1.2886751,[10,1.5,0.09936,[7,0.1291667,0.09908,-0.00558]],0.11458]]],[13,0.1715729,[27,-0.2296974,[27,-0.430089,-0.10365,-0.06416],[8,22.5,-0.03974,[6,3.5,0.04797,-0.01837]]],[13,0.3254203,[11,0.2792208,0.08841,[27,-0.002406,-0.03517,0.03243]],[7,0.3867521,[3,0.5,0.12116,0.00616],[14,0.3396458,0.02399,0.09683]]]],[27,-0.108973,[27,-0.3659745,-0.08767,[6,3.5,[8,16.5,-0.0387,0.01332],[17,1.5,-0.06555,0.00025]]],[12,1.2886751,[6,2.5,[3,0.5,[8,19.5,[13,0.2139388,-0.01186,0.08266],0.08081],-0.07458],[12,0.4082483,-0.0499,0.01303]],0.07994]],[12,0.4472136,[6,1.5,[27,-0.0594835,-0.02057,0.05668],[17,1.5,[27,-0.3693981,-0.10261,-0.05265],0.07775]],[13,0.2898979,[27,-0.2296974,-0.03977,[11,0.2792208,[17,2.5,0.03928,0.19762],-0.00222]],[27,0.2400797,0.04676,[26,2.5,0.03147,0.10354]]]],[27,-0.1297319,[27,-0.3659745,-0.07906,[19,0.5,[17,0.5,-0.07403,-0.00251],[6,2.5,0.01168,-0.03037]]],[12,0.9855986,[6,2.5,[8,13.5,-0.01805,0.04648],-0.02354],[8,12.5,-0.00438,[27,0.2400797,0.04373,[26,2.5,0.02961,0.09411]]]]],[12,0.4472136,[6,1.5,[27,-0.0594835,-0.01453,0.04205],[27,-0.430089,-0.10458,[17,1.5,[8,24.5,-0.05886,-0.01526],[14,0.0454077,0.34662,0.03975]]]],[27,-0.0336271,-0.0007,[8,12.5,-0.00208,[17,2.5,0.03392,[10,2.5,0.15151,0.05825]]]]],[27,-0.1297319,[17,0.5,[6,2.5,-0.03,-0.07792],[27,-0.5147186,-0.08027,[25,0.5,[8,20.5,-0.03659,-0.00041],[8,35.5,0.03043,0.19029]]]],[8,13.5,[13,0.2265409,-0.0438,0.01135],[27,0.2400797,[8,26.5,0.01024,0.03794],0.06159]]],[13,0.1365271,[27,-0.3659745,-0.07531,[17,1.5,[8,20.5,-0.04348,[6,6.5,0.00756,-0.05209]],[14,0.0890871,0.17441,0.01111]]],[13,0.2898979,[11,0.2792208,0.03619,[6,5.5,[27,-0.002406,-0.03266,0.01543],-0.04824]],[7,0.3867521,0.05273,0.01804]]],[17,0.5,[6,1.5,-0.00715,[15,3.5,-0.07634,-0.02574]],[27,-0.1242995,[27,-0.5147186,-0.07305,[11,0.0871212,0.03623,[13,0.1005604,-0.0466,[7,0.3867521,0.02096,-0.02741]]]],[8,31.5,[13,0.2898979,-0.00054,[7,0.718254,0.03694,-0.01503]],0.04391]]],[27,-0.2240092,[6,3.5,-0.01667,-0.0644],[8,10.5,-0.03855,[17,2.5,[6,3.5,[3,0.5,[11,0.4083333,0.0174,0.05668],[23,0.5,-0.0879,0.12152]],-0.00727],[10,2.5,[27,0.1676209,0.15992,-0.02509],[27,0.375,0.01569,0.07431]]]]],[17,0.5,[6,3.5,-0.0199,-0.06342],[25,0.5,[8,25.5,[27,-0.2296974,-0.04382,[3,0.5,[0,0.5,0.00852,[20,0.5,-0.06956,0.05968]],[23,0.5,-0.07657,0.21815]]],0.02074],[13,0.6966657,[10,0.5,0.21976,0.0275],0.10826]]],[27,-0.2509923,[6,1.5,-0.00353,[27,-0.5147186,-0.09236,-0.03919]],[8,11.5,[3,0.5,-0.02222,-0.12034],[25,0.5,[0,0.5,[20,0.5,0.01899,-0.00724],[20,0.5,[14,0.3105264,-0.06779,0.01],0.02667]],[19,3.5,0.03264,0.12087]]]],[17,0.5,[27,-0.4809985,-0.08411,[7,0.1143791,0.01656,-0.03734]],[3,0.5,[6,3.5,[8,35.5,[9,5.5,0.02846,[7,0.0871212,-0.0493,0.01496]],0.0505],[12,0.9553147,-0.0232,0.01518]],[23,0.5,-0.06426,[11,0.1180556,0.64443,0.14377]]]],[27,-0.3659745,[7,0.2264957,-0.01327,-0.06507],[19,0.5,-0.02974,[3,0.5,[6,5.5,[25,0.5,[0,0.5,[14,0.0728359,0.0515,[13,0.1907436,-0.00307,0.02378]],[20,0.5,-0.05456,0.04118]],0.04283],-0.00941],[23,0.5,-0.05706,0.13665]]]],[17,0.5,[27,-0.4809985,-0.07717,[6,5.5,-0.00891,-0.05197]],[17,2.5,[11,0.0871212,[19,0.5,0.01309,[27,-0.002406,0.07345,0.29399]],[12,0.3535534,-0.03811,0.00082]],[10,2.5,[27,0.1676209,0.1214,-0.03402],[27,0.1490956,-0.01286,0.03039]]]],[27,-0.3659745,-0.04152,[8,11.5,-0.02571,[14,0.280056,[0,0.5,[6,0.5,[9,4.5,[3,0.5,0.08128,-0.13338],-0.01932],[11,0.2613636,[17,1.5,[19,1.5,-0.0039,0.08157],0.07677],-0.01953]],[20,0.5,-0.06271,0.02567]],0.02208]]],[17,0.5,[6,3.5,-0.00728,[15,3.5,-0.06266,-0.00816]],[3,0.5,[17,6.5,[6,3.5,[0,0.5,0.01904,[20,0.5,-0.05001,0.04213]],[12,0.6666667,[15,3.5,-0.03668,0.02211],0.00666]],0.15903],[23,0.5,-0.05363,0.10629]]],[27,-0.5147186,-0.06029,[8,25.5,[13,0.2265409,[10,1.5,[17,1.5,[19,1.5,[6,2.5,[3,0.5,-7e-05,-0.08503],-0.03064],0.04191],0.06177],-0.0474],[2,0.5,[7,0.7735043,[19,3.5,0.01558,0.07818],-0.03309],-0.03708]],0.0138]],[27,-0.4809985,[13,0.344599,[7,0.0690476,0.02386,-0.06538],[14,0.1195229,-0.13465,0.31152]],[8,8.5,-0.03953,[25,0.5,[8,22.5,[27,-0.2240092,-0.02951,[7,0.9198718,-0.00441,0.12335]],[7,0.718254,0.01266,-0.01108]],[11,0.7638889,0.01911,0.08859]]]],[27,-0.5147186,[7,0.0690476,0.03149,-0.06567],[25,0.5,[8,22.5,[27,-0.2240092,-0.03035,[26,11.5,-0.00762,[2,0.5,0.02248,[9,4.5,0.36107,0.04018]]]],[15,5.5,0.00452,0.04367]],[27,0.5,[26,39.5,0.0198,-0.07946],0.07915]]],[27,-0.5147186,-0.04798,[6,7.5,[3,0.5,[0,0.5,[20,2.5,[8,25.5,0.00456,0.02236],-0.02708],[20,0.5,-0.04735,[24,0.5,0.03788,-0.14674]]],[23,0.5,-0.05015,[6,3.5,0.02899,[10,2.5,0.25672,0.01639]]]],-0.02111]],[19,0.5,[17,0.5,[7,0.0571895,0.04155,[20,7.5,-0.03934,0.48941]],0.01974],[0,0.5,[3,0.5,0.00791,[23,0.5,-0.043,0.07623]],[20,0.5,[15,5.5,[11,0.7888889,-0.05262,0.10574],0.11146],[24,0.5,0.02541,-0.1389]]]],[6,5.5,[3,0.5,[25,0.5,[27,-0.4,-0.02969,0.00493],0.026],[23,0.5,[8,18.5,-0.09123,[20,1.5,-0.00857,-0.11714]],0.04588]],[14,0.1324057,[15,2.5,-0.04934,-0.01249],[8,9.5,-0.06833,[11,0.2613636,0.04914,-0.00651]]]],[8,8.5,-0.03404,[14,0.280056,[0,0.5,[6,0.5,[9,4.5,[3,0.5,0.05536,-0.12411],[27,-0.75,0.46647,-0.01779]],[5,0.5,-0.00077,-0.04007]],[20,0.5,-0.05462,[8,11.5,[9,3.5,0.87182,0.12233],0.00831]]],0.01273]],[27,-0.5147186,-0.04008,[8,5.5,[9,4.5,0.00514,-0.12396],[17,6.5,[6,5.5,[3,0.5,0.00609,[7,0.0690476,-0.09982,[23,0.5,[20,1.5,[8,16.5,-0.07533,0.01183],-0.11505],0.0595]]],[15,4.5,-0.0136,0.02857]],0.10782]]],[27,-0.5147186,-0.03635,[19,3.5,[14,0.8285013,[0,0.5,[20,0.5,0.00694,[8,25.5,-0.0263,0.00069]],[20,0.5,[14,0.497891,-0.04467,0.0668],[27,-0.2898979,[16,3.5,0.25044,0.02148],0.0059]]],[17,4.5,-0.12307,0.03645]],0.03225]],[8,8.5,-0.02825,[25,0.5,[27,-0.3693981,-0.02337,9e-05],[19,3.5,[27,-0.0783317,[13,0.344599,[10,1.5,[17,1.5,[8,35.5,0.01223,0.11127],0.18347],-0.03449],[26,6.5,0.2817,0.03068]],[9,8.5,-0.0017,0.13522]],0.07162]]],[6,3.5,[3,0.5,[9,5.5,[7,0.1143791,0.02635,0.00069],[7,0.0954545,-0.0361,[27,-0.1276489,-0.01604,0.0276]]],-0.03901],[12,0.6666667,[15,3.5,-0.03243,0.01138],[10,1.5,[19,1.5,0.02066,0.12166],[12,1.0245639,-0.04212,0.00429]]]],[8,3.5,-0.12346,[0,0.5,[20,2.5,[8,31.5,0.00024,[15,4.5,0.01089,0.05883]],-0.03108],[20,0.5,[7,0.0527778,-0.07873,[27,-0.2907689,-0.08109,-0.01212]],[18,4.5,[24,0.5,[8,11.5,0.11441,0.0084],-0.13461],0.18333]]]],[6,5.5,[3,0.5,0.00418,[7,0.0690476,-0.09044,[23,0.5,-0.02487,0.054]]],[17,0.5,[2,0.5,-0.04391,[6,12.5,0.02977,0.60415]],[11,0.3484848,[17,2.5,0.00257,[13,0.2802394,0.08173,0.27475]],[14,0.3717259,-0.04082,0.00796]]]],[8,4.5,-0.09277,[17,6.5,[0,0.5,[20,2.5,[8,31.5,0.0002,[11,0.2792208,0.03023,0.00218]],[27,-0.8452916,0.58062,-0.02942]],[20,1.5,[7,0.0527778,-0.07024,[14,0.497891,-0.02243,[7,0.7573529,0.06473,-0.10048]]],0.0248]],0.08851]],[8,3.5,-0.11903,[6,3.5,[9,6.5,0.00861,[7,0.0801282,[27,0.3333333,-0.06049,0.12229],[27,-0.4,-0.09902,0.00767]]],[19,1.5,[15,3.5,-0.02082,0.00828],[10,1.5,[19,2.5,0.04268,0.3459],[26,1.5,-0.03554,0.01486]]]]],[14,0.280056,[10,1.5,[17,1.5,[18,0.5,[13,0.2240092,-0.0086,[15,1.5,[7,0.0871212,0.04688,-0.02459],[26,4.5,[12,0.7071068,0.14138,0.01587],0.24702]]],[5,0.5,0.05756,0.31125]],0.06103],-0.01692],[6,11.5,0.00622,0.15861]],[8,2.5,-0.13774,[27,-0.6215316,[7,0.0801282,[27,-0.7101021,[10,0.5,[19,0.5,0.12536,0.5259],0.00969],-0.03304],[13,0.3254203,[8,29.5,-0.0919,[14,0.06742,-0.0591,[9,5.5,0.49569,-0.13299]]],[8,19.5,0.71638,-0.13433]]],0.00038]],[8,8.5,[3,0.5,-0.01542,-0.14058],[22,0.5,[9,8.5,[2,0.5,[1,0.5,0.0299,-0.04521],[14,0.19518,[7,0.6961538,[8,10.5,[27,-0.2995879,0.7888,0.22591],0.09474],[17,0.5,-0.13241,1.23833]],-0.03822]],-0.15532],-0.00047]],[6,7.5,[9,6.5,[6,1.5,0.01276,-0.00235],[7,0.0871212,[27,0.3333333,-0.05456,0.1137],[27,-0.4,-0.08109,0.0048]]],[7,0.8786765,[13,0.2934059,-0.04059,0.01567],[11,0.4494949,[17,2.5,0.0177,[12,1.5,0.274,0.06351]],-0.06369]]],[17,7.5,[0,0.5,[20,8.5,0.00156,-0.14254],[20,0.5,[27,-0.2960363,-0.07737,[8,20.5,-0.04384,0.00138]],[24,0.5,[8,19.5,0.04754,[20,2.5,-0.0187,[7,0.1291667,[27,-0.2779263,0.50083,0.0851],0.00075]]],-0.12942]]],0.12765],[8,2.5,-0.13701,[25,0.5,[27,0.6,[0,0.5,[20,2.5,[17,2.5,-0.00037,0.01845],-0.02881],[7,0.0527778,-0.06056,[7,0.1380952,[20,3.5,0.03896,0.25058],-0.01386]]],[26,13.5,-0.08845,0.05308]],[8,65.5,0.01221,-0.05414]]],[8,25.5,[3,0.5,-0.00187,[23,0.5,-0.04519,[6,4.5,0.02619,0.18042]]],[15,5.5,0.0028,[6,1.5,[25,0.5,-0.02763,0.14769],[8,33.5,0.00331,[14,0.0533002,[15,6.5,0.33677,-0.01232],[14,0.070014,-0.15087,0.11208]]]]]],[27,-0.6215316,[7,0.0801282,[0,0.5,[11,0.4365079,[13,0.1005604,[27,-0.75,[20,0.5,0.14306,0.48435],-0.01754],-0.13448],0.3776],-0.13456],[13,0.3254203,[8,26.5,-0.0914,[6,9.5,-0.01716,0.5278]],[14,0.1259882,-0.13408,0.32988]]],0.00024],[8,2.5,-0.1363,[17,6.5,[6,7.5,[9,6.5,0.00352,[7,0.2264957,[18,3.5,-0.03473,0.09107],[15,6.5,[8,31.5,-0.01132,[12,0.3535534,[27,-0.2869209,-0.10014,0.18658],0.01377]],0.0828]]],[9,2.5,-0.0708,-0.00785]],0.07147]],[14,0.16001,[6,0.5,[5,0.5,0.00179,0.10237],[10,1.5,[17,2.5,[17,1.5,-0.00924,[15,0.5,[6,4.5,0.03345,0.73788],0.03016]],0.25918],-0.05635]],[10,1.5,[26,7.5,0.02148,0.16208],[13,0.1715729,-0.04594,0.00091]]],[14,0.280056,[10,1.5,[17,1.5,[19,1.5,[8,97.5,-0.00578,0.39913],[26,0.5,[13,0.1024309,-0.03478,[7,0.8944444,0.04146,0.39699]],0.10538]],[26,7.5,0.03739,[13,0.0852163,-0.02918,0.1774]]],-0.01401],[6,11.5,0.005,0.1313]],[7,0.6132479,0.00201,[15,2.5,[22,0.5,[25,0.5,[8,24.5,0.00296,0.34295],[14,0.1240347,0.6036,0.14246]],-0.01971],[26,2.5,[7,0.9128788,-0.00991,0.08463],[11,0.3100962,[27,-0.1054265,-0.03422,[2,0.5,0.0719,0.23653]],0.0013]]]],[8,13.5,[3,0.5,[13,0.3660254,-0.01008,[27,0.2934059,[11,0.5227273,[2,0.5,[7,0.6201923,[19,2.5,[8,10.5,0.25273,0.12441],0.02765],0.00699],-0.07222],[15,0.5,0.11142,-0.02818]],[13,0.6308061,-0.08084,0.04818]]],-0.06798],0.00155],[8,2.5,-0.13582,[17,7.5,[27,-0.6215316,[7,0.0801282,[0,0.5,0.07051,-0.13401],[16,4.5,[14,0.2488005,[8,26.5,-0.07205,[6,9.5,[20,1.5,-0.01487,[7,0.6770833,-0.01618,0.83799]],0.5706]],0.26248],-0.11302]],0.00021],0.11398]],[15,4.5,[6,1.5,[9,4.5,0.01846,[7,0.0801282,[14,0.3493907,-0.01172,[13,0.4885734,-0.0954,0.02003]],0.01808]],[12,0.6666667,-0.01331,[10,1.5,0.03039,-0.00648]]],[27,0.1071109,[9,6.5,[26,16.5,0.03054,0.28175],-0.00787],0.04979]],[17,2.5,[19,2.5,[10,1.5,[17,1.5,-0.00215,0.03643],[26,1.5,[13,0.344599,-0.05939,[7,0.1143791,0.04014,-0.03986]],[12,1.7071068,-0.00624,0.05875]]],0.04207],[10,2.5,[27,0.2619415,0.079,-0.1096],[12,1.5773503,-0.04677,0.00257]]],[14,0.280056,-0.00212,[13,0.1715729,-0.07103,[11,0.2928571,[8,30.5,[27,-0.1943295,[26,6.5,[19,1.5,0.45431,[6,2.5,-0.0539,0.4432]],-0.13967],0.01847],0.15992],[13,0.2265409,-0.10435,[26,18.5,[7,0.7735043,0.00406,-0.03065],0.02387]]]]],[8,5.5,[9,4.5,[17,0.5,-0.08599,[27,-0.4079275,0.78455,[15,1.5,-0.02273,[13,0.1118912,-0.13653,0.2897]]]],-0.11018],[11,0.0871212,[17,0.5,-0.0034,[8,53.5,0.04262,0.24537]],[13,0.0894973,[17,2.5,-0.02639,0.2773],0.00049]]],[6,14.5,[19,4.5,[14,0.8285013,2e-05,[19,3.5,[17,4.5,-0.10911,0.01937],0.02493]],[7,0.3416667,[8,24.5,[10,4.5,0.10394,-0.04764],0.17405],[20,0.5,[17,5.5,[8,23.5,-0.02474,-0.17443],0.02466],0.06066]]],-0.08226],[20,5.5,[0,0.5,0.00151,[20,1.5,[7,0.0527778,-0.0581,-0.01034],0.02063]],[9,4.5,[1,0.5,[7,0.3798077,[21,0.5,0.32954,0.09416],-0.04162],-0.16212],[0,0.5,-0.1092,[27,-0.2398155,0.293,[26,9.5,-0.15155,0.04372]]]]],[8,2.5,-0.13528,[27,-0.6215316,[7,0.0801282,0.03439,[16,4.5,[12,0.3779645,[8,52.5,[22,0.5,0.10712,-0.08482],0.46077],[13,0.1076502,0.31962,[8,10.5,0.26409,[27,-0.8452916,0.38365,[2,0.5,-0.08684,0.22726]]]]],-0.11058]],0.0003]],[15,4.5,-0.00117,[8,9.5,-0.05249,[7,0.9128788,[27,0.1071109,[9,6.5,[26,16.5,[8,20.5,[7,0.1291667,-0.05372,[14,0.138675,[27,-0.1226287,[8,16.5,0.04625,0.49549],0.02763],0.47125]],-0.00126],0.20765],-0.0038],0.04614],0.22852]]],[17,7.5,[20,5.5,[23,0.5,[3,0.5,0.00229,[20,1.5,-0.01495,-0.09567]],[3,0.5,-0.033,0.05601]],[7,0.3798077,[21,0.5,[17,0.5,0.34128,[11,0.2071429,-0.07466,0.13304]],[16,2.5,0.05847,-0.07745]],-0.09221]],0.10232],[8,2.5,-0.13475,[11,0.8660714,[27,0.6,[27,0.5,-0.00043,[14,0.5402109,0.13522,[11,0.6306818,-0.10228,0.04794]]],[26,7.5,-0.08897,[14,0.6685664,0.08142,-0.04408]]],[7,0.0645833,[26,8.5,0.20877,0.02097],[0,0.5,-0.02906,0.09586]]]],[15,6.5,[16,8.5,-0.0001,[4,0.5,-0.07016,0.32836]],[7,0.2583333,-0.03769,[8,15.5,-0.02894,[8,27.5,[7,0.6770833,[8,18.5,-0.01014,[27,-0.1158036,0.1058,[27,-0.0499664,0.63668,0.25139]]],0.06272],[12,0.8164966,-0.03842,0.15962]]]]],[6,14.5,[11,0.0871212,[17,0.5,[19,0.5,-0.0143,0.01331],[8,6.5,[15,4.5,0.50587,-0.13618],[19,0.5,0.01386,0.07327]]],[13,0.0894973,[27,-0.3147845,-0.07822,[8,19.5,-0.03965,0.00568]],0.00041]],[27,-0.563066,0.30984,-0.09454]],[19,3.5,[14,0.8285013,-0.00023,[17,4.5,-0.09642,0.01777]],[10,3.5,[11,0.5227273,[27,-0.1976027,-0.14218,[14,0.3493907,[26,9.5,0.20667,0.02006],[8,22.5,0.04593,-0.07122]]],0.13371],[27,0.2148454,[7,0.4058824,0.01091,-0.1188],0.02015]]],[8,4.5,[11,0.2071429,-0.13276,0.08536],[22,0.5,[3,0.5,[9,8.5,[1,0.5,[8,17.5,0.01958,[15,1.5,-0.03281,[27,-0.2898979,[9,6.5,0.24167,1.08396],0.08596]]],[14,0.470305,-0.04532,0.12044]],-0.13079],-0.10028],-0.00077]],[13,0.2240092,[2,0.5,[11,0.2613636,-0.00214,-0.02268],[26,1.5,[7,0.9198718,0.01096,0.29908],0.08074]],[11,0.2264957,[27,-0.0336271,0.19282,0.00592],[2,0.5,[7,0.7735043,0.00864,[15,2.5,-0.03761,0.02086]],[26,15.5,-0.03357,0.03066]]]],[27,-0.6215316,[14,0.3015113,[7,0.0801282,[27,-0.7101021,[27,-0.7302479,[13,0.1005604,[21,0.5,0.04235,0.2428],-0.13497],0.32569],-0.05919],[16,5.5,-0.03486,-0.13106]],0.20911],[27,-0.6089287,[8,10.5,[7,0.3693182,1.05374,-0.13125],0.03226],0.00011]],[0,0.5,0.001,[20,0.5,-0.02218,[8,25.5,[7,0.6055556,[7,0.5590278,[16,4.5,[10,0.5,0.24121,0.0436],-0.00894],[16,5.5,[27,-0.3780814,0.67395,0.04536],0.49388]],-0.03015],[27,-0.2981912,[9,7.5,0.10543,-0.13732],-0.02047]]]],[8,112.5,[26,74.5,[23,0.5,[3,0.5,0.0019,[8,19.5,-0.05655,[20,1.5,[7,0.2752525,-0.02947,0.03235],-0.0739]]],[3,0.5,-0.03073,[8,60.5,[6,4.5,0.01643,[14,0.3592106,0.17125,-0.00995]],-0.15283]]],-0.07714],0.08015],[14,0.280056,-0.00171,[6,11.5,[6,0.5,[16,2.5,0.02404,[15,2.5,-0.09628,[14,0.3015113,0.07849,[5,0.5,[26,25.5,-0.06701,0.05523],0.13421]]]],[11,0.5227273,0.02063,[18,0.5,[7,0.3038462,0.02508,-0.09138],-0.00267]]],0.11928]],[6,1.5,[9,5.5,[3,0.5,0.01301,[7,0.0690476,-0.1008,[27,-0.6666667,0.50595,0.01799]]],[8,41.5,-0.01903,[13,0.1035169,[13,0.0894973,[9,6.5,0.20415,-0.03214],0.36269],[27,-0.0594835,-0.07422,[18,2.5,0.01611,0.1422]]]]],-0.00214],[17,2.5,[19,2.5,[10,1.5,[18,0.5,[17,1.5,-0.00286,0.02814],0.05365],[13,0.3333333,[26,1.5,-0.05281,-0.01373],0.00646]],0.03563],[10,2.5,[27,0.2619415,[9,4.5,[19,1.5,0.04591,0.35102],0.05567],-0.09869],-0.00246]],[19,4.5,[20,5.5,-0.00012,[7,0.3798077,[6,0.5,-0.05336,[0,0.5,-0.00738,0.20247]],-0.09205]],[7,0.3416667,[8,24.5,[10,4.5,0.09187,-0.04339],0.15227],[19,5.5,[9,7.5,0.08321,-0.01833],[17,5.5,-0.14827,0.03144]]]],[6,14.5,[27,-0.5226318,[9,7.5,[12,0.5,-0.02511,[0,0.5,[3,0.5,[13,0.1333821,-0.13288,[18,0.5,[6,5.5,[8,32.5,0.28703,0.81969],-0.01185],0.04029]],-0.13505],-0.13698]],-0.11232],0.00042],[12,0.4082483,-0.13563,0.02976]],[11,0.0871212,[17,0.5,-0.003,[7,0.2970588,[27,-0.4933135,[8,20.5,[9,3.5,[7,0.1143791,1.24851,-0.13284],0.13671],-0.13532],-0.0057],[6,8.5,[27,-0.0820995,0.05375,0.16105],-0.0287]]],[13,0.0894973,[17,2.5,-0.02114,0.20116],0.00015]],[15,3.5,-0.00167,[14,0.1,[13,0.0925233,[7,0.7416667,0.0185,[7,0.9128788,-0.03466,[27,-0.0865547,0.00716,0.33475]]],[17,1.5,0.04224,0.21416]],[14,0.1132277,-0.05453,[7,0.8708333,-0.00425,[13,0.0852163,[9,7.5,1.16646,0.04053],0.031]]]]],[14,0.1666667,[10,1.5,[18,0.5,[17,1.5,-0.00468,[16,6.5,[13,0.0660409,0.11319,0.02471],-0.04488]],[6,8.5,[19,2.5,[7,0.7573529,0.05104,-0.11266],0.24606],[14,0.0824786,0.82889,0.0745]]],-0.03045],[24,0.5,0.00338,-0.0995]],[8,2.5,-0.13497,[22,0.5,[9,8.5,[3,0.5,[9,3.5,[17,0.5,[7,0.2752525,0.06405,-0.13251],[13,0.1589445,[7,0.577381,0.06697,[27,-0.4270499,1.11876,[12,0.3333333,0.10424,0.57125]]],0.03781]],0.00837],-0.09331],-0.12674],-0.00074]],[6,8.5,0.00054,[19,1.5,-0.02605,[27,-0.1242995,[8,26.5,[9,7.5,[27,-0.2071068,[18,0.5,-0.13632,[27,-0.3387476,0.70895,0.05032]],[8,16.5,0.59426,0.2847]],-0.05103],-0.08507],[5,0.5,[12,0.5773503,0.16475,0.00638],-0.16687]]]],[27,-0.6215316,[7,0.0801282,0.01975,[16,4.5,[8,26.5,[12,0.9082483,[8,10.5,[3,0.5,[22,0.5,[27,-0.7101021,0.43616,-0.13271],-0.08098],0.77608],-0.09235],0.15267],[13,0.1438901,[19,0.5,-0.06894,0.17831],-0.07755]],-0.10453]],0.00015],[15,4.5,-0.00104,[27,-0.3015474,-0.11414,[20,3.5,[8,38.5,0.00486,[27,-0.185944,[17,0.5,0.43365,0.03343],[14,0.16001,[9,7.5,0.03742,-0.06731],[16,6.5,[12,1.5,0.13568,[14,0.287934,-0.10682,0.06924]],0.22276]]]],-0.07012]]],[17,7.5,[8,47.5,[8,41.5,-0.00046,[7,0.289916,[18,0.5,0.03364,[13,0.2414714,0.00498,0.17518]],-0.00062]],[16,6.5,[27,0.375,[11,0.577381,[24,0.5,-0.01535,0.18941],-0.07377],0.02681],[14,0.1707357,0.00071,0.23563]]],0.09195],[8,4.5,[11,0.2071429,-0.13258,0.06874],[10,0.5,[19,0.5,[6,8.5,-0.00044,-0.05615],[20,1.5,[8,16.5,0.05711,0.01797],-0.02983]],[12,0.3535534,[19,1.5,-0.03022,[7,0.7735043,0.01118,[14,0.0785674,0.07519,0.47118]]],-1e-05]]],[16,9.5,[15,6.5,-0.00028,[6,2.5,-0.02018,[1,0.5,[7,0.644958,[8,18.5,-0.01363,[14,0.0764719,0.32577,0.10595]],0.03129],-0.09142]]],[8,24.5,-0.09943,[8,35.5,[15,4.5,0.5078,[7,0.2583333,-0.0305,0.16836]],-0.08572]]],[13,0.2240092,[2,0.5,-0.00475,[26,1.5,[25,0.5,0.00407,[15,1.5,-0.09505,[8,12.5,-0.0902,0.14715]]],[27,-0.2869209,[27,-0.3301176,[7,0.289916,0.23998,-0.08035],0.56637],[27,-0.2,-0.13791,[26,21.5,0.10062,-0.02322]]]]],0.00279]],[-3.234665745764724,[6,0.5,[7,20.5,[19,1.5,0.63322,0.99859],0.35033],[6,10.5,[24,0.5,[30,0.5,[7,22.5,0.03218,-0.05113],[19,0.5,-0.08084,[7,16.5,[10,0.5,0.28321,1.50563],0.09674]]],[30,0.5,0.19765,0.51004]],-0.06102]],[6,0.5,[7,40.5,0.29388,0.05494],[6,13.5,[24,0.5,[30,0.5,[28,0.5,[7,21.5,0.00425,-0.05669],0.07166],[19,0.5,-0.07324,[12,0.5,0.19568,0.01499]]],[15,0.5,0.14976,0.86174]],[19,6.5,-0.03206,-0.08715]]],[6,7.5,[6,0.5,0.18208,[7,15.5,[12,0.5,[24,0.5,0.11918,0.29418],[14,0.5,-0.08937,0.11593]],0.0045]],[8,0.8333333,[24,0.5,[30,0.5,[23,0.5,[12,0.5,-0.04004,-0.10037],0.01965],0.03823],0.06068],-0.1027]],[6,8.5,[6,0.5,0.13525,[7,16.5,[12,0.5,0.09923,[14,0.5,-0.08986,[4,0.5,0.0599,0.5077]]],-0.00209]],[8,0.84375,[12,0.5,[28,0.5,[6,27.5,-0.00984,-0.07769],0.07259],[14,0.5,-0.11902,-0.01584]],-0.10069]],[6,7.5,[6,0.5,0.10509,[28,0.5,[7,12.5,0.06399,-0.00841],[12,0.5,[13,0.5,0.16887,-0.02238],0.00914]]],[8,0.8823529,[19,7.5,[24,0.5,[15,0.5,[23,0.5,-0.04258,0.06712],0.05403],0.104],-0.05314],-0.11088]],[6,13.5,[6,0.5,0.08398,[30,0.5,[9,1.5,-0.10695,[20,0.5,[7,27.5,[24,0.5,0.01618,0.09062],-0.04004],-0.13433]],[19,0.5,-0.05376,[12,0.5,[24,0.5,0.11239,0.28042],0.00424]]]],[19,6.5,-0.01834,-0.07286]],[6,8.5,[7,28.5,[6,0.5,0.08988,[28,0.5,[24,0.5,0.0107,0.08744],0.0879]],-0.01714],[8,0.8888889,[12,0.5,[30,0.5,[6,27.5,-0.0078,-0.06278],[7,11.5,0.13284,0.01003]],[14,0.5,-0.11505,-0.01125]],-0.10976]],[6,13.5,[12,0.5,[7,28.5,[34,0.5,[6,0.5,0.10221,[30,0.5,0.02713,0.09958]],-0.00411],-0.0128],[14,0.5,-0.08447,[4,0.5,0.02233,0.19345]]],[19,6.5,[24,0.5,[15,0.5,-0.03783,0.04817],0.09267],-0.06517]],[6,16.5,[20,0.5,[9,1.5,[10,0.5,-0.13312,0.12613],[7,22.5,[6,5.5,[7,8.5,0.12511,0.04401],[15,0.5,[24,0.5,[23,0.5,-0.02242,0.05272],0.06598],0.08157]],-0.00751]],-0.13345],[19,8.5,-0.01949,-0.07122]],[8,0.8125,[9,1.5,[10,0.5,-0.13096,[0,0.5,-0.05765,0.30831]],[7,21.5,[16,0.5,[20,0.5,[30,0.5,[6,5.5,0.05237,0.01078],[19,0.5,-0.04931,0.0969]],-0.13315],-0.02429],[6,6.5,0.00618,-0.04314]]],-0.07497],[8,0.8333333,[9,1.5,[10,0.5,-0.1303,0.07202],[24,0.5,[6,0.5,0.04406,[28,0.5,[7,27.5,[16,0.5,[20,0.5,[6,27.5,[15,0.5,0.00104,0.04432],-0.05577],-0.13268],-0.04953],-0.05741],0.03998]],0.05747]],-0.07803],[8,0.8823529,[9,1.5,[10,0.5,-0.12974,0.06507],[20,0.5,[28,0.5,[6,19.5,[7,37.5,[6,0.5,0.04321,[16,0.5,0.01232,-0.03659]],-0.04381],-0.03561],[19,0.5,-0.0358,[12,0.5,0.07121,0.00551]]],-0.13265]],-0.09453],[8,0.8888889,[9,1.5,[10,0.5,-0.12906,0.0532],[20,0.5,[24,0.5,[7,43.5,[6,5.5,0.02184,[15,0.5,[23,0.5,-0.02825,0.03126],[7,8.5,[1,0.5,0.05432,0.34008],-0.00034]]],-0.05779],0.04621],-0.13232]],-0.09552],[8,0.8163265,[9,6.5,[7,18.5,[27,0.5,[9,1.5,[12,0.5,0.05957,-0.13192],[20,0.5,[16,0.5,0.01478,-0.02812],-0.13194]],0.06203],[6,12.5,-0.00987,-0.04893]],[0,0.5,0.04785,-0.0357]],[7,1.5,-0.12759,-0.04387]],[20,0.5,[6,27.5,[9,1.5,[10,0.5,-0.12728,0.04034],[34,0.5,[30,0.5,[6,0.5,0.04098,[24,0.5,[7,22.5,[8,0.78125,0.00753,-0.04778],-0.03152],[15,0.5,0.0257,0.33412]]],0.04427],-0.02393]],-0.04504],-0.13176],[8,0.9090909,[28,0.5,[9,1.5,-0.0926,[6,0.5,0.02486,[7,33.5,[20,0.5,[24,0.5,[16,0.5,-0.00203,-0.04116],[25,0.5,[22,0.5,0.05983,-0.05058],-0.04269]],-0.13154],-0.04837]]],[10,0.5,0.0279,0.13765]],-0.09909],[20,0.5,[6,29.5,[9,6.5,[27,0.5,[23,0.5,[6,5.5,0.00575,[12,0.5,[15,0.5,-0.02214,[1,0.5,0.01103,0.12715]],[14,0.5,-0.09716,-0.02304]]],[6,1.5,0.91327,0.03219]],0.03663],0.03188],-0.04295],-0.13142],[20,0.5,[28,0.5,[6,20.5,[36,0.5,[8,0.7727273,[7,10.5,[15,0.5,[6,3.5,0.08339,0.0029],[1,0.5,0.06425,0.2242]],8e-05],-0.04994],-0.03124],[19,8.5,-0.00573,-0.06157]],[19,0.5,-0.03848,0.03473]],-0.13125],[8,0.9090909,[12,0.5,[7,10.5,[27,0.5,[15,0.5,[6,3.5,0.0618,-0.00398],[1,0.5,0.04168,0.14616]],0.08801],-0.00153],[14,0.5,-0.07569,[4,0.5,[3,0.5,[13,0.5,-0.03238,0.05276],0.12698],0.13009]]],-0.09179],[20,0.5,[9,1.5,[12,0.5,0.03253,-0.12949],[24,0.5,[34,0.5,[7,2.5,-0.0767,[30,0.5,[6,0.5,0.02909,[7,22.5,-0.00029,-0.0314]],[19,0.5,-0.05629,0.04403]]],[23,0.5,-0.03642,0.06186]],0.0308]],-0.13102],[20,0.5,[9,6.5,[27,0.5,[6,27.5,[23,0.5,[6,0.5,0.01507,[24,0.5,[34,0.5,[30,0.5,-0.02112,[19,0.5,-0.07259,0.02767]],[10,0.5,-0.06072,0.14186]],0.01869]],0.02994],-0.04318],0.02815],0.02279],-0.13089],[20,0.5,[16,0.5,[28,0.5,[7,2.5,-0.0693,[7,42.5,[9,1.5,-0.07834,[22,0.5,0.00858,[15,0.5,-0.03804,0.09036]]],-0.0461]],0.02734],[12,0.5,-0.01573,[0,0.5,-0.10134,[14,0.5,-0.13496,0.17744]]]],-0.13078],[8,0.9090909,[37,0.5,[30,0.5,[6,38.5,[7,54.5,[6,0.5,0.02083,[9,5.5,[23,0.5,-0.01337,[10,0.5,0.02587,0.40026]],0.01437]],-0.05936],-0.05611],[19,0.5,[24,0.5,-0.05915,0.1346],0.0314]],-0.03269],-0.08075],[20,0.5,[16,0.5,[9,1.5,[10,0.5,-0.12603,0.03375],[34,0.5,[7,2.5,-0.05957,[18,0.5,[0,0.5,0.01598,[10,0.5,-0.03661,0.23998]],-0.04587]],[10,0.5,-0.02451,[0,0.5,-0.13757,0.54416]]]],-0.02248],-0.13067],[20,0.5,[7,50.5,[9,1.5,[12,0.5,[0,0.5,-0.05903,[24,0.5,[8,0.7333333,0.19318,0.91004],-0.10277]],-0.1283],[24,0.5,[7,1.5,-0.1211,[9,6.5,-0.00375,0.01976]],[1,0.5,0.03326,-0.03744]]],-0.04658],-0.13059],[20,0.5,[28,0.5,[6,29.5,[19,67.5,[7,37.5,-0.00231,-0.03901],[6,5.5,0.04211,-0.00731]],[19,14.5,-0.01253,-0.07905]],[8,0.4634146,[18,0.5,0.01291,-0.09048],[26,0.5,0.02362,[6,22.5,0.05547,0.2098]]]],-0.13052],[7,1.5,-0.10755,[37,0.5,[30,0.5,[6,32.5,0.00057,[19,14.5,-0.00815,-0.08685]],[19,0.5,-0.03595,[9,3.5,0.0036,[0,0.5,[7,7.5,[6,34.5,0.09583,[8,0.9411765,0.66291,-0.13116]],0.03607],-0.0142]]]],-0.02903]],[20,0.5,[16,0.5,[7,13.5,[7,3.5,[6,4.5,[19,1.5,-0.00746,0.27071],[1,0.5,-0.0502,0.05686]],0.01549],[18,0.5,-0.00217,-0.05849]],[7,3.5,0.37894,[12,0.5,-0.01276,[14,0.5,-0.12827,-0.0044]]]],-0.13044],[20,0.5,[37,0.5,[28,0.5,[6,0.5,0.01674,[14,0.5,[12,0.5,[15,0.5,-0.01184,[7,8.5,0.06625,0.00401]],-0.06929],[3,0.5,[4,0.5,[13,0.5,-0.02463,0.07257],0.12675],0.14004]]],0.01807],-0.02585],-0.13039],[24,0.5,[7,1.5,-0.12062,[7,54.5,[9,6.5,-0.00465,0.01568],-0.05583]],[5,0.5,[22,0.5,0.01866,-0.05006],[9,5.5,[8,0.9090909,0.01244,1.25004],[9,6.5,[19,4.5,0.15253,[19,12.5,0.71344,0.15269]],0.12118]]]],[12,0.5,[14,0.5,0.00205,[3,0.5,0.05944,[9,2.5,0.90488,0.00935]]],[14,0.5,-0.05919,[15,0.5,[2,0.5,[34,0.5,[3,0.5,[13,0.5,[4,0.5,-0.00976,0.11058],0.06329],0.11091],-0.05476],-0.06861],-0.1036]]],[20,0.5,[27,0.5,[6,38.5,[7,37.5,[9,6.5,[8,0.8888889,[23,0.5,[34,0.5,[6,5.5,0.01008,-0.00936],-0.02534],0.02273],-0.07672],[0,0.5,0.02343,-0.04315]],-0.02543],-0.04274],[8,0.3636364,-0.00279,0.05068]],-0.13032],[16,0.5,[22,0.5,[8,0.9090909,[18,0.5,0.00636,[0,0.5,-0.08051,0.04797]],-0.06004],[15,0.5,-0.03161,[8,0.8666667,0.0552,0.62006]]],[0,0.5,[12,0.5,[7,3.5,0.37026,-0.01675],-0.09162],[9,3.5,0.08623,-0.02563]]],[24,0.5,[7,1.5,-0.11782,[10,0.5,[9,1.5,-0.12398,[0,0.5,0.00041,-0.02219]],[0,0.5,-0.09085,[7,5.5,0.41449,[15,0.5,[9,2.5,0.32988,0.11302],[8,0.075,0.57183,0.06551]]]]]],[15,0.5,0.01266,0.14078]],[37,0.5,[31,0.5,[21,0.5,[9,1.5,[10,0.5,-0.12666,0.00775],[6,0.5,0.01478,[24,0.5,-0.00597,[22,0.5,[25,0.5,0.03988,-0.02344],-0.04945]]]],-0.08668],[19,0.5,[24,0.5,-0.07839,0.10957],0.02955]],-0.02271],[7,12.5,[6,4.5,[8,0.4,0.02279,0.10771],[15,0.5,[19,6.5,0.0056,-0.02414],[4,0.5,[14,0.5,[3,0.5,0.05305,-0.07949],-0.11839],-0.10887]]],[23,0.5,[19,99.5,-0.01133,[7,24.5,-0.00069,0.05293]],0.02631]],[20,0.5,[28,0.5,[11,0.5,[21,0.5,[7,49.5,[9,1.5,[10,0.5,-0.12582,0.00382],0.0006],-0.04254],-0.08956],[0,0.5,-0.13655,0.0224]],[19,0.5,-0.03295,[8,0.4634146,[18,0.5,0.01188,-0.09039],0.04017]]],-0.13026],[16,0.5,[34,0.5,[7,2.5,-0.0472,[7,8.5,0.01933,0.00092]],[13,0.5,[0,0.5,-0.01324,[9,3.5,[12,0.5,[6,11.5,[8,0.2,0.34321,-0.00027],0.45721],0.04569],0.00557]],-0.05218]],[2,0.5,-0.009,-0.06952]],[17,0.5,[26,0.5,[6,0.5,[1,0.5,0.01871,-0.0312],[23,0.5,[9,5.5,[7,32.5,-0.01019,[8,0.1923077,-0.01841,-0.07935]],[0,0.5,[3,0.5,[13,0.5,0.02155,-0.04232],-0.06951],-0.04423]],0.01615]],0.01698],-0.03768],[20,0.5,[37,0.5,[31,0.5,[21,0.5,[9,1.5,[0,0.5,-0.10366,0.0342],0.00025],-0.07738],[19,0.5,[24,0.5,-0.07135,0.09472],[21,0.5,0.02384,0.21434]]],[10,0.5,-0.02346,[8,0.7,0.03512,0.37144]]],-0.13023],[22,0.5,[24,0.5,[7,1.5,-0.11463,-0.0007],[18,0.5,[5,0.5,[25,0.5,0.02376,[28,0.5,-0.04814,0.08385]],[14,0.5,[29,0.5,0.08557,0.29529],-0.08248]],[0,0.5,-0.13181,0.07558]]],[15,0.5,-0.02759,0.04991]],[12,0.5,[14,0.5,0.00153,[9,3.5,0.00342,[0,0.5,0.09385,[19,2.5,0.0539,0.79428]]]],[14,0.5,[16,0.5,-0.03782,-0.12572],[15,0.5,[2,0.5,[9,3.5,[4,0.5,0.00461,0.07234],0.10141],-0.06319],-0.0966]]],[6,0.5,[1,0.5,[9,2.5,-0.01321,0.0259],-0.02719],[19,5.5,[37,0.5,[8,0.3636364,[19,0.5,-0.03742,0.00211],0.01675],-0.025],[19,99.5,[19,17.5,-0.01296,-0.04708],[8,0.3142857,[7,9.5,0.12423,0.0293],-0.01027]]]],[17,0.5,[27,0.5,[6,38.5,-0.00026,-0.03551],[8,0.3636364,-0.00038,0.03689]],[10,0.5,[24,0.5,[3,0.5,-0.0592,[6,6.5,0.53205,-0.04943]],[19,4.5,-0.04035,[0,0.5,[6,16.5,0.24913,-0.13426],-0.04767]]],-0.1371]],[34,0.5,[7,2.5,-0.04178,[7,8.5,[15,0.5,0.0053,[1,0.5,[6,90.5,0.02355,0.99139],[8,0.9259259,0.101,0.96063]]],-0.00086]],[13,0.5,[0,0.5,-0.00904,[9,3.5,0.11537,[7,68.5,-0.00878,0.53773]]],-0.04703]],[20,0.5,[16,0.5,0.00164,[2,0.5,[0,0.5,[12,0.5,[24,0.5,-0.01358,0.06196],-0.08026],[9,3.5,[19,8.5,0.03236,[13,0.5,[19,9.5,0.61659,[7,12.5,0.3359,0.0088]],0.53455]],-0.01583]],-0.06358]],-0.13019],[22,0.5,[17,0.5,[12,0.5,[14,0.5,0.00408,0.07762],[14,0.5,-0.04468,[15,0.5,[2,0.5,0.01322,-0.05712],-0.09285]]],-0.03641],[15,0.5,[9,5.5,[28,0.5,-0.05562,[8,0.0833333,0.26095,-0.00029]],-0.00124],0.03927]],[7,54.5,[6,48.5,[8,0.9230769,[36,0.5,0.00279,[8,0.7407407,-0.01661,[2,0.5,0.02407,[19,8.5,0.04621,[8,0.8235294,0.51908,2.61592]]]]],[1,0.5,-0.0931,[15,0.5,-0.03157,0.50931]]],[9,10.5,-0.04359,0.92019]],-0.03334],[6,0.5,0.01072,[28,0.5,[11,0.5,[22,0.5,[21,0.5,[24,0.5,[10,0.5,-0.00629,[0,0.5,-0.03715,0.15084]],0.01623],-0.08168],[15,0.5,-0.03876,0.03337]],[0,0.5,-0.13594,[6,3.5,0.27251,-0.02834]]],0.00896]],[9,1.5,[12,0.5,[17,0.5,[6,2.5,-0.12552,0.04214],-0.14041],-0.12492],[34,0.5,0.00191,[13,0.5,[22,0.5,[14,0.5,[0,0.5,0.00205,[9,2.5,[6,13.5,0.06828,0.40762],0.0215]],-0.06742],-0.10363],-0.04266]]],[9,4.5,[23,0.5,[19,2.5,[34,0.5,0.01301,-0.0193],[6,20.5,-0.00932,-0.04257]],0.02201],[0,0.5,[13,0.5,[4,0.5,[15,0.5,0.00988,[8,0.1333333,-0.03836,[1,0.5,0.0353,0.10731]]],-0.02811],-0.02225],-0.02657]],[6,0.5,[1,0.5,[2,0.5,[9,2.5,-0.00711,0.02866],-0.02727],-0.02316],[19,5.5,[6,2.5,-0.01815,0.00588],[19,99.5,[19,26.5,-0.01376,-0.06714],[8,0.3142857,[7,9.5,0.09549,[8,0.3076923,0.02227,0.19456]],-0.00982]]]],[20,0.5,[16,0.5,0.00147,[2,0.5,[5,0.5,[0,0.5,[12,0.5,[14,0.5,[7,3.5,0.24728,-0.01506],0.22823],-0.07226],[9,5.5,[6,26.5,0.05171,-0.08267],-0.07063]],[24,0.5,0.02674,0.17891]],-0.05772]],-0.13016],[18,0.5,[24,0.5,-0.00129,[1,0.5,[28,0.5,[25,0.5,0.02001,-0.03482],[9,2.5,-0.01465,0.08555]],-0.03923]],[0,0.5,[6,0.5,0.07439,-0.08059],[8,0.75,[17,0.5,0.04415,-0.11886],[19,11.5,0.10723,0.74575]]]],[9,1.5,[12,0.5,[17,0.5,[6,2.5,-0.11792,0.03347],-0.1391],-0.12399],[20,0.5,[16,0.5,0.00179,[8,0.7,[8,0.6923077,[5,0.5,[0,0.5,-0.01823,0.0203],0.04663],[0,0.5,0.32537,-0.13635]],-0.05161]],-0.13014]],[36,0.5,[8,0.7653061,[18,0.5,0.00385,[0,0.5,-0.06846,0.01182]],[39,0.5,[1,0.5,-0.02782,[8,0.8275862,-0.02625,[9,4.5,-0.01842,[6,18.5,0.32808,0.09708]]]],[15,0.5,0.02972,0.28149]]],[22,0.5,-0.00777,-0.07058]],[7,54.5,[6,0.5,[7,14.5,0.02801,[9,4.5,-0.00963,[19,7.5,-0.00166,[9,5.5,0.13438,0.0173]]]],[31,0.5,-0.00321,[19,0.5,[24,0.5,-0.06718,[25,0.5,0.12756,-0.15574]],0.01616]]],[19,8.5,-0.00696,-0.0703]],[20,0.5,[9,1.5,[12,0.5,[17,0.5,[7,17.5,[19,20.5,[21,0.5,[8,0.3809524,[8,0.25,0.04625,0.27208],[8,0.5151515,-0.1407,0.05176]],0.55462],-0.10143],-0.03709],-0.13795],-0.12306],[7,12.5,0.00484,-0.00273]],-0.13012],[8,0.9375,[8,0.9333333,[6,48.5,[36,0.5,0.00167,[22,0.5,-0.00658,-0.06797]],[10,0.5,[9,10.5,-0.04824,0.29466],[19,4.5,0.43284,-0.13239]]],[6,45.5,[30,0.5,-0.06614,0.49724],[19,16.5,1.40107,-0.13243]]],-0.06326],[23,0.5,[12,0.5,0.00114,[7,4.5,-0.09365,[14,0.5,-0.03759,[3,0.5,-0.005,0.07323]]]],[7,6.5,[12,0.5,[25,0.5,[3,0.5,-0.0632,0.15798],[19,5.5,0.46499,-0.13718]],0.04914],[6,1.5,0.27065,0.01856]]],[6,0.5,0.00817,[9,5.5,[23,0.5,-0.00696,0.01316],[2,0.5,[0,0.5,0.00541,[6,19.5,-0.05668,[6,20.5,[7,6.5,0.93064,0.10744],[38,0.5,-0.03845,[6,33.5,-0.01114,[6,45.5,1.31624,-0.13311]]]]]],0.04207]]],[25,0.5,0.00091,[19,0.5,-0.09342,[6,0.5,0.09322,[3,0.5,[21,0.5,[9,7.5,[38,0.5,[27,0.5,[28,0.5,-0.01832,0.03866],[9,4.5,[7,35.5,0.13814,0.43572],-0.01595]],-0.07813],0.04483],-0.08872],-0.11686]]]],[7,1.5,[9,9.5,[6,5.5,0.18769,-0.11933],1.10771],[7,12.5,[19,8.5,[6,0.5,0.04785,[6,12.5,-0.00115,[4,0.5,0.02718,-0.04662]]],[8,0.3636364,[19,11.5,-0.12852,[8,0.0833333,-0.01361,0.05631]],-0.0142]],-0.00298]],[34,0.5,0.00117,[13,0.5,[22,0.5,[14,0.5,[0,0.5,[8,0.7372881,0.00771,[30,0.5,-0.08808,0.06946]],[35,0.5,-0.01452,[9,3.5,0.12233,[39,0.5,-0.01145,0.23488]]]],-0.06206],-0.09901],[23,0.5,-0.04414,0.06965]]],[7,54.5,[16,0.5,[7,3.5,-0.01682,0.00247],[2,0.5,-0.00519,[9,5.5,-0.07497,[15,0.5,-0.01573,[6,11.5,-0.00934,0.54702]]]]],[19,8.5,[7,55.5,-0.13584,0.0031],[19,68.5,-0.08455,[23,0.5,-0.02355,0.74683]]]],[31,0.5,[21,0.5,-0.00103,[8,0.7575758,-0.08752,[19,5.5,0.67747,-0.13258]]],[19,0.5,[24,0.5,-0.06226,0.06016],[18,0.5,[5,0.5,[26,0.5,0.00483,0.04153],[14,0.5,[8,0.75,0.10966,-0.13723],-0.03784]],-0.05784]]],[9,1.5,[12,0.5,-0.00273,-0.12165],[24,0.5,-0.00122,[1,0.5,[15,0.5,[18,0.5,[28,0.5,[25,0.5,0.01607,-0.03543],0.04887],[8,0.7,-0.08144,0.62664]],[6,13.5,[19,3.5,-0.07389,0.15212],0.27483]],-0.03277]]],[22,0.5,0.00084,[15,0.5,[6,18.5,[8,0.7142857,[9,5.5,[28,0.5,-0.04526,[19,8.5,0.00187,[7,19.5,-0.06712,0.6618]]],[19,9.5,-0.01477,[7,5.5,0.39154,[28,0.5,0.02948,0.30718]]]],0.10989],-0.06016],0.02738]],[20,0.5,[34,0.5,0.00113,[13,0.5,[22,0.5,[19,8.5,[19,5.5,[14,0.5,0.0066,-0.05954],-0.09276],0.05639],-0.09438],[36,0.5,[23,0.5,-0.02595,[7,17.5,[7,12.5,0.05851,0.45427],-0.05352]],-0.07099]]],-0.1301],[6,0.5,[1,0.5,[9,2.5,[19,18.5,[4,0.5,[7,11.5,0.10061,-0.01191],0.12548],[12,0.5,-0.10192,-0.00391]],[2,0.5,0.02277,[13,0.5,0.01261,-0.0936]]],[9,3.5,[7,14.5,0.14177,-0.01022],-0.04476]],-0.0016],[7,1.5,[24,0.5,[9,9.5,-0.11793,0.38553],0.1521],[7,28.5,[11,0.5,0.00183,-0.045],[5,0.5,[27,0.5,[19,94.5,[19,10.5,-0.01232,-0.04997],0.02442],0.03724],[8,0.075,0.10693,[19,9.5,0.04165,-0.09141]]]]],[16,0.5,0.001,[6,27.5,[0,0.5,[12,0.5,[5,0.5,-0.01108,0.05302],[9,3.5,-0.07358,[7,15.5,-0.13185,1.19687]]],[14,0.5,[10,0.5,-0.01389,0.119],[19,14.5,0.0702,[19,26.5,0.60027,0.13896]]]],-0.05907]],[20,0.5,[9,1.5,[12,0.5,[24,0.5,[19,24.5,[36,0.5,[6,23.5,[6,2.5,-0.08544,0.08493],-0.11965],-0.11346],-0.10757],-0.07767],-0.12044],[24,0.5,-0.00096,[1,0.5,[14,0.5,0.0188,-0.02244],-0.02898]]],-0.1301],[17,0.5,0.00031,[0,0.5,[26,0.5,[6,19.5,[10,0.5,[16,0.5,[18,0.5,[7,32.5,[7,16.5,[24,0.5,-0.00536,0.21213],[8,0.4,0.2201,0.745]],-0.0946],-0.07392],-0.08818],-0.14144],-0.11435],-0.10332],-0.0811]],[22,0.5,0.00076,[15,0.5,[6,18.5,[8,0.7142857,[36,0.5,-0.00751,[8,0.0333333,0.06413,-0.10942]],[9,7.5,[23,0.5,[19,14.5,[8,0.7272727,0.3407,0.02986],[19,17.5,1.11016,-0.035]],-0.13543],-0.13749]],-0.05529],0.02377]],[31,0.5,[21,0.5,-0.0009,[6,11.5,-0.10033,[7,29.5,[24,0.5,0.1979,-0.08549],[19,6.5,0.16967,1.10367]]]],[19,0.5,[25,0.5,[24,0.5,[9,2.5,[7,20.5,-0.01631,0.70067],-0.05317],0.08275],-0.13722],0.01217]],[19,99.5,[19,26.5,[25,0.5,[19,10.5,0.00276,[6,3.5,0.01885,[5,0.5,[9,5.5,-0.02778,0.01392],-0.08145]]],[19,0.5,-0.08638,[3,0.5,-0.00207,-0.12617]]],-0.05779],[8,0.3142857,[17,0.5,0.02039,-0.10264],-0.00743]],[7,12.5,[19,8.5,[6,22.5,0.00453,0.03458],[8,0.78125,0.00162,[2,0.5,[1,0.5,-0.05703,[8,0.8275862,-0.09318,[19,9.5,[8,0.8888889,0.32836,1.83865],0.07144]]],[19,75.5,[28,0.5,-0.0341,0.42189],0.21079]]]],-0.00261],[34,0.5,0.00097,[13,0.5,[22,0.5,[19,8.5,[19,5.5,[0,0.5,-0.00732,[7,2.5,0.40894,[35,0.5,-0.05377,0.04812]]],-0.08813],0.04994],-0.08941],[2,0.5,[36,0.5,[23,0.5,-0.01616,0.09333],-0.06025],-0.10697]]],[7,1.5,[6,5.5,0.13766,-0.10268],[7,83.5,[17,0.5,0.00055,[10,0.5,[18,0.5,[34,0.5,[0,0.5,0.05523,-0.04522],-0.1071],-0.09966],-0.13101]],[15,0.5,-0.07234,[6,12.5,-0.13402,[8,0.2083333,1.11632,-0.13138]]]]],[20,0.5,[26,0.5,-0.00119,[6,10.5,[2,0.5,0.00173,-0.05684],[9,5.5,[19,5.5,[7,2.5,-0.13332,[24,0.5,0.01928,[8,0.25,0.68704,[8,0.6833333,0.013,0.18982]]]],-0.05773],[18,0.5,0.05964,0.45737]]]],-0.13009],[6,0.5,0.00661,[14,0.5,[12,0.5,[3,0.5,[4,0.5,[15,0.5,-0.00221,0.01891],-0.03437],[23,0.5,-0.04749,0.0649]],-0.04109],[3,0.5,[4,0.5,[13,0.5,-0.02148,[1,0.5,0.02282,0.11869]],0.06562],0.07226]]],[11,0.5,[10,0.5,[0,0.5,[18,0.5,0.00302,-0.0599],-0.01875],[0,0.5,[8,0.8275862,-0.06909,0.30829],[17,0.5,[9,1.5,0.02795,0.15139],-0.11655]]],[0,0.5,-0.13186,[7,4.5,0.43975,[8,0.075,0.41954,0.0265]]]],[35,0.5,0.00072,[23,0.5,[13,0.5,[0,0.5,[8,0.0243902,0.02126,[24,0.5,-0.04065,0.03315]],[9,3.5,0.0758,[39,0.5,-0.03642,0.13112]]],-0.03536],[7,9.5,-0.03157,[8,0.3461538,-0.01772,[6,17.5,0.2545,0.05623]]]]],[8,0.9677419,[36,0.5,0.00089,[8,0.7407407,-0.01271,[3,0.5,[12,0.5,[9,4.5,[9,3.5,0.05069,0.18178],[19,7.5,[38,0.5,-0.07667,[8,0.7653061,0.44725,0.04204]],[8,0.7777778,0.53793,0.06643]]],-0.04455],-0.10659]]],-0.13048]],[-3.234665745764724,[7,1.5,[6,28.5,[20,0.5,[6,18.5,1.52092,1.00107],0.86751],0.44631],[7,3.5,[6,15.5,[12,0.5,[9,5.5,0.34184,0.6436],-0.09206],0.09162],[25,0.5,[9,2.5,-0.12766,[15,0.5,-0.02906,-0.1007]],0.12588]]],[7,3.5,[25,0.5,[8,0.9,[12,0.5,[13,0.5,[34,0.5,0.21898,0.57232],-0.02799],-0.10071],0.01885],[6,38.5,0.33525,0.11558]],[25,0.5,[9,2.5,-0.1261,[15,0.5,[8,0.1304348,-0.08693,-0.01217],-0.09684]],0.09667]],[7,3.5,[25,0.5,[12,0.5,[8,0.9230769,0.14401,-0.00787],-0.088],[2,0.5,0.22551,0.07584]],[9,2.5,-0.12024,[25,0.5,[16,0.5,[22,0.5,-0.06142,0.02558],[7,6.5,0.18622,0.00567]],[16,0.5,0.06115,0.23696]]]],[7,3.5,[25,0.5,[9,5.5,0.03626,0.14572],0.15478],[9,2.5,-0.11812,[25,0.5,[15,0.5,[7,20.5,[24,0.5,0.01135,-0.09651],-0.05784],[11,0.5,-0.1013,[0,0.5,-0.08098,0.79884]]],[24,0.5,0.09089,-0.0415]]]],[7,3.5,[9,2.5,-0.02593,[0,0.5,[25,0.5,0.07898,0.14056],0.02421]],[9,2.5,-0.11588,[25,0.5,[15,0.5,[8,0.1304348,-0.07825,[6,14.5,[24,0.5,[9,4.5,-0.00051,0.07179],-0.0896],-0.03642]],-0.08697],0.0546]]],[7,3.5,[6,38.5,[9,2.5,-0.01512,[23,0.5,0.08421,0.19942]],-0.01297],[9,2.5,-0.1135,[16,0.5,[22,0.5,[25,0.5,[15,0.5,-0.04097,-0.09993],0.02236],0.03553],[7,10.5,[39,0.5,0.10207,0.39619],0.01327]]]],[25,0.5,[9,2.5,[12,0.5,-0.03058,-0.12801],[7,5.5,[34,0.5,[6,24.5,0.04658,-0.02931],[13,0.5,0.2087,-0.08053]],[22,0.5,[16,0.5,-0.05274,0.01034],0.02503]]],[24,0.5,[8,0.173913,-0.01429,0.08242],-0.01865]],[7,4.5,[6,10.5,0.10592,[25,0.5,0.00999,0.06395]],[9,2.5,[12,0.5,-0.02721,-0.12599],[25,0.5,[7,20.5,[6,17.5,[8,0.1818182,-0.05021,[34,0.5,0.01314,[13,0.5,0.17485,-0.06291]]],-0.04248],-0.05395],0.0307]]],[9,2.5,[25,0.5,-0.10843,0.03009],[7,5.5,[15,0.5,[37,0.5,0.04931,0.22858],-0.03414],[15,0.5,[24,0.5,[8,0.125,-0.05556,[6,26.5,0.02764,-0.04127]],-0.0816],[10,0.5,-0.08185,[0,0.5,-0.07179,0.39938]]]]],[9,2.5,[12,0.5,0.00297,[20,0.5,-0.12675,0.03328]],[7,8.5,[6,10.5,0.08004,[25,0.5,0.00189,0.04653]],[9,5.5,[20,0.5,[11,0.5,-0.04367,[0,0.5,-0.0886,0.38423]],0.07498],[13,0.5,0.0245,-0.09326]]]],[14,0.5,[25,0.5,[9,5.5,[20,0.5,[12,0.5,[7,13.5,[6,9.5,0.04312,-0.01679],-0.04648],-0.12154],0.06996],[13,0.5,[34,0.5,0.01857,0.12919],-0.08583]],[3,0.5,[6,37.5,0.04011,-0.03111],0.13255]],-0.1231],[14,0.5,[7,5.5,[6,33.5,[16,0.5,0.03236,0.15873],-0.01964],[22,0.5,[25,0.5,[12,0.5,[34,0.5,-0.03439,[13,0.5,[10,0.5,0.05,[0,0.5,-0.04003,0.57597]],-0.07448]],-0.11385],0.01768],0.0306]],-0.12165],[14,0.5,[7,20.5,[24,0.5,[15,0.5,[6,36.5,[9,3.5,[9,1.5,-0.10035,0.00656],[19,0.5,-0.04192,[34,0.5,[16,0.5,0.03391,[2,0.5,0.07618,0.27142]],0.11684]]],-0.03053],-0.04156],-0.05756],-0.03359],-0.1201],[14,0.5,[25,0.5,[9,5.5,[10,0.5,[15,0.5,[9,2.5,-0.08176,[24,0.5,[8,0.1538462,-0.05992,-0.0004],-0.09709]],-0.08203],[0,0.5,-0.04747,0.19492]],[13,0.5,0.02433,-0.07826]],[34,0.5,0.02439,0.12158]],-0.11843],[14,0.5,[7,15.5,[6,13.5,[19,0.5,-0.04183,[24,0.5,0.04566,-0.03332]],[7,3.5,[0,0.5,0.02308,-0.04273],[19,4.5,0.01748,-0.04009]]],[7,31.5,[20,0.5,[12,0.5,-0.01043,-0.12106],0.06897],-0.04877]],-0.11662],[14,0.5,[25,0.5,[9,7.5,[24,0.5,[15,0.5,[9,1.5,-0.11605,[8,0.137931,-0.05511,[6,17.5,0.02111,-0.01959]]],[10,0.5,-0.07034,0.05482]],-0.08615],0.04732],[37,0.5,[1,0.5,0.02652,-0.0253],0.12283]],-0.11466],[14,0.5,[7,4.5,[16,0.5,[23,0.5,0.01172,0.07723],0.15613],[36,0.5,[6,31.5,[24,0.5,[8,0.1538462,-0.04481,[15,0.5,[9,2.5,-0.05799,0.01401],-0.04513]],-0.06667],-0.06215],[7,8.5,0.11047,0.01728]]],-0.11253],[14,0.5,[19,0.5,[17,0.5,-0.05309,[0,0.5,-0.13535,0.74627]],[34,0.5,[25,0.5,[9,5.5,[20,0.5,[12,0.5,-0.02016,-0.11488],0.05183],0.01048],[16,0.5,0.01373,0.10938]],[12,0.5,0.06987,-0.07341]]],-0.11022],[14,0.5,[6,38.5,[8,0.1449275,[11,0.5,-0.0433,[0,0.5,-0.08815,0.34694]],[24,0.5,[15,0.5,[30,0.5,[34,0.5,[9,1.5,-0.0949,0.0174],0.06285],-0.02077],[1,0.5,-0.04496,0.05488]],-0.0479]],-0.04581],-0.10772],[14,0.5,[7,30.5,[6,24.5,[19,0.5,-0.0361,[34,0.5,[15,0.5,[24,0.5,0.01726,-0.03763],-0.0271],[12,0.5,[9,1.5,0.64217,0.05634],-0.07628]]],-0.017],-0.03853],[17,0.5,-0.11793,[29,0.5,0.08609,2.25155]]],[14,0.5,[25,0.5,[9,4.5,[10,0.5,[20,0.5,[12,0.5,-0.02426,-0.11276],0.03847],[0,0.5,-0.04202,0.1354]],[1,0.5,[15,0.5,[24,0.5,0.00761,-0.07799],-0.057],0.05301]],[3,0.5,0.01291,0.08284]],-0.10263],[14,0.5,[6,38.5,[19,0.5,[17,0.5,[6,3.5,-0.10224,-0.0241],0.20867],[34,0.5,[25,0.5,[9,7.5,[7,14.5,-0.00143,-0.02865],0.03715],[3,0.5,0.01212,0.08716]],[12,0.5,0.04912,-0.06725]]],-0.03985],-0.09952],[14,0.5,[7,31.5,[6,53.5,[37,0.5,[24,0.5,[15,0.5,[8,0.1071429,-0.04281,[6,13.5,0.02253,0.00083]],-0.02881],-0.03968],[12,0.5,0.06272,-0.08932]],-0.06187],-0.03489],[25,0.5,-0.10758,[7,14.5,0.70989,-0.13178]]],[14,0.5,[25,0.5,[9,4.5,[10,0.5,[9,1.5,-0.12165,[15,0.5,-0.01647,-0.07253]],[0,0.5,-0.03661,0.10827]],[16,0.5,-0.00295,[2,0.5,0.02799,0.1435]]],[16,0.5,0.00947,[19,0.5,-0.07972,0.09074]]],-0.093],[14,0.5,[7,4.5,[0,0.5,0.01702,[11,0.5,-0.03207,0.3298]],[19,7.5,[6,3.5,-0.04139,[38,0.5,0.00697,0.05129]],[22,0.5,-0.03581,0.02266]]],[17,0.5,-0.10929,[9,2.5,-0.13117,[0,0.5,-0.02479,1.13307]]]],[9,2.5,[12,0.5,0.03318,[20,0.5,-0.11292,[25,0.5,0.32677,-0.0214]]],[19,0.5,[30,0.5,[0,0.5,-0.03642,0.08173],-0.08692],[16,0.5,[7,30.5,[34,0.5,-0.00014,0.03933],-0.03692],[19,5.5,0.06154,0.01031]]]],[25,0.5,[9,2.5,[12,0.5,0.01836,[20,0.5,-0.12089,0.20263]],[24,0.5,[15,0.5,[9,7.5,-0.00191,0.03578],-0.03757],-0.06219]],[1,0.5,[6,53.5,0.01884,-0.06644],[6,13.5,[9,4.5,-0.03112,0.09462],-0.0636]]],[7,4.5,[23,0.5,[16,0.5,[0,0.5,0.00885,[17,0.5,-0.03776,0.15526]],0.10099],0.05574],[22,0.5,[19,6.5,[6,3.5,-0.04139,[16,0.5,[25,0.5,-0.01469,0.03397],0.04367]],[6,16.5,-0.01655,-0.05391]],0.02313]],[24,0.5,[9,4.5,[7,10.5,0.00068,[0,0.5,[22,0.5,-0.04498,0.01516],[10,0.5,[17,0.5,-0.01553,0.1912],[6,7.5,0.17223,0.01662]]]],[16,0.5,[7,51.5,0.00647,-0.07528],0.03518]],[7,1.5,0.06941,-0.04752]],[6,24.5,[8,0.2045455,[13,0.5,[12,0.5,-0.00321,-0.08206],-0.07723],[6,9.5,0.02244,[24,0.5,[30,0.5,0.00744,-0.02292],[8,0.875,-0.05703,0.05346]]]],[37,0.5,[7,3.5,-0.00481,[19,13.5,-0.01892,-0.05838]],0.05467]],[6,53.5,[14,0.5,[19,0.5,[30,0.5,[8,0.0294118,-0.12736,[0,0.5,-0.01389,0.09365]],-0.08085],[37,0.5,[9,3.5,-0.01292,0.00566],0.04289]],[22,0.5,[0,0.5,-0.11826,[9,2.5,-0.13041,0.23784]],1.03247]],-0.05258],[25,0.5,[18,0.5,[9,2.5,[12,0.5,0.02364,[20,0.5,-0.11835,0.14607]],[19,0.5,-0.04061,[19,9.5,[9,7.5,0.00505,0.04684],[20,0.5,[6,27.5,-0.00935,-0.05002],0.08781]]]],-0.10745],[1,0.5,0.01414,-0.02428]],[15,0.5,[24,0.5,[30,0.5,[39,0.5,[7,40.5,0.00574,-0.03746],0.05095],-0.02261],[27,0.5,-0.04279,0.06323]],[1,0.5,[10,0.5,-0.0526,[28,0.5,-0.00955,[30,0.5,0.24054,-0.1531]]],[30,0.5,-0.00605,0.21416]]],[6,33.5,[8,0.1071429,[13,0.5,[5,0.5,-0.02363,0.09888],[17,0.5,-0.09462,0.61586]],[39,0.5,[18,0.5,[10,0.5,0.00137,[0,0.5,-0.02817,[25,0.5,0.07648,0.38711]]],-0.06748],0.03897]],[19,22.5,-0.0066,-0.05083]],[25,0.5,[14,0.5,[3,0.5,[6,31.5,0.00064,-0.03037],[20,0.5,-0.04736,[8,0.4782609,-0.01539,[8,0.5454545,0.86487,0.12191]]]],-0.08821],[23,0.5,[2,0.5,0.01064,[8,0.0789474,[8,0.0638298,0.07342,0.66539],-0.03241]],0.07215]],[15,0.5,[24,0.5,[30,0.5,[37,0.5,0.00364,[7,8.5,0.08315,0.0131]],-0.02],-0.03071],[1,0.5,[10,0.5,[7,3.5,-0.00092,-0.06189],[28,0.5,-0.0125,[30,0.5,0.16807,-0.15105]]],[30,0.5,-0.00494,0.1519]]],[9,4.5,[7,3.5,0.00482,[0,0.5,[22,0.5,[12,0.5,-0.02637,-0.08079],0.00996],[17,0.5,0.01526,0.16092]]],[0,0.5,[16,0.5,0.00527,[19,0.5,-0.06638,0.04187]],[17,0.5,-0.03007,[7,33.5,0.10932,0.53301]]]],[6,53.5,[25,0.5,[18,0.5,[9,7.5,[22,0.5,[12,0.5,[3,0.5,[26,0.5,-0.00842,0.02803],-0.05186],[20,0.5,-0.09857,0.05915]],0.01552],0.02145],-0.10193],[1,0.5,0.01312,[6,13.5,0.02667,-0.05973]]],-0.0432],[7,52.5,[34,0.5,[15,0.5,[24,0.5,0.00187,[7,1.5,0.06029,-0.04333]],[1,0.5,[0,0.5,-0.054,0.00917],0.03384]],[6,1.5,-0.06299,[13,0.5,[26,0.5,0.01978,0.0747],[0,0.5,-0.06356,0.06567]]]],-0.04724],[6,24.5,[8,0.2045455,[13,0.5,[12,0.5,-0.00294,-0.0685],-0.06209],[6,11.5,0.0144,[16,0.5,-0.00339,0.02256]]],[34,0.5,[8,0.9677419,[24,0.5,[9,5.5,-0.02779,0.00196],-0.07876],[4,0.5,0.00286,0.11489]],0.02816]],[7,4.5,[0,0.5,[2,0.5,[23,0.5,0.01062,0.05966],-0.02105],-0.02407],[36,0.5,[22,0.5,[16,0.5,[6,13.5,[0,0.5,-0.01496,[11,0.5,0.01142,0.18817]],-0.03597],[2,0.5,-0.00342,0.06694]],0.01151],0.02011]],[18,0.5,[17,0.5,[14,0.5,[19,0.5,[8,0.0294118,-0.12542,[30,0.5,[23,0.5,0.01706,-0.13776],-0.06587]],[0,0.5,0.00375,[10,0.5,-0.02698,0.07905]]],[25,0.5,-0.10183,0.20958]],[0,0.5,-0.05072,0.14514]],-0.05626],[25,0.5,[18,0.5,-0.00374,-0.09617],[1,0.5,[2,0.5,0.01448,[6,3.5,[5,0.5,[19,24.5,-0.02197,0.29837],0.66959],[7,1.5,-0.05754,0.00286]]],[6,15.5,[0,0.5,-0.00084,[19,5.5,0.04294,0.34801]],-0.05782]]],[9,4.5,[7,10.5,0.00019,[8,0.0243902,-0.09173,-0.0145]],[1,0.5,[15,0.5,[0,0.5,[24,0.5,0.00885,-0.03175],[17,0.5,-0.0294,[16,0.5,0.04239,0.27243]]],[7,2.5,0.07789,-0.04117]],[8,0.9333333,0.03865,-0.05984]]],[39,0.5,[7,4.5,[16,0.5,[23,0.5,0.00098,0.03645],0.07703],[22,0.5,[12,0.5,[19,6.5,[9,2.5,[7,6.5,0.34579,0.05432],-0.00122],[6,16.5,-0.00894,-0.0396]],[20,0.5,-0.09642,8e-05]],0.01646]],0.02363],[6,53.5,[25,0.5,[18,0.5,-0.00281,-0.09164],[3,0.5,[4,0.5,[23,0.5,-1e-05,0.05677],0.04625],[7,28.5,[7,7.5,[19,6.5,-0.02536,0.0734],[7,14.5,[19,5.5,0.37961,0.07144],0.04135]],-0.11022]]],-0.03652],[7,52.5,[16,0.5,-0.00147,[2,0.5,[7,4.5,[26,0.5,0.05193,0.2564],[39,0.5,-0.00483,0.04957]],0.05938]],[19,5.5,[22,0.5,-0.02008,[19,1.5,-0.13271,[6,16.5,[8,0.0666667,0.14458,0.74417],0.00354]]],-0.07681]],[15,0.5,0.00105,[1,0.5,[0,0.5,[7,6.5,-0.00369,-0.06045],0.01071],[30,0.5,-0.00864,[8,0.9180328,[6,9.5,[6,4.5,-0.00991,[19,5.5,[9,5.5,0.3049,-0.13891],[9,4.5,-0.13301,0.67077]]],0.01221],0.44394]]]],[9,7.5,[22,0.5,[7,8.5,[31,0.5,[6,8.5,0.03029,0.00142],-0.03308],[8,0.4666667,[8,0.2916667,[12,0.5,[2,0.5,-0.01831,0.03275],-0.09218],0.01219],-0.02649]],0.01415],[13,0.5,[19,2.5,0.05512,0.00635],-0.08927]],[6,53.5,[25,0.5,[3,0.5,[18,0.5,[12,0.5,0.00118,[20,0.5,-0.08406,0.01478]],-0.09267],-0.03208],[1,0.5,[2,0.5,[14,0.5,0.01304,0.26548],[8,0.0789474,0.14319,-0.02407]],[7,1.5,-0.04817,0.01737]]],-0.03225],[24,0.5,[6,3.5,[19,1.5,-0.05343,[8,0.4285714,-0.004,0.21349]],0.00217],[6,6.5,[19,4.5,[6,5.5,0.04575,[7,29.5,[7,7.5,0.50234,0.02474],0.60814]],-0.05056],[8,0.8792156,-0.04996,[8,0.8888889,0.22012,0.0024]]]],[34,0.5,[15,0.5,-0.00035,[1,0.5,-0.03255,[9,4.5,-0.03992,[8,0.9230769,[0,0.5,0.02436,0.27148],0.40087]]]],[13,0.5,[18,0.5,[26,0.5,0.0099,0.05527],0.6185],[0,0.5,-0.06248,[9,3.5,0.15463,-0.01026]]]],[7,52.5,[16,0.5,-0.00134,[25,0.5,[6,3.5,-0.03969,[5,0.5,[21,0.5,[7,50.5,[9,4.5,-0.00787,[2,0.5,0.02035,0.08678]],0.31841],0.43384],-0.06257]],[9,1.5,0.45641,0.03845]]],[19,5.5,0.00015,-0.07156]],[6,24.5,[9,10.5,[6,3.5,[7,2.5,0.2334,[2,0.5,[11,0.5,-0.02888,0.0957],[5,0.5,0.01896,0.20528]]],0.00303],0.05363],[19,9.5,[29,0.5,0.01068,-0.0321],[7,1.5,[20,0.5,0.01652,-0.02093],-0.03297]]],[39,0.5,[7,50.5,[6,13.5,0.00411,[0,0.5,-0.00135,[17,0.5,-0.03262,0.10577]]],-0.03737],[7,13.5,[25,0.5,[9,2.5,-0.13209,0.03429],[35,0.5,[9,3.5,0.34901,0.10042],-0.11904]],[7,89.5,-0.00779,0.53363]]],[24,0.5,[30,0.5,0.00212,[29,0.5,[19,0.5,-0.05966,[8,0.9375,0.01542,[6,44.5,-0.05445,0.15673]]],-0.05426]],[27,0.5,[7,1.5,0.05391,-0.03715],[10,0.5,[16,0.5,-0.00732,[28,0.5,0.06646,0.67835]],0.41205]]],[9,4.5,[28,0.5,[15,0.5,[1,0.5,-0.00196,-0.02899],-0.0398],[12,0.5,0.03229,-0.03756]],[0,0.5,0.00551,[17,0.5,-0.02091,[35,0.5,[8,0.8666667,[18,0.5,[8,0.1666667,0.34475,0.11223],-0.13809],-0.14022],-0.16239]]]],[37,0.5,[7,50.5,-0.00055,-0.03731],[30,0.5,[7,58.5,[20,0.5,[7,8.5,[8,0.6153846,[9,7.5,0.07737,0.32619],0.02916],0.01062],-0.06798],[8,0.037037,[6,0.5,-0.13194,1.35077],[39,0.5,0.00237,0.54863]]],-0.04]],[25,0.5,[24,0.5,-0.00187,-0.03726],[3,0.5,[1,0.5,0.00553,[6,13.5,[9,4.5,-0.0304,0.04285],[6,47.5,-0.04958,0.12508]]],[36,0.5,[7,26.5,[7,23.5,0.02954,0.27736],-0.14112],[19,1.5,0.00203,0.25763]]]],[6,53.5,[34,0.5,[15,0.5,0.0002,[19,1.5,-0.10945,[1,0.5,[7,2.5,0.0571,[0,0.5,-0.04906,[13,0.5,0.0128,2.06419]]],0.02681]]],[8,0.0444444,[7,8.5,0.3041,-0.07089],0.01281]],[19,38.5,-0.01059,-0.08746]],[18,0.5,[10,0.5,-0.00056,[1,0.5,[0,0.5,[9,1.5,0.21984,-0.04197],[25,0.5,0.05375,0.18591]],-0.09751]],[10,0.5,[25,0.5,-0.08273,[6,7.5,[19,4.5,0.15408,0.46862],[9,4.5,0.10702,-0.11163]]],-0.13869]],[9,7.5,[22,0.5,[7,3.5,0.00378,[16,0.5,[6,12.5,[0,0.5,-0.01005,[11,0.5,[35,0.5,-0.0037,0.08682],[15,0.5,0.2239,0.02046]]],-0.02682],0.00689]],0.01299],[13,0.5,[19,7.5,0.02951,-0.00407],-0.08408]],[9,4.5,-0.00408,[1,0.5,0.00035,[8,0.9333333,[7,3.5,[0,0.5,[6,33.5,0.06738,0.428],-0.09564],[6,21.5,[8,0.7857143,[12,0.5,0.02679,-0.14157],[19,12.5,0.09908,0.43238]],-0.03346]],[30,0.5,-0.06513,0.09436]]]],[6,3.5,[7,2.5,0.19786,[19,21.5,-0.02533,[9,3.5,[7,5.5,0.39309,-0.1011],[22,0.5,0.02372,[6,1.5,[7,16.5,0.69441,0.1806],0.09214]]]]],[6,7.5,[0,0.5,0.00586,0.04276],[24,0.5,-0.00021,-0.0274]]],[39,0.5,-0.0009,[7,13.5,[3,0.5,0.02493,[19,2.5,[8,0.6,0.17535,-0.09779],[9,5.5,[6,26.5,[6,14.5,0.44826,0.04035],0.78482],0.0011]]],[7,16.5,-0.05829,[9,7.5,-0.0022,[9,8.5,0.22442,-0.06954]]]]],[25,0.5,[3,0.5,[19,9.5,[12,0.5,0.00669,[0,0.5,-0.0559,[8,0.8888889,0.03916,[8,0.902439,2.61822,0.21881]]]],[20,0.5,-0.0123,0.05696]],[20,0.5,-0.03524,[6,11.5,-0.04181,[19,11.5,0.12806,0.48628]]]],0.00421],[18,0.5,[10,0.5,-0.00043,[1,0.5,[0,0.5,[31,0.5,-0.02815,0.3199],0.06131],-0.09315]],[10,0.5,[25,0.5,-0.07798,[6,19.5,[7,9.5,0.37617,[9,3.5,-0.13991,[6,7.5,0.17488,-0.01268]]],-0.13744]],-0.13886]],[6,53.5,[8,0.9772727,[30,0.5,0.00111,[19,0.5,-0.05793,[6,43.5,[8,0.9285714,[23,0.5,[29,0.5,[8,0.9230769,0.01683,0.18699],[10,0.5,-0.05173,0.18758]],-0.08414],-0.04505],0.18636]]],0.04395],[19,38.5,-0.0084,-0.08217]],[7,31.5,0.00069,[19,91.5,[19,12.5,[3,0.5,[7,32.5,-0.07179,[5,0.5,-0.0011,[23,0.5,[9,2.5,[26,0.5,0.06969,1.84853],0.0193],[6,11.5,0.14802,0.97904]]]],[8,0.5652174,-0.09239,0.44621]],-0.06579],0.05269]],[36,0.5,[7,4.5,[8,0.8125,[38,0.5,[6,16.5,0.02755,0.1984],-0.09353],[10,0.5,[0,0.5,[2,0.5,0.00659,-0.02643],[14,0.5,-0.02666,0.47244]],0.12657]],[8,0.625,-0.00155,[19,5.5,0.00142,-0.03127]]],0.00947],[15,0.5,0.0007,[19,0.5,-0.09914,[34,0.5,[5,0.5,[7,17.5,[8,0.0714286,0.3814,[9,4.5,[28,0.5,[22,0.5,-0.0522,[19,20.5,0.26372,-0.1332]],0.06888],0.02349]],[7,99.5,-0.03926,0.78623]],-0.08578],0.03518]]],[25,0.5,-0.00248,[27,0.5,[3,0.5,0.00374,[6,3.5,-0.14295,[36,0.5,[7,26.5,[7,23.5,0.03604,0.27007],-0.14006],0.18312]]],[4,0.5,[5,0.5,[37,0.5,-0.04451,0.13127],0.07384],[6,7.5,0.24666,0.00449]]]],[16,0.5,-0.00133,[6,32.5,[6,19.5,[7,4.5,[28,0.5,0.04476,0.23027],[2,0.5,-0.00612,0.04482]],[13,0.5,0.04677,-0.06562]],[26,0.5,[8,0.75,-0.1005,[8,0.7857143,0.14948,-0.03933]],[6,45.5,0.16431,-0.13684]]]],[22,0.5,-0.00123,[7,7.5,[19,2.5,[28,0.5,0.11263,-0.04587],[23,0.5,-0.05492,[8,0.7653061,-0.01642,[8,0.8478261,0.52171,-0.06583]]]],[19,92.5,0.00794,[8,0.1891892,[7,33.5,[8,0.1666667,0.18182,0.56768],-0.02224],0.04107]]]],[6,3.5,[7,2.5,0.15604,[12,0.5,[13,0.5,[3,0.5,[29,0.5,[25,0.5,-0.00146,[7,22.5,-0.0164,[16,0.5,0.06414,0.2661]]],-0.04022],[5,0.5,-0.11276,[8,0.037037,0.70331,-0.13736]]],-0.06194],-0.10723]],0.00071],[24,0.5,0.00049,[19,0.5,-0.1021,[28,0.5,[8,0.8792156,[6,6.5,0.01632,-0.04453],[8,0.8888889,0.21992,[2,0.5,-0.0168,0.15604]]],[25,0.5,[9,1.5,0.77729,-0.07184],[29,0.5,[8,0.5,0.41435,0.09207],0.051]]]]],[9,3.5,[17,0.5,[8,0.0444444,-0.08761,[19,14.5,[21,0.5,-0.00044,[8,0.4358974,-0.07058,0.3646]],-0.0214]],[20,0.5,[19,8.5,[8,0.8275862,0.10484,[6,39.5,0.55108,-0.13692]],-0.00611],-0.09676]],[14,0.5,0.00167,-0.13345]],[18,0.5,0.00013,[10,0.5,[25,0.5,[4,0.5,[37,0.5,[34,0.5,[3,0.5,-0.11293,0.2901],0.33034],[39,0.5,-0.13172,1.12128]],[6,8.5,-0.13188,1.20956]],[6,19.5,[7,11.5,0.20953,0.03275],-0.13655]],-0.13781]],[7,52.5,0.00021,[19,15.5,[7,62.5,[17,0.5,-0.05187,0.3837],[6,23.5,[7,65.5,[2,0.5,[19,5.5,[6,11.5,[9,2.5,1.77043,0.01505],0.54958],-0.13293],0.61951],[9,6.5,-0.02596,0.15251]],-0.10305]],-0.08183]],[24,0.5,0.00045,[7,1.5,0.04191,[26,0.5,[1,0.5,[31,0.5,-0.04747,[9,6.5,0.00105,0.19129]],[9,4.5,-0.08351,[0,0.5,[7,3.5,0.23681,[34,0.5,-0.04552,0.23925]],[8,0.4285714,0.76183,0.0148]]]],0.03196]]],[30,0.5,0.00082,[19,0.5,-0.04941,[29,0.5,[7,2.5,[19,1.5,-0.03384,0.06178],[8,0.9259259,[23,0.5,[21,0.5,[9,4.5,[25,0.5,-0.02675,0.06686],0.03655],0.32923],-0.12806],[6,53.5,0.46848,-0.02486]]],-0.03822]]],[15,0.5,0.00065,[19,0.5,-0.09371,[5,0.5,[7,14.5,[22,0.5,0.00564,[36,0.5,[8,0.7619048,-0.02224,0.32888],0.7711]],[24,0.5,-0.02923,[6,10.5,-0.1332,0.74005]]],[3,0.5,-0.09227,[7,18.5,0.06567,1.2269]]]]],[18,0.5,[10,0.5,[9,1.5,-0.08103,-1e-05],[1,0.5,0.03018,-0.08848]],[10,0.5,[25,0.5,-0.0701,[6,19.5,[7,9.5,0.18745,[9,3.5,-0.1394,[9,4.5,0.18598,[0,0.5,0.09391,-0.14555]]]],-0.13573]],-0.1369]],[6,38.5,0.00054,[19,17.5,[8,0.9,-0.01211,[8,0.9333333,[8,0.9285714,0.0553,[6,53.5,0.35897,-0.13461]],[13,0.5,[23,0.5,-0.01115,0.15694],[19,3.5,[9,4.5,-0.09231,[8,0.952381,-0.13419,0.43262]],0.40107]]]],-0.04264]],[6,3.5,[7,2.5,0.13051,[19,21.5,[12,0.5,-0.01826,-0.10762],[9,2.5,-0.13231,0.02835]]],[6,8.5,[28,0.5,[21,0.5,0.00502,-0.08659],[17,0.5,[23,0.5,0.03689,-0.08788],[8,0.3142857,0.03401,0.47748]]],-0.00132]]],[-3.5559045243356846,[9,0.9583333,[8,1.5,-0.09847,[30,0.5,[12,0.8973684,[20,0.5,0.00048,-0.10099],0.14794],[29,0.5,[8,9.5,0.09116,[18,0.5,[6,0.5,[7,8.5,0.21445,2.16738],0.21523],0.73349]],[8,9.5,0.46598,1.36219]]]],3.26635],[8,1.5,-0.09468,[30,0.5,[12,0.6742424,-0.07253,[8,2.5,[26,0.5,[22,0.5,0.12174,0.38617],0.47475],[26,0.5,[20,0.5,[28,0.5,-0.0065,0.08846],-0.09305],0.14896]]],[29,0.5,[8,9.5,0.07415,0.17584],0.27399]]],[8,1.5,-0.09073,[12,0.575188,-0.08285,[30,0.5,[8,2.5,0.14434,[26,0.5,[20,0.5,[7,3.5,[17,0.5,0.03723,0.35721],[19,0.5,-0.03064,0.09615]],-0.09649],[10,0.5,0.17729,0.02726]]],[18,0.5,0.10607,0.22449]]]],[8,1.5,[12,0.0714286,-0.13279,-0.06808],[12,0.575188,[8,9.5,-0.09496,0.07026],[30,0.5,[26,0.5,[20,0.5,[17,0.5,0.00247,[7,3.5,[7,2.5,0.01885,0.38498],[19,0.5,0.01475,0.22969]]],-0.09267],0.10233],0.09675]]],[9,0.0625,[12,0.6282895,-0.12997,[8,1.5,-0.07778,0.01625]],[12,0.575188,[30,0.5,-0.09732,0.03081],[7,3.5,[22,0.5,0.06494,[11,0.0513158,0.27093,0.05699]],[19,0.5,[26,0.5,[30,0.5,-0.02869,0.05041],0.09338],0.08295]]]],[9,0.0555556,[12,0.6043478,-0.13008,-0.06202],[12,0.5108696,-0.086,[30,0.5,[11,0.0930736,[22,0.5,[12,0.787594,-0.01909,0.05301],0.14262],-0.0336],[29,0.5,[6,0.5,0.11084,[18,0.5,0.01865,0.11754]],[17,0.5,0.11563,0.533]]]]],[8,1.5,[12,0.0714286,-0.13192,[9,0.1428571,-0.05814,[7,2.5,1.43495,0.0812]]],[12,0.575188,-0.06497,[8,2.5,0.09804,[8,9.5,[20,0.5,[42,0.5,[10,1.5,[23,0.5,0.01707,0.12508],-0.0519],-0.10413],-0.06033],0.05922]]]],[9,0.0526316,[12,0.6043478,-0.12982,-0.05777],[12,0.5108696,[14,0.5,-0.08736,0.28578],[7,3.5,0.04945,[6,1.5,[27,0.5,[11,0.0488095,0.12495,-0.00118],0.53561],[20,0.5,[19,0.5,[26,0.5,-0.0216,0.05843],0.06562],-0.07782]]]]],[8,1.5,[12,0.0714286,-0.13149,[13,0.5,[1,0.5,-0.0682,0.0407],[0,0.5,-0.08175,[33,6.5,0.25643,1.02332]]]],[12,0.6742424,[30,0.5,-0.0528,0.03892],[8,3.5,[22,0.5,0.05226,0.15567],[9,0.173913,-0.02921,0.02807]]]],[9,0.0526316,[12,0.6043478,-0.12893,[31,1.5,-0.06552,0.04051]],[12,0.5108696,[34,0.5,-0.08673,[0,0.5,-0.06744,[8,3.5,0.67061,0.09388]]],[11,0.1026316,[22,0.5,[6,13.5,0.03171,-0.01376],0.09242],[30,0.5,-0.03224,0.03459]]]],[9,0.046875,-0.06865,[12,0.5108696,-0.07213,[11,0.7207792,[8,2.5,0.05345,[18,0.5,[21,0.5,[28,0.5,[30,0.5,[12,0.9069264,-0.05477,0.01246],0.03374],[20,0.5,[8,5.5,0.17934,0.0368],-0.02839]],-0.0823],0.05704]],-0.1161]]],[12,0.4361413,[14,0.5,-0.1254,0.37765],[30,0.5,[26,0.5,[20,0.5,[9,0.0625,-0.0577,[42,0.5,0.00844,-0.09128]],[27,0.5,-0.11312,[42,0.5,[6,0.5,1.85842,[29,0.5,0.15833,1.39167]],-0.06142]]],0.03932],0.03368]],[12,0.3095238,-0.13102,[6,13.5,[11,0.7207792,[22,0.5,[30,0.5,[42,0.5,[26,0.5,[20,0.5,-0.0012,-0.0829],0.05007],-0.08986],0.03604],[11,0.0513158,0.09405,0.0058]],-0.11437],[8,9.5,[23,0.5,-0.04729,0.03448],0.053]]],[12,0.3095238,-0.13089,[11,0.6904762,[6,7.5,[6,6.5,[30,0.5,0.00283,0.04075],[8,1.5,[7,13.5,0.38568,[7,15.5,2.50975,0.86251]],0.07843]],[7,3.5,0.02116,[19,0.5,-0.04421,[40,0.5,0.01522,0.36276]]]],-0.11495]],[12,0.3095238,-0.13078,[9,0.0294118,-0.06595,[22,0.5,[8,9.5,[40,0.5,[42,0.5,[6,5.5,[6,4.5,0.0058,0.10658],-0.02373],-0.10395],[15,0.5,0.21263,-0.04194]],0.02575],[11,0.0513158,[23,0.5,0.0475,0.17688],-0.00182]]]],[12,0.3095238,-0.13069,[11,0.7207792,[23,0.5,[30,0.5,[26,0.5,[20,0.5,[7,3.5,0.02496,[19,0.5,-0.03656,0.02576]],[27,0.5,-0.11092,[8,11.5,0.0072,0.37972]]],0.02597],0.01828],[8,4.5,0.08799,0.00339]],-0.1132]],[12,0.3095238,-0.1306,[6,19.5,[11,0.6306818,[22,0.5,[6,0.5,[7,4.5,[7,1.5,0.04581,-0.11929],0.07318],[7,3.5,0.02014,[12,0.6282895,-0.06665,[40,0.5,-0.01285,0.10169]]]],0.03801],-0.09182],[31,0.5,-0.05412,0.00153]]],[12,0.3095238,-0.13053,[11,0.7207792,[31,2.5,[6,27.5,[18,0.5,[21,0.5,[26,0.5,[19,0.5,[7,3.5,0.01399,[6,0.5,0.03992,-0.03001]],0.03599],0.04318],-0.07935],[4,0.5,0.02591,0.14957]],-0.04525],0.06328],-0.10883]],[12,0.3095238,-0.13047,[9,0.0294118,-0.05708,[23,0.5,[8,9.5,[42,0.5,[20,0.5,[40,0.5,[6,11.5,[6,10.5,0.00754,0.15009],-0.02087],0.09801],[27,0.5,-0.09477,-0.00038]],-0.09916],0.01782],[10,1.5,0.05078,-0.05287]]]],[12,0.3095238,-0.13041,[11,0.7207792,[31,1.5,[9,0.046875,-0.04573,[18,0.5,[21,0.5,[11,0.1026316,[20,0.5,[28,0.5,0.00563,0.0452],[8,10.5,-0.07332,0.03572]],-0.01744],-0.07478],[17,0.5,0.03615,-0.10078]]],0.02867],-0.1058]],[12,0.3095238,-0.13036,[11,0.7207792,[22,0.5,[9,0.04,-0.0456,[6,0.5,[7,4.5,[7,1.5,0.0369,-0.1177],0.05289],[7,3.5,0.01059,[12,0.6858553,[18,0.5,-0.06782,0.00098],-0.00458]]]],[8,3.5,0.0587,0.00745]],-0.10277]],[12,0.3095238,-0.13031,[29,0.5,[32,1.5,[6,27.5,[11,0.0930736,[23,0.5,-0.00131,0.04801],[18,0.5,-0.02977,[14,0.5,0.01552,0.30539]]],-0.04297],0.03119],[26,0.5,[30,0.5,-0.02806,[9,0.0333333,0.29474,0.04778]],0.11973]]],[12,0.3095238,-0.13028,[11,0.9545455,[19,0.5,[7,3.5,[29,0.5,0.00433,0.05146],[6,1.5,[27,0.5,0.01738,0.21127],[26,0.5,[30,0.5,[12,0.6282895,-0.09072,-0.03121],0.00642],0.02012]]],[42,0.5,0.03664,-0.07861]],-0.10473]],[12,0.3095238,-0.13024,[31,1.5,[9,0.0294118,-0.06098,[40,0.5,[6,1.5,[27,0.5,[32,1.5,[10,0.5,0.02765,-0.02696],0.08336],0.0702],[7,3.5,0.00631,[12,0.6282895,-0.05826,-0.01347]]],[15,0.5,0.11817,-0.06515]]],0.02125]],[12,0.3095238,-0.13021,[11,0.9545455,[31,2.5,[18,0.5,[21,0.5,[26,0.5,-0.00479,0.02499],-0.07163],[17,0.5,[3,0.5,[24,0.5,[4,0.5,-0.01282,0.12975],0.07447],0.12008],-0.0881]],[9,0.0526316,0.16348,0.02728]],-0.10155]],[12,0.3095238,-0.13019,[19,0.5,[7,3.5,[7,2.5,9e-05,[17,0.5,0.0043,[9,0.173913,0.24149,0.0703]]],[26,0.5,[30,0.5,[27,0.5,[20,0.5,-0.02338,-0.10686],0.08737],0.01329],0.0224]],[20,0.5,0.03165,-0.06848]]],[12,0.3095238,-0.13016,[11,0.9545455,[32,1.5,[29,0.5,[6,27.5,[6,26.5,[8,3.5,0.00842,-0.00991],[9,0.0333333,1.63309,0.12867]],-0.03644],[26,0.5,[30,0.5,-0.02922,0.03766],0.08498]],[20,0.5,0.03703,-0.05838]],-0.09817]],[8,1.5,[1,0.5,[13,0.5,-0.04675,[0,0.5,-0.05589,0.26801]],[17,0.5,0.01977,0.24432]],[8,3.5,[20,0.5,[7,1.5,-0.08073,0.0394],[34,0.5,-0.11987,[12,0.3452381,-0.13172,1.07181]]],[9,0.1666667,-0.03151,0.00187]]],[12,0.3095238,-0.13014,[9,0.0208333,-0.06496,[11,0.541958,[23,0.5,[6,0.5,[32,0.5,[27,0.5,-0.00489,0.07225],0.08099],[31,0.5,[9,0.046875,-0.06116,-0.01125],[20,0.5,0.01074,-0.02451]]],[8,5.5,0.0453,-0.01185]],-0.05908]]],[30,0.5,[42,0.5,[27,0.5,[20,0.5,[28,0.5,[8,4.5,[9,0.0625,-0.02705,0.02019],-0.03298],[8,6.5,[21,0.5,[8,3.5,0.25614,0.08642],-0.07028],0.00058]],-0.09779],[8,3.5,-0.12139,0.13953]],-0.0757],0.01119],[12,0.3095238,-0.13011,[18,0.5,[21,0.5,[11,0.1026316,[31,0.5,[6,11.5,0.00858,-0.02845],0.02035],-0.01451],-0.0658],[17,0.5,[8,2.5,-0.08356,[3,0.5,[24,0.5,[4,0.5,-0.00578,0.11346],0.06542],0.10759]],-0.07905]]],[11,0.9545455,[40,0.5,[13,0.5,[29,0.5,[6,0.5,0.01697,[18,0.5,[21,0.5,[28,0.5,-0.01742,[8,6.5,0.06201,-0.00452]],-0.08397],0.01493]],0.02119],[0,0.5,-0.06892,0.13675]],[9,0.1666667,0.10907,-0.01992]],-0.09338],[19,0.5,[7,3.5,[7,2.5,[17,0.5,0.00729,-0.04858],[9,0.5185185,0.05139,-0.0404]],[6,1.5,[27,0.5,0.0091,[33,4.5,[12,0.6742424,0.36155,0.0518],-0.00708]],[12,0.6858553,-0.04569,-0.01006]]],[20,0.5,0.02481,-0.06103]],[30,0.5,[42,0.5,[41,0.5,[8,1.5,[1,0.5,-0.04083,0.04064],[9,0.7619048,[16,0.5,0.01067,[14,0.5,-0.09348,[8,3.5,[0,0.5,-0.02835,0.29285],-0.03774]]],-0.08557]],-0.07867],-0.06916],[32,0.5,0.00313,0.04601]],[12,0.3095238,-0.13009,[31,2.5,[9,0.0192308,-0.07168,[39,0.5,[32,2.5,[8,9.5,[42,0.5,[20,0.5,-0.0004,-0.03849],-0.07976],[9,0.7619048,0.02718,[7,1.5,0.00171,-0.09259]]],0.04258],-0.05915]],[9,0.0588235,0.10287,0.01718]]],[11,0.9545455,[22,0.5,[8,9.5,[40,0.5,[6,5.5,[6,4.5,[6,3.5,[6,2.5,-0.00217,0.08837],-0.03977],[9,0.0588235,0.44397,0.05339]],-0.0196],0.05434],0.01097],[24,0.5,0.02354,[18,0.5,-0.06249,0.06812]]],-0.0889],[12,0.3095238,-0.13008,[11,0.541958,[32,3.5,[31,2.5,[9,0.0192308,-0.06841,[39,0.5,[29,0.5,[8,3.5,0.00782,-0.0076],[26,0.5,0.00845,0.06315]],[9,0.0217391,0.94774,-0.05718]]],0.02548],[9,0.03125,0.43607,0.06001]],-0.05119]],[19,0.5,[7,3.5,0.00561,[26,0.5,[30,0.5,[8,9.5,[12,0.6282895,-0.08164,-0.02234],[7,6.5,-0.04607,[6,0.5,0.15309,0.03443]]],0.00707],0.01751]],[7,4.5,[9,0.1538462,[7,3.5,1.15378,0.18131],0.02146],0.01074]],[12,0.3095238,-0.13006,[40,0.5,-0.00122,[15,0.5,[20,0.5,[2,0.5,0.05251,[19,0.5,[8,2.5,0.28612,0.01516],0.41414]],-0.08081],[14,0.5,-0.12414,[0,0.5,-0.1097,[7,22.5,0.17341,[32,0.5,0.29054,1.10359]]]]]]],[11,0.9545455,[22,0.5,[6,1.5,0.01266,[7,20.5,[8,1.5,-0.02577,0.0011],-0.02597]],[24,0.5,0.01957,[18,0.5,[29,0.5,[8,2.5,[17,0.5,-0.08552,[6,9.5,-0.00837,0.45031]],-0.09605],0.07833],0.05735]]],-0.08175],[32,1.5,[11,0.9545455,[39,0.5,[26,0.5,[30,0.5,-0.01066,0.00551],[9,0.7857143,[6,3.5,[9,0.0232558,0.97656,0.06055],0.00595],-0.0984]],-0.04713],-0.09835],[20,0.5,0.02223,[34,0.5,-0.07032,[9,0.0294118,3.20038,0.23302]]]],[12,0.3095238,-0.13008,[19,0.5,-0.00241,[42,0.5,[7,4.5,0.08155,[30,0.5,[18,0.5,[2,0.5,-0.0158,0.06541],0.06986],[8,2.5,[6,0.5,[9,0.0416667,[33,4.5,0.6999,2.36882],0.4488],0.15553],0.01047]]],-0.06211]]],[9,0.0185185,-0.05796,[11,0.0889328,[20,0.5,[31,0.5,[9,0.0714286,-0.02902,[8,3.5,0.02995,-0.00281]],[21,0.5,[28,0.5,0.0124,[9,0.0571429,0.46037,0.04911]],-0.0163]],[8,5.5,-0.08021,[17,0.5,0.01457,-0.09257]]],-0.00851]],[18,0.5,[21,0.5,[16,0.5,0.00263,[0,0.5,-0.08756,[8,3.5,[14,0.5,-0.0701,[13,0.5,-0.06708,0.25911]],-0.04159]]],[27,0.5,-0.07007,[26,0.5,0.00296,[29,0.5,[7,34.5,0.16097,2.57661],1.49331]]]],0.01275],[9,0.0208333,-0.04629,[39,0.5,[29,0.5,[11,0.0571895,[20,0.5,0.00752,[9,0.3333333,-0.07296,[12,0.5857843,0.11219,-0.00807]]],-0.01026],0.0154],[8,2.5,[31,1.5,-0.05997,[29,0.5,0.00936,[30,0.5,0.00312,0.60601]]],-0.05818]]],[30,0.5,[9,0.7857143,[7,3.5,[41,0.5,[37,0.5,0.03001,-0.03741],-0.11462],[8,9.5,[42,0.5,[8,5.5,[8,1.5,-0.03087,[34,0.5,[20,0.5,0.00755,-0.07172],0.11918]],-0.03183],-0.1036],0.03313]],-0.09118],0.00669],[40,0.5,[13,0.5,[9,0.1904762,[7,1.5,-0.08231,[37,0.5,-0.0041,-0.05932]],0.00392],[0,0.5,-0.06027,[25,0.5,0.07589,[9,0.1481481,[9,0.0909091,0.19616,0.64644],0.07367]]]],[15,0.5,0.05945,[14,0.5,-0.11994,0.06685]]],[11,0.9545455,[6,0.5,[30,0.5,[7,4.5,-0.11259,[8,10.5,[28,0.5,-0.01396,[33,7.5,0.0382,0.27521]],[7,5.5,0.5105,0.09882]]],[8,2.5,0.2875,0.02802]],[23,0.5,-0.00465,[10,1.5,0.02416,-0.05316]]],-0.07301],[12,0.3095238,-0.13007,[18,0.5,[21,0.5,[4,0.5,[16,0.5,0.00447,[0,0.5,-0.08439,[8,3.5,[6,3.5,0.22545,0.02151],-0.04073]]],-0.03683],[27,0.5,-0.0643,0.03243]],[17,0.5,[8,2.5,-0.07872,0.02153],-0.07723]]],[31,1.5,[6,19.5,[6,18.5,[39,0.5,-0.00014,-0.0595],[9,0.0909091,[7,9.5,0.20289,[8,2.5,[7,20.5,1.37274,0.43562],[8,3.5,0.20467,0.97923]]],0.05837]],[8,9.5,-0.02798,0.03407]],[11,0.2198068,0.0157,-0.01703]],[32,2.5,[11,0.7207792,[31,2.5,[7,31.5,-0.00058,[9,0.173913,[9,0.0689655,-0.0092,-0.0574],[6,11.5,0.01102,[9,0.2121212,0.32879,-0.13502]]]],0.01751],-0.07445],[6,1.5,[7,66.5,[8,9.5,0.10513,-0.03576],0.83148],0.01036]],[9,0.0128205,-0.09171,[19,0.5,[7,3.5,0.00414,[27,0.5,[20,0.5,-0.00582,-0.06855],[8,3.5,-0.1222,[12,0.5477273,[7,13.5,-0.13239,0.43648],0.05329]]]],[11,0.4494949,[10,1.5,0.01232,-0.0437],[11,0.5131579,0.12746,-0.04031]]]],[40,0.5,[13,0.5,-0.00202,[0,0.5,-0.05267,[29,0.5,[8,5.5,0.11821,-0.02965],-0.00975]]],[15,0.5,[0,0.5,[6,4.5,-0.0277,[20,0.5,[9,0.4166667,0.11629,-0.08593],-0.09475]],-0.08907],[14,0.5,-0.11615,0.04975]]],[12,0.3095238,-0.13006,[18,0.5,[21,0.5,[4,0.5,[16,0.5,0.00395,[0,0.5,-0.07788,0.00607]],-0.03299],-0.04657],[2,0.5,[5,0.5,[9,0.7857143,[3,0.5,[24,0.5,0.00769,0.05701],0.08892],-0.03022],-0.05849],-0.05192]]],[30,0.5,[42,0.5,[27,0.5,[20,0.5,[10,1.5,[28,0.5,-0.00287,[15,0.5,[17,0.5,0.01685,[12,0.5857843,0.68401,[8,6.5,0.12599,0.02366]]],-0.07808]],-0.03326],[34,0.5,-0.09506,0.10168]],0.07126],-0.05587],0.00594],[6,0.5,0.01226,[6,2.5,[12,0.6132479,0.04413,-0.02513],[8,22.5,[6,3.5,[9,0.04,[29,0.5,0.49637,1.76808],[8,8.5,0.06559,-0.04013]],[8,9.5,[17,0.5,-0.01211,[20,0.5,0.02245,-0.09036]],0.01459]],0.10605]]],[32,0.5,-0.00316,[30,0.5,[18,0.5,[3,0.5,[4,0.5,0.00245,-0.06164],-0.06063],[4,0.5,0.01615,[9,0.4,[7,5.5,[12,0.6282895,-0.13337,0.67048],0.15136],-0.08043]]],[9,0.0588235,[32,1.5,0.15002,0.00757],0.0201]]],[9,0.0175439,[33,2.5,[7,34.5,1.3788,-0.13079],-0.05683],[8,3.5,[7,1.5,-0.08939,[3,0.5,[20,0.5,[7,3.5,[19,0.5,0.04157,0.32637],0.01015],[34,0.5,-0.11251,[7,4.5,0.81181,0.06885]]],-0.07953]],-0.0031]],[29,0.5,-0.00195,[30,0.5,[27,0.5,-0.01328,[6,15.5,[7,13.5,-0.07566,0.269],[33,6.5,[8,3.5,-0.13643,1.08621],-0.13575]]],[8,1.5,[22,0.5,[6,3.5,0.45121,[26,0.5,0.01633,0.70063]],0.4011],0.01834]]],[39,0.5,[6,7.5,[6,6.5,0.00089,[9,0.030303,0.63601,0.04873]],[6,8.5,-0.03166,[6,9.5,[9,0.0909091,0.30942,0.03981],[6,10.5,-0.03374,-0.00097]]]],[6,12.5,-0.0493,[2,0.5,0.01745,[6,15.5,0.75161,-0.13604]]]],[6,1.5,0.00959,[6,2.5,-0.02842,[22,0.5,-0.00284,[9,0.04,[1,0.5,0.03508,[17,0.5,0.09193,[33,6.5,[9,0.037037,[9,0.0238095,[7,24.5,1.29066,-0.13198],0.02425],0.88169],[7,14.5,1.39984,0.54595]]]],0.00938]]]],[7,20.5,0.00158,[30,0.5,[8,9.5,[35,0.5,-0.01944,-0.07006],0.04298],[12,0.9486842,-0.00957,[6,0.5,0.1911,[2,0.5,[13,0.5,[29,0.5,-0.04502,0.08624],0.14467],[6,2.5,[9,0.0384615,0.78949,0.17798],0.06614]]]]]],[8,1.5,[1,0.5,[9,0.1,[40,0.5,-0.03372,0.06446],0.0803],[17,0.5,0.02231,[30,0.5,[6,14.5,0.00434,0.21865],0.4165]]],[8,2.5,[2,0.5,0.00393,[19,0.5,[33,5.5,0.03006,0.1418],0.20537]],-0.00147]],[11,0.9545455,[32,3.5,-0.00046,[6,0.5,[9,0.047619,0.66082,[9,0.1176471,-0.14185,[11,0.3416667,[8,8.5,0.36987,0.00629],-0.13989]]],[1,0.5,0.00333,[21,0.5,0.05048,0.50452]]]],[13,0.5,-0.07383,[9,0.0384615,-0.13333,0.92354]]],[9,0.0119048,-0.09153,[39,0.5,[29,0.5,-0.00116,[5,0.5,[11,0.1213235,[30,0.5,[27,0.5,-0.03176,0.1409],[17,0.5,[9,0.0384615,[31,1.5,0.04779,0.41007],[12,0.5477273,0.1626,-0.00273]],0.14029]],0.03807],0.06093]],-0.031]],[18,0.5,[21,0.5,0.00037,[6,5.5,-0.00037,[17,0.5,-0.07926,[9,0.0232558,[9,0.0212766,-0.13003,19.03757],[7,45.5,0.03687,1.54273]]]]],[17,0.5,[8,2.5,-0.07912,[5,0.5,[26,0.5,0.0285,-0.02713],-0.05069]],-0.07401]],[12,0.0714286,[17,0.5,-0.13004,[18,0.5,[9,0.0232558,[9,0.0212766,-0.13003,-2206.73521],-0.13003],-0.13025]],[16,0.5,[13,0.5,-0.00027,[25,0.5,0.02727,0.17013]],[0,0.5,[9,0.9583333,-0.07514,0.11912],[18,0.5,0.00048,0.10454]]]],[26,0.5,[18,0.5,[21,0.5,-0.00204,[9,0.5,-0.07775,0.00515]],0.01195],[8,3.5,[6,3.5,0.09389,[32,0.5,[14,0.5,-0.0066,0.26455],0.05736]],[12,0.8603896,[9,0.7857143,[18,0.5,0.0222,-0.0345],-0.09099],-0.03961]]],[11,0.541958,[6,0.5,[30,0.5,[7,4.5,-0.10815,0.0104],0.02958],-0.00122],[9,0.1818182,-0.06625,[9,0.2222222,[33,4.5,[6,1.5,0.07308,[6,4.5,1.2166,0.39524]],[9,0.2142857,-0.0325,[6,5.5,0.97903,-0.13227]]],-0.01897]]],[9,0.7619048,[8,9.5,[42,0.5,[20,0.5,[10,1.5,0.00419,-0.03555],[27,0.5,[34,0.5,-0.08412,[12,0.718254,0.05884,0.72115]],-0.00096]],-0.06397],0.01317],[7,1.5,[17,0.5,[12,0.9555336,0.0097,-0.15848],-0.09255],-0.07625]],[7,20.5,0.00149,[30,0.5,[8,9.5,[35,0.5,-0.01676,-0.0652],0.03367],[12,0.9486842,[12,0.8480769,0.00274,-0.07399],[6,0.5,0.13949,[8,6.5,[7,23.5,-0.04358,[13,0.5,[29,0.5,-0.00274,0.09374],0.15442]],-0.13927]]]]],[8,1.5,[1,0.5,[6,5.5,[6,4.5,[5,0.5,-0.01589,[3,0.5,0.07577,[7,19.5,-0.13289,1.40974]]],[7,17.5,0.21958,[31,0.5,1.39857,[22,0.5,-0.03401,1.51755]]]],[31,0.5,-0.0623,-0.00981]],0.03831],0.0012],[19,0.5,[7,3.5,[12,0.5811404,0.05318,[7,2.5,[17,0.5,[41,0.5,-0.00267,[7,1.5,0.05927,-0.10314]],[7,1.5,-0.08063,-0.01166]],[17,0.5,[9,0.5,[18,0.5,0.00311,0.09375],-0.04661],0.06621]]],-0.00603],0.00896],[26,0.5,-0.00184,[9,0.0689655,[31,0.5,[17,0.5,-0.02378,[6,5.5,0.85774,0.09373]],[23,0.5,[0,0.5,0.0765,-0.08362],[33,5.5,[6,17.5,0.41002,-0.02341],0.09208]]],[16,0.5,[42,0.5,0.00847,-0.07069],-0.08403]]],[32,1.5,[7,50.5,[26,0.5,-0.00291,[9,0.8695652,[6,3.5,[10,0.5,0.06616,[12,0.6899038,0.10846,-0.02513]],[9,0.0689655,[1,0.5,[9,0.05,-0.0206,[6,13.5,0.16565,-0.00581]],0.14444],-0.004]],-0.1069]],-0.04247],0.01053],[8,1.5,[3,0.5,[1,0.5,[31,0.5,[33,3.5,-0.09511,[6,11.5,[6,10.5,-0.00136,[9,0.0526316,1.6291,0.24578]],-0.0576]],[9,0.1,-0.00052,0.09532]],0.03282],-0.10373],[9,0.0571429,[2,0.5,0.01287,0.0963],5e-05]],[6,37.5,[6,36.5,[9,0.0128205,-0.13189,0.00024],[9,0.0434783,0.99411,[7,3.5,[31,0.5,0.40769,0.09381],[7,30.5,-0.13958,0.38332]]]],[8,22.5,[31,1.5,-0.03557,[6,38.5,-0.1366,[12,0.718254,0.11696,0.00647]]],0.18448]],[7,20.5,0.00136,[30,0.5,[27,0.5,[12,0.5811404,-0.08467,[8,9.5,[8,5.5,-0.0108,[15,0.5,-0.03633,-0.12538]],[12,0.730303,[6,17.5,[9,0.4285714,0.03589,0.28177],[11,0.1464286,0.35971,-0.13353]],-0.01271]]],0.05763],0.00968]],[39,0.5,[9,0.7857143,0.00131,[7,1.5,[12,0.902381,[17,0.5,[12,0.5227743,[21,0.5,0.27575,-0.09848],[6,4.5,0.00172,[11,0.0425725,0.33406,-0.03912]]],-0.08213],-0.11699],-0.0837]],[6,12.5,[31,4.5,-0.04891,0.15459],0.04211]],[6,1.5,[24,0.5,0.01591,[10,4.5,[21,0.5,[11,0.0513158,-0.20537,[20,0.5,-0.05525,0.01499]],[30,0.5,0.10001,-0.03656]],0.1166]],[6,2.5,[8,21.5,-0.02804,[33,4.5,-0.05623,0.25586]],[8,22.5,0.0002,0.07855]]],[6,17.5,[6,16.5,0.0002,[8,1.5,[31,0.5,[7,7.5,0.84922,2.46666],0.51087],[9,0.3125,0.11841,-0.04097]]],[8,9.5,[12,0.7801932,[18,0.5,-0.04963,0.01049],[7,1.5,[41,0.5,-0.08521,0.25412],0.00332]],0.01967]],[8,1.5,[3,0.5,[9,0.0833333,[31,0.5,[33,3.5,-0.08249,-0.0183],[6,1.5,0.52098,[26,0.5,[5,0.5,-0.01381,[2,0.5,0.04446,[7,9.5,-0.13285,0.51523]]],[0,0.5,0.11249,-0.06292]]]],0.0412],-0.10049],0.00108],[19,0.5,-0.00159,[11,0.4494949,0.00552,[9,0.2727273,[7,12.5,[22,0.5,[11,0.6076923,[33,4.5,0.07504,[9,0.0689655,0.79196,[6,11.5,[31,0.5,0.34958,0.97245],-0.04678]]],-0.05563],[12,0.5108696,0.44829,-0.07693]],0.025],-0.13659]]],[11,0.0571895,[9,0.1333333,[7,1.5,-0.09066,[3,0.5,[8,4.5,[2,0.5,[28,0.5,-0.00538,0.05857],[21,0.5,[8,1.5,0.0008,[8,2.5,0.11238,[6,3.5,0.17546,-0.01018]]],-0.13585]],-0.05157],-0.07286]],0.00827],-0.00487],[7,3.5,[12,0.5227743,[9,0.375,-0.01296,[11,0.3141447,[6,7.5,0.09625,0.36442],0.85018]],[7,2.5,[17,0.5,0.00324,[7,1.5,[29,0.5,-0.08438,0.14219],-0.0074]],[41,0.5,[17,0.5,0.008,0.05931],-0.10897]]],-0.00281]]]
 function inferScore(model,x){
  let score=model[0]
  for(let i=1;i<model.length;i++){
   let node=model[i]
   while(Array.isArray(node))node=node[x[node[0]]<=node[1]?2:3]
   score+=node
  }
  return 1/(1+Math.exp(-score))
 }
 function passage(raw,question){
  if(raw.length<300||raw.length>60000||question.length>600||question.split(/\s+/).length<4)return null
  const rows=passageFeatures(raw,question)
  if(rows.length<2)return null
  let best,score=0
  for(const row of rows){
   if(!row.tokens.length||row.tokens.length>300||!row.x[11])continue
   const value=inferScore(forests[0],row.x)
   if(value>score){best=row;score=value}
  }
  if(!best||score<.28)return {unknown:true}
  const {tokens,text,index}=best
  // A single, unmentioned numeric value with explicit unit support is safer
  // than guessing an arbitrary phrase from the highest-scoring sentence.
  const who=clean(question).replace(/[؟?!.]/g,'').trim().match(/^(?:چه کسی|چه شخصی) (.+)$/)
  if(who&&score>=.55){
   const parts=who[1].split(/\s+/)
   const comparable=tokens.slice()
   if(!parts.includes('سال')){
    const date=tokens.findIndex((t,i)=>i>0&&t.v==='در'&&tokens[i+1]?.v==='سال'&&/^\d+$/.test(tokens[i+2]?.v))
    if(date>0)comparable.splice(date,3)
   }
   const cut=comparable.length-parts.length
   if(cut>0&&cut<=3&&parts.length>=3&&parts.every((w,i)=>w===comparable[i+cut].v)&&
      !/^(?:به|از|در|پس|این|او|آن|طبق|با|برای|حدود|سال|یک)$/.test(tokens[0].v)&&!/[،:؛]/.test(text))
    return {answer:text.slice(tokens[0].start,comparable[cut-1].end),sentence:text,index:index+1,score}
  }
  const numbers=tokens.filter(t=>/^\d+$/.test(t.v)&&!clean(question).includes(t.v))
  const numeric=/چه سالی|در کدام سال|چند (نفر|بار|سال|عدد|درصد|متر|کیلومتر)/.exec(clean(question))
  if(numeric&&score>=.55){
   const year=!numeric[1]
   const matches=numbers.filter(t=>year?(/^\d{3,4}$/.test(t.v)&&/سال\s*$/.test(text.slice(0,t.start))):text.slice(t.end).trimStart().startsWith(numeric[1]))
   if(matches.length===1){
    const t=matches[0]
    if(!/[۰-۹٠-٩0-9][٬٫.,]$/.test(text.slice(0,t.start))&&!/^[٬٫.,][۰-۹٠-٩0-9]/.test(text.slice(t.end)))
     return {answer:text.slice(t.start,t.end),sentence:text,index:index+1,score}
   }
  }
  const bounds=tokens.map((_,i)=>{
   const x=best.boundary(i)
   return [inferScore(forests[1],x),inferScore(forests[2],x)]
  })
  let confidence=0,answer=''
  const starts=bounds.map((b,i)=>i).sort((a,b)=>bounds[b][0]-bounds[a][0]).slice(0,7)
  const ends=bounds.map((b,i)=>i).sort((a,b)=>bounds[b][1]-bounds[a][1]).slice(0,7)
  for(const i of starts)for(const j of ends){
   if(j<i||j-i>=24)continue
   const weight=inferScore(forests[3],best.span(i,j))*Math.sqrt(bounds[i][0]*bounds[j][1])
   if(weight>confidence){
    confidence=weight
    answer=text.slice(tokens[i].start,tokens[j].end)
   }
  }
  const direct=score>=.85&&confidence>=.25&&answer.length<=60
  return {answer:direct?answer:'',suggestion:confidence>.09&&score>.55&&answer.length<Math.min(90,text.length*.7)?answer:'',sentence:text,index:index+1,score}
 }
 function focus(raw,q){
  const move=q.match(/^(.+?) (از|به) کجا (?:رفت|آمد|اومد|حرکت کرد|سفر کرد|رسید)$/)
  if(move){
   const matches=[]
   split(raw).forEach((sentence,i)=>{
    const line=sentence.replace(/[.؛!]+$/,'')
    if(line.length>240||/(?:^| )(شاید|اگر|احتمالا|باید|قرار|یا|و)( |$)/.test(clean(line)))return
    const trip=line.match(/^(.+?) از (.+?) به (.+?) (رفت|آمد|اومد|حرکت کرد|سفر کرد|رسید)$/)
    if(!trip||clean(trip[1])!==clean(move[1]))return
    if(q.endsWith('رسید')&&trip[4]==='حرکت کرد')return
    const place=trip[move[2]==='از'?2:3]
    if(place.split(/\s+/).length<=4&&!/[،؟?]|(?:^| )(ساعت|برای|با|تا|در)( |$)/.test(place))
     matches.push({answer:place,index:i+1,sentence})
   })
   return matches.slice(0,3)
  }

  const who=q.match(/^(?:چه کسی|کی|چه شخصی) (.+)$/)
  const what=q.match(/^([آ-ی]+) (?:چی|چه چیزی|چه چیز|چی رو|چه چیزی را) ([آ-ی]+)$/)
  if(!who&&!what)return []
  const hits=[]
  split(raw).forEach((sentence,i)=>{
   for(const clause of sentence.split(/ و |[،؛]/)){
    const words=clause.trim().replace(/[.؟!]+$/,'').split(/\s+/)
    if(words.length<2||words.length>10)continue
    const subject=words.shift(),verb=words.pop()
    if(!/^[آ-ی]+$/.test(subject)||/^(در|با|از|به|امروز|فردا|دیروز|برای|اگر|شاید|نه)$/.test(subject))continue
    let answer=''
    if(what&&what[1]===subject&&verb===what[2])answer=words.join(' ').replace(/ (را|رو)$/,'')
    if(who&&!/^(?:است|شد|بود|هست|شود|می‌شود|میشه)$/.test(verb)){
     const target=who[1].split(' ')
     if(target.pop()===verb&&(!target.length||(' '+words.join(' ')).endsWith(' '+target.join(' '))))answer=subject
    }
    if(answer)hits.push({answer,index:i+1,sentence})
   }
  })
  return hits.slice(0,3)
 }
 return {passage,passageFeatures,quantities,handover,focus,ask,dialogue,locate,summarize,compare,pair,unpack,examples:train.length}
})();
if(typeof module!=='undefined')module.exports=AzadReader;
