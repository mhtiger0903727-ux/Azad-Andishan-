const W=require('../ai/workshop')
const tail=' این گروه چندین سال است که در زمینه آموزش فعالیت می‌کند و هدف اصلی آن فراهم کردن امکانات لازم برای دانش‌آموزان مناطق دورافتاده است. در طول این سال‌ها تعدادی از معلمان و پژوهشگران نیز به این گروه پیوسته‌اند و در چند شهر مختلف برای توسعه فعالیت‌های آموزشی آن برنامه‌هایی برگزار کرده‌اند.'
function ask(text,q){
 const s=W.session()
 s.answer('متن: '+text+tail)
 return s.answer(q).text
}
const assert=require('node:assert/strict')
const text='انجمن دانش‌آموزان، به‌اختصار ادا، یک گروه آموزشی است.'
const other='انجمن دوستداران ادبیات با نام اختصاری ادا یک گروه فرهنگی است.'
const known='انجمن دانش آموزان که بیشتر با نام ادا شناخته می‌شود، یک گروه آموزشی است.'
const q='ادا مخفف چیه؟'
assert.equal(ask(text,q),'انجمن دانش‌آموزان\n[جملهٔ ۱] '+text)
assert.equal(ask(known,'نام کامل ادا چیست؟'),'انجمن دانش آموزان\n[جملهٔ ۱] '+known)
for(const [raw,query] of [[known,q],[text+' '+other,q],[text,'ادب مخفف چیه؟'],[text.replace('است','نیست'),q]]){
 assert.ok(ask(raw,query).includes('مدرک کافی'))
}
