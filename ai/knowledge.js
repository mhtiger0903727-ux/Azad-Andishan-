// Independent public knowledge, never consulted for passage-based QA.
// Facts are brief original Persian paraphrases; sources are traceable public pages.
const AzadKnowledge=(()=>{
 const checked='2027-01-01'
 const sources={
  cellOS:{name:'OpenStax — Studying Cells',url:'https://openstax.org/books/biology/pages/4-1-studying-cells'},
  cellPartsOS:{name:'OpenStax — Cellular components',url:'https://openstax.org/books/biology/pages/4-5-the-cytoskeleton'},
  cellSummaryOS:{name:'OpenStax — Cells chapter summary',url:'https://openstax.org/books/biology/pages/4-chapter-summary'},
  cellMitoGenome:{name:'NHGRI — Mitochondria',url:'https://www.genome.gov/genetics-glossary/Mitochondria'},
  cellNLM:{name:'MedlinePlus Genetics — What is a cell?',url:'https://medlineplus.gov/genetics/understanding/basics/cell/'},

  fractionOS:{name:'OpenStax — Visualize Fractions',url:'https://openstax.org/books/prealgebra-2e/pages/4-1-visualize-fractions'},
  fractionMF:{name:'Math Is Fun — Fractions',url:'https://www.mathsisfun.com/fractions.html'},
  equalMF:{name:'Math Is Fun — Equivalent Fractions',url:'https://www.mathsisfun.com/equivalent_fractions.html'},
  ratioOS:{name:'OpenStax — Ratios and Rate',url:'https://openstax.org/books/prealgebra/pages/5-6-ratios-and-rate'},
  ratioMF:{name:'Math Is Fun — Ratio',url:'https://www.mathsisfun.com/definitions/ratio.html'},
  proportionOS:{name:'OpenStax — Key Concepts',url:'https://openstax.org/books/prealgebra/pages/6-key-concepts'},
  proportionMF:{name:'Math Is Fun — Proportions',url:'https://www.mathsisfun.com/algebra/proportions.html'},
  nasa:{name:'ناسا — دربارهٔ سیاره‌ها',url:'https://science.nasa.gov/solar-system/planets/'},
  nist:{name:'NIST — تعریف یکاهای پایهٔ SI',url:'https://www.nist.gov/si-redefinition/definitions-si-base-units'},
  si:{name:'NIST — سامانهٔ SI',url:'https://www.nist.gov/si-redefinition'},
  usgs:{name:'USGS — بارش و چرخهٔ آب',url:'https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle'}
 }
 const entries=[
  {id:'cell-basics',topic:'زیست‌شناسی',title:'سلول و نقش آن',answer:'سلول واحد بنیادی ساختار و کارکرد جانداران است. بعضی جانداران تک‌سلولی‌اند؛ در بدن جانداران چندسلولی، سلول‌های تخصص‌یافته در ساخت بافت‌ها و انجام کارهای مختلف همکاری می‌کنند.',source:'cellOS',sources:['cellOS','cellNLM'],checked:'2027-01-01',groups:[['سلول چیست','سلول چیه','سلول یعنی','تعریف سلول','مفهوم سلول','وظیفه سلول','وظیفه ی سلول','نقش سلول','کار سلول','یاخته چیست']]},
  {id:'cell-membrane',topic:'زیست‌شناسی',title:'غشای سلول',answer:'غشای سلول مرز میان فضای داخل سلول و محیط بیرون است و ورود و خروج بسیاری از مواد را تنظیم می‌کند.',source:'cellPartsOS',sources:['cellPartsOS','cellNLM'],checked:'2027-01-01',groups:[['غشای سلول','غشای یاخته','غشا سلول','غشای پلاسمایی','غشای سلولی'],['چیست','چیه','کار','کاربرد','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},
  {id:'cell-nucleus',topic:'زیست‌شناسی',title:'هستهٔ سلول',answer:'هسته در سلول‌های یوکاریوتی محل نگهداری بخش عمدهٔ DNA سلول است و از طریق اطلاعات ژنتیکی در تنظیم فعالیت‌های سلول نقش دارد.',source:'cellPartsOS',sources:['cellPartsOS','cellNLM'],checked:'2027-01-01',groups:[['هسته سلول','هسته ی سلول','هسته یاخته','هسته ی یاخته','هسته در سلول'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},
  {id:'cell-ribosome',topic:'زیست‌شناسی',title:'ریبوزوم',answer:'ریبوزوم ساختاری سلولی است که اطلاعات RNA پیام‌رسان را به ترتیب اسیدهای آمینه تبدیل می‌کند و در نتیجه پروتئین می‌سازد.',source:'cellSummaryOS',sources:['cellSummaryOS','cellNLM'],checked:'2027-01-01',groups:[['ریبوزوم','ریبوزوم ها','ریبوزوم های'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی','می سازند']]},
  {id:'cell-mitochondria',topic:'زیست‌شناسی',title:'میتوکندری',answer:'میتوکندری در سلول‌های یوکاریوتیِ دارای این اندامک، در تنفس سلولی نقش دارد و بخش زیادی از ATP مورد استفادهٔ سلول را تولید می‌کند.',source:'cellSummaryOS',sources:['cellSummaryOS','cellNLM','cellMitoGenome'],checked:'2027-01-01',groups:[['میتوکندری','میتوکندری ها'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},
  {id:'cell-cytoplasm',topic:'زیست‌شناسی',title:'سیتوپلاسم',answer:'در سلول یوکاریوتی، سیتوپلاسم بخش داخل غشای سلول و خارج از هسته است؛ اندامک‌ها و مایع درون‌سلولی در این بخش قرار دارند و واکنش‌های فراوانی در آن انجام می‌شود.',source:'cellPartsOS',sources:['cellPartsOS','cellNLM'],checked:'2027-01-01',groups:[['سیتوپلاسم','سیتو پلاسم'],['چیست','چیه','کار','وظیفه','نقش','نقشی','چیکار','چه کاری','یعنی']]},

  {id:'fraction-meaning',topic:'ریاضی',title:'کسر',answer:'کسر a/b با مخرج غیرصفر، حاصل تقسیم a بر b است. برای نمونه، ۳/۵ می‌تواند سه قسمت از پنج قسمت مساوی یک کل را نشان دهد.',source:'fractionOS',sources:['fractionOS','fractionMF'],groups:[['کسر چیست','کسر چیه','کسر یعنی','تعریف کسر','مفهوم کسر']]},
  {id:'fraction-parts',topic:'ریاضی',title:'صورت و مخرج کسر',answer:'صورت عدد بالای خط کسر و مخرج عدد پایین آن است. در نمایش قسمت‌های مساوی یک کل، مخرج تعداد همهٔ قسمت‌ها و صورت تعداد قسمت‌های در نظر گرفته‌شده است.',source:'fractionOS',sources:['fractionOS','fractionMF'],groups:[['صورت','مخرج'],['کسر'],['یعنی','چیست','چیه','چه مفهومی','نشان','تعریف']]},
  {id:'equal-fractions',topic:'ریاضی',title:'کسرهای مساوی',answer:'کسرهای هم‌ارز مقدار یکسانی دارند. ضرب صورت و مخرج در یک عدد غیرصفر، مقدار کسر را عوض نمی‌کند؛ مثلاً ۲/۳ و ۶/۹ برابرند.',source:'fractionOS',sources:['fractionOS','equalMF'],groups:[['کسرهای هم ارز','کسرهای معادل','کسرهای مساوی','کسرهای برابر','کسر هم ارز','کسر مساوی','کسر معادل'],['چیست','چیه','یعنی','چگونه','چطور','تعریف']]},
  {id:'ratio-meaning',topic:'ریاضی',title:'نسبت',answer:'نسبت رابطهٔ دو مقدار را از راه تقسیم بیان می‌کند؛ مثلاً نسبت ۴ به ۷ را می‌توان ۴:۷ نوشت.',source:'ratioOS',sources:['ratioOS','ratioMF'],groups:[['نسبت چیست','نسبت چیه','نسبت یعنی','تعریف نسبت','مفهوم نسبت'],['ریاضی','مقدار','عدد','نسبت']]},
  {id:'proportion-meaning',topic:'ریاضی',title:'تناسب',answer:'تناسب یعنی برابری دو نسبت، مانند ۴/۵ = ۸/۱۰ که هر دو مخرج غیرصفرند.',source:'proportionOS',sources:['proportionOS','proportionMF'],groups:[['تناسب چیست','تناسب چیه','تناسب یعنی','تعریف تناسب','مفهوم تناسب']]},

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
   .filter(e=>e.id!=='fraction-meaning'||!['صورت','مخرج'].some(w=>q.includes(norm(w))))
   .filter(e=>e.id!=='cell-basics'||!['غشا','غشای','هسته','ریبوزوم','میتوکندری','سیتوپلاسم'].some(w=>q.includes(norm(w))))
  if(hits.length!==1)return null
  const {id,topic,title,answer,source,sources:refs,checked:entryDate}=hits[0]
  const verified=(refs||[source]).map(key=>({...sources[key],checked:entryDate||checked}))
  return {id,topic,title,answer,source:verified[0],sources:verified,confidence:refs?'cross-checked':'single-source'}
 }
 function nextStudy(educationalFailures=[]){
  // Only curriculum-topic tags from independent educational checks may affect
  // ordering; never copy private/user questions or PersianQA into research.
  const failures=new Set(Array.isArray(educationalFailures)?educationalFailures:[])
  const ranked=topics.map(([topic,question],index)=>({topic,question,index,coverage:entries.filter(e=>e.topic===topic).length,failed:failures.has(topic)}))
   .sort((a,b)=>Number(b.failed)-Number(a.failed)||a.coverage-b.coverage||a.index-b.index)
  const {topic,question,coverage}=ranked[0]
  return {topic,question,coverage,status:'needs-source-verification'}
 }
 function inventory(){return topics.map(([topic])=>({topic,count:entries.filter(e=>e.topic===topic).length}))}
 return {lookup,nextStudy,inventory,size:entries.length}
})();
if(typeof module!=='undefined')module.exports=AzadKnowledge
