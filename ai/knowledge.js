// Independent public knowledge, never consulted for passage-based QA.
// Facts are brief original Persian paraphrases; sources are traceable public pages.
const AzadKnowledge=(()=>{
 const checked='2027-01-01'
 const sources={
  nasa:{name:'ناسا — دربارهٔ سیاره‌ها',url:'https://science.nasa.gov/solar-system/planets/'},
  nist:{name:'NIST — تعریف یکاهای پایهٔ SI',url:'https://www.nist.gov/si-redefinition/definitions-si-base-units'},
  si:{name:'NIST — سامانهٔ SI',url:'https://www.nist.gov/si-redefinition'},
  usgs:{name:'USGS — بارش و چرخهٔ آب',url:'https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle'}
 }
 const entries=[
  {id:'planets-count',topic:'فضا',title:'تعداد سیاره‌های منظومهٔ شمسی',answer:'منظومهٔ شمسی هشت سیاره دارد.',source:'nasa',groups:[['سیاره','سیارات','سیاره ها','سیاره های'],['تعداد','چند','چندتا','شمار'],['منظومه شمسی','منظومه خورشیدی']]},
  {id:'planets-order',topic:'فضا',title:'نام سیاره‌های منظومهٔ شمسی',answer:'به ترتیب فاصله از خورشید: عطارد، زهره، زمین، مریخ، مشتری، زحل، اورانوس و نپتون.',source:'nasa',groups:[['سیاره','سیارات','سیاره ها','سیاره های'],['نام','اسم','فهرست','کدام'],['منظومه شمسی','منظومه خورشیدی']]},
  {id:'si-count',topic:'اندازه‌گیری',title:'تعداد یکاهای پایهٔ SI',answer:'سامانهٔ بین‌المللی یکاها (SI) هفت یکای پایه دارد.',source:'si',groups:[['si','اس ای','اس آی','سامانه بین المللی'],['پایه'],['چند','تعداد','شمار']]},
  {id:'si-length',topic:'اندازه‌گیری',title:'یکای پایهٔ طول',answer:'متر (m) یکای پایهٔ طول در سامانهٔ SI است.',source:'nist',groups:[['طول'],['یکا','یکای','یکایی','واحد','واحدش','اندازه گیری']]},
  {id:'si-mass',topic:'اندازه‌گیری',title:'یکای پایهٔ جرم',answer:'کیلوگرم (kg) یکای پایهٔ جرم در سامانهٔ SI است.',source:'nist',groups:[['جرم'],['یکا','یکای','یکایی','واحد','واحدش','اندازه گیری']]},
  {id:'si-time',topic:'اندازه‌گیری',title:'یکای پایهٔ زمان',answer:'ثانیه (s) یکای پایهٔ زمان در سامانهٔ SI است.',source:'nist',groups:[['زمان'],['یکا','یکای','یکایی','واحد','واحدش','اندازه گیری']]},
  {id:'light-vacuum',topic:'فیزیک',title:'سرعت نور در خلأ',answer:'سرعت نور در خلأ دقیقاً ۲۹۹٬۷۹۲٬۴۵۸ متر بر ثانیه است.',source:'nist',groups:[['نور'],['سرعت','تندی'],['خلا','خلاء','خلأ']]},
  {id:'precipitation',topic:'زمین‌شناسی',title:'بارش در چرخهٔ آب',answer:'بارش انتقال آب از ابرها به سطح زمین، برای نمونه به شکل باران، برف یا تگرگ است.',source:'usgs',groups:[['بارش'],['چیست','چیه','یعنی','تعریف','چه چیزی']]}
 ]
 const topics=[
  ['ریاضی','مفهوم کسر و نسبت چیست؟'],['زیست‌شناسی','وظیفهٔ سلول در بدن موجود زنده چیست؟'],
  ['تاریخ','چگونه می‌توان زمان‌بندی رویدادهای تاریخی را با منبع معتبر بررسی کرد؟'],
  ['جغرافیا','عرض و طول جغرافیایی چگونه تعریف می‌شوند؟'],
  ['فناوری','تفاوت حافظه و پردازنده در رایانه چیست؟'],['شیمی','اتم و مولکول چه تفاوتی دارند؟'],
  ['فیزیک','انرژی و توان چه تفاوتی دارند؟'],['زمین‌شناسی','چرخهٔ آب چه مرحله‌هایی دارد؟'],
  ['فضا','چرا زمین فصل‌های مختلف دارد؟'],['اندازه‌گیری','یکاهای پایهٔ SI چه هستند؟']
 ]
 const norm=s=>' '+String(s).normalize('NFKC').toLowerCase().replace(/[ىي]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/ء/g,'').replace(/[ۀة]/g,'ه').replace(/[\u064b-\u065f]/g,'').replace(/‌/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' '
 function lookup(question){
  if(typeof question!=='string'||question.length>300||/نیست|نمی|نبود|استثنا|غیر از|به جز/.test(question))return null
  const q=norm(question)
  const hits=entries.filter(e=>e.groups.every(group=>group.some(w=>q.includes(norm(w)))))
  if(hits.length!==1)return null
  const {id,topic,title,answer,source}=hits[0]
  return {id,topic,title,answer,source:{...sources[source],checked}}
 }
 function nextStudy(){
  const ranked=topics.map(([topic,question],index)=>({topic,question,index,coverage:entries.filter(e=>e.topic===topic).length}))
   .sort((a,b)=>a.coverage-b.coverage||a.index-b.index)
  const {topic,question,coverage}=ranked[0]
  return {topic,question,coverage,status:'needs-source-verification'}
 }
 function inventory(){return topics.map(([topic])=>({topic,count:entries.filter(e=>e.topic===topic).length}))}
 return {lookup,nextStudy,inventory,size:entries.length}
})();
if(typeof module!=='undefined')module.exports=AzadKnowledge
