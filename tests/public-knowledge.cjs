const assert=require('node:assert/strict')
const k=require('../ai/knowledge.js')
const {session}=require('../ai/workshop.js')
assert.equal(k.size,76)
const cases=[
 ['منظومه شمسی چند سیاره دارد؟','planets-count'],
 ['نام سیاره های منظومه شمسی چیست؟','planets-order'],
 ['در SI چند یکای پایه داریم؟','si-count'],
 ['واحد طول چیه؟','si-length'],
 ['جرم را با چه یکایی اندازه می‌گیرند؟','si-mass'],
 ['یکای زمان چیست؟','si-time'],
 ['فهرست یکاهای پایهٔ SI کدام است؟','si-base-units'],
 ['واحد جریان برق چیست؟','si-current'],
 ['یکای دمای مطلق چیست؟','si-temperature'],
 ['واحد مقدار ماده چیست؟','si-amount'],
 ['واحد شدت نور چیست؟','si-luminous'],
 ['یکاهای مشتق چیستند؟','si-derived'],
 ['میانگین حسابی چیست؟','math-arithmetic-mean'],
 ['میانه آماری چگونه محاسبه می‌شود؟','math-median'],
 ['مد در آمار یعنی چه؟','math-mode'],
 ['تفاوت میانگین و میانه چیست؟','math-mean-median'],
 ['داده های پرت چه تاثیری بر میانگین دارند؟','math-mean-outlier'],
 ['رابطه مجموع و تعداد با میانگین چیست؟','math-mean-sum'],
 ['سرعت نور در خلأ چقدر است؟','light-vacuum'],
 ['بارش یعنی چه؟','precipitation'],
 ['کسر یعنی چی؟','fraction-meaning'],
 ['صورت و مخرج در کسر چه چیزی را نشان می‌دهند؟','fraction-parts'],
 ['کسرهای هم‌ارز چگونه ساخته می‌شوند؟','equal-fractions'],
 ['تعریف نسبت در ریاضی چیست؟','ratio-meaning'],
 ['مفهوم تناسب چیست؟','proportion-meaning'],
 ['نقش سلول در بدن چیست؟','cell-basics'],
 ['غشای سلول چه کاری می‌کند؟','cell-membrane'],
 ['هستهٔ سلول چه نقشی دارد؟','cell-nucleus'],
 ['ریبوزوم ها چه کاری انجام می دهند؟','cell-ribosome'],
 ['وظیفه میتوکندری چیست؟','cell-mitochondria'],
 ['تعریف سیتوپلاسم چیست؟','cell-cytoplasm'],
 ['منبع دست اول چیست؟','history-primary'],
 ['منابع ثانویه یعنی چه؟','history-secondary'],
 ['چگونه سند تاریخی را بررسی کنیم؟','history-document'],
 ['چگونه راستی‌آزمایی منابع تاریخی انجام می‌شود؟','history-corroboration'],
 ['چگونه می‌توان زمان‌بندی رویدادهای تاریخی را با منبع معتبر بررسی کرد؟','history-chronology'],
 ['عرض و طول جغرافیایی چگونه تعریف می‌شوند؟','geo-coordinates'],
 ['عرض جغرافیایی چیست؟','geo-latitude'],
 ['طول جغرافیایی یعنی چه؟','geo-longitude'],
 ['خط استوا چیه؟','geo-equator'],
 ['نصف‌النهار مبدأ چیست؟','geo-prime-meridian'],
 ['تفاوت حافظه و پردازنده در رایانه چیست؟','tech-cpu-memory'],
 ['وظیفه پردازنده چیست؟','tech-cpu'],
 ['رم چه کاری دارد؟','tech-ram'],
 ['ذخیره‌سازی ماندگار چیست؟','tech-storage'],
 ['فرق SSD و HDD چیست؟','tech-ssd-hdd'],
 ['اتم و مولکول چه تفاوتی دارند؟','chem-atom-molecule'],
 ['ساختار اتم چیست؟','chem-atom'],
 ['مولکول چیست؟','chem-molecule'],
 ['فرق عنصر و ترکیب شیمیایی چیست؟','chem-element-compound'],
 ['فرمول مولکولی آب چیست؟','chem-water-formula'],
 ['انرژی و توان چه تفاوتی دارند؟','physics-energy-power'],
 ['تعریف انرژی چیست؟','physics-energy'],
 ['توان متوسط را چگونه محاسبه می‌کنیم؟','physics-power'],
 ['واحد انرژی و توان چیست؟','physics-units'],
 ['کیلووات‌ساعت یعنی چه؟','physics-kwh'],
 ['چرخهٔ آب چه مرحله‌هایی دارد؟','water-cycle'],
 ['تبخیر چگونه رخ می‌دهد؟','water-evaporation'],
 ['میعان چیست؟','water-condensation'],
 ['تعرق گیاهان به چه معناست و چگونه انجام می‌شود؟','water-transpiration'],
 ['رواناب یعنی چه؟','water-runoff'],
 ['نفوذ آب در خاک چگونه اتفاق می‌افتد؟','water-infiltration'],
 ['چرا زمین فصل‌های مختلف دارد؟','earth-seasons'],
 ['تفاوت فصل های نیم کره شمالی و جنوبی چیست؟','earth-hemisphere-seasons'],
 ['آیا فاصله زمین از خورشید باعث فصل ها می شود؟','earth-season-distance'],
 ['اعتدال بهاری چیست؟','earth-equinox'],
 ['انقلاب تابستانی یعنی چه؟','earth-solstice']
]
// One extra form is checked after normalization, not an exact stored question.
for(const [q,id] of cases){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.ok(h.source.url.startsWith('https://')&&h.source.checked===((/^(history|geo|tech|chem|physics|water|earth)-/.test(id)||id==='precipitation'||id.startsWith('si-')||id.startsWith('math-'))?'2027-01-02':'2027-01-01'))
}
assert.equal(k.lookup('صورت کسر چیست؟')?.id,'fraction-parts')
assert.equal(k.lookup('مخرج کسر چیست؟')?.id,'fraction-parts')
assert.equal(k.lookup('هسته سلول و میتوکندری چیست؟'),null)
assert.ok(k.lookup('یاخته چیست؟')?.answer.includes('سلول'))
assert.ok(k.lookup('غشای پلاسمایی چیه؟')?.answer.includes('بیرون'))
assert.equal(k.lookup('منابع دست اول و منابع دست دوم چیستند؟'),null)
assert.ok(k.lookup('مختصات جغرافیایی چیست؟')?.answer.includes('عرض'))
assert.equal(k.lookup('طول جغرافیایی و عرض جغرافیایی چیست؟')?.id,'geo-coordinates')
assert.ok(k.lookup('منبع اولیه چیه؟')?.answer.includes('مستقیم'))
assert.equal(k.lookup('فرق CPU و RAM در کامپیوتر چیه؟')?.id,'tech-cpu-memory')
assert.ok(k.lookup('RAM چیست؟')?.answer.includes('موقت'))
assert.ok(k.lookup('حافظه دائمی چیست؟')?.answer.includes('فایل'))
assert.equal(k.lookup('پردازنده و رم چیستند؟'),null)
assert.equal(k.lookup('فرق اتم با مولکول چیه؟')?.id,'chem-atom-molecule')
assert.ok(k.lookup('اتم چیه؟')?.answer.includes('هسته'))
assert.ok(k.lookup('فرمول آب چیست؟')?.answer.includes('H₂O'))
assert.equal(k.lookup('اتم و مولکول چیست؟'),null)
assert.equal(k.lookup('فرق انرژی با توان چیه؟')?.id,'physics-energy-power')
assert.ok(k.lookup('توان چیست؟')?.answer.includes('وات'))
assert.ok(k.lookup('کیلووات ساعت چند ژول است؟')?.answer.includes('۳٬۶۰۰٬۰۰۰'))
assert.equal(k.lookup('انرژی و توان چیست؟'),null)
assert.equal(k.lookup('پایتخت کشور فرانسه کجاست؟'),null)
assert.equal(k.lookup('واحد جرم و زمان چیست؟'),null)
assert.equal(k.lookup('واحد جرم چیست و چرا کیلوگرم نیست؟'),null)
assert.equal(k.lookup('میانگین حسابی چیست؟')?.id,'math-arithmetic-mean')
assert.notEqual(k.nextStudy().expected,'math-arithmetic-mean')
assert.ok(k.studyOptions().some(x=>x.expected===k.nextStudy().expected))
assert.ok(k.lookup('میانگین حسابی چیست؟')?.answer.includes('۲۴÷۳'))
assert.equal(k.lookup('میانگین و میانه چیستند؟'),null)
assert.ok(k.lookup('علت پیدایش فصل های سال چیست؟')?.answer.includes('محور'))
assert.ok(k.lookup('چرا فاصله زمین از خورشید علت فصل هاست؟')?.answer.includes('علت اصلی فصل‌ها نیست'))
assert.equal(k.lookup('اعتدال و انقلاب تابستانی چیست؟'),null)
assert.equal(k.lookup('تبخیر و چگالش چیستند؟'),null)
assert.ok(k.lookup('چرخه آب چگونه است؟')?.answer.includes('رواناب'))
assert.ok(k.lookup('نفوذ آب در زمین چیست؟')?.answer.includes('زیرزمینی'))
assert.equal(k.lookup('بارش چیست؟').confidence,'cross-checked')
for(const [q] of cases.slice(-36)){
 const h=k.lookup(q)
 assert.equal(h.confidence,'cross-checked')
 assert.ok(new Set(h.sources.map(s=>new URL(s.url).hostname)).size>=2)
}
assert.equal(k.nextStudy().status,'needs-source-verification')
assert.equal(k.inventory().reduce((a,b)=>a+b.count,0),k.size)
const chat=session()
assert.ok(chat.answer('دانشنامه: یکای جرم چیست؟').text.includes('کیلوگرم'))
assert.ok(chat.answer('دانشنامه: پایتخت فرانسه کجاست؟').text.includes('پاسخ تأییدشده'))
assert.equal(chat.answer('موضوع یادگیری بعدی').operation,'learning-plan')
chat.answer('متن: رنگ مدرسه آبی است.')
assert.notEqual(chat.answer('دانشنامه: یکای جرم چیست؟')?.operation,'knowledge')
