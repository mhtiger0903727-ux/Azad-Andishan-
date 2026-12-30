const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const padding=' مردم این منطقه در گذشته برای ساخت وسایل از مواد محلی استفاده می‌کردند.'.repeat(6)
const q='در حال حاضر چند نیروگاه فعال هستند؟'
const report='در سال ۱۴۰۰ در این منطقه تنها ۱۲ نیرو گاه در حال فعالیت هستند و ۲ مرکز تعطیل شدند.'
const ask='هر جعبه بزرگ معادل چقدر کاغذ است؟'
const inventory='در این انبار هر جعبه بزرگ معادل ۵ بسته کاغذ است و هر جعبه کوچک معادل ۳ بسته مقوا است.'
for(const [sentence,question,answer] of [[report,q,'۱۲'],[inventory,ask,'۵ بسته']]){
 const text=sentence+padding
 const h=passage(text,question)
 assert.equal(h?.answer,answer)
 assert.equal(h.sentence,sentence)
 const session=W.session()
 session.answer('متن: '+text)
 assert.equal(session.answer(question).text.split('\n')[0],answer)
}
assert.ok(!passage(report.replace('تنها','حدود')+padding,q)?.answer)
assert.ok(!passage(report.replace('فعالیت هستند','فعالیت نیستند')+padding,q)?.answer)
