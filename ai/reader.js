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
 return {quantities,handover,focus,ask,dialogue,locate,summarize,compare,pair,unpack,examples:train.length}
})();
if(typeof module!=='undefined')module.exports=AzadReader;
