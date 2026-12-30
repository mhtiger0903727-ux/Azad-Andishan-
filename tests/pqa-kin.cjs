const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const intro='آرش نادری (زادهٔ ۷ دی ۱۳۶۰ در اصفهان) بازیگر ایرانی است. '
const pad=' در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود.'.repeat(6)
const mother='مادرش معلم زبان است و پدرش کارمند بانک است.'
const father='آرش نادری فرزند بهنام نادری در تهران متولد شد. پدرش، بهنام نادری، مدیر مدرسه بود.'
const job='شغل مادر آرش نادری چیست؟'
const name='اسم پدر آرش نادری چی بوده؟'
for(const [s,q,expected] of [
 [mother,job,'معلم زبان'],
 [father,name,'بهنام نادری'],
 ['او در فیلم با همسرش سارا نادری هم‌بازی بود.','نام همسر آرش نادری چیست؟','سارا نادری']
]){
 const text=intro+s+pad
 const h=passage(text,q)
 assert.equal(h?.answer,expected)
 assert.ok(h.sentence.includes(expected))
 const session=W.session()
 session.answer('متن: '+text)
 assert.equal(session.answer(q).text.split('\n')[0],expected)
}
assert.ok(!passage(intro+father.replace('پدرش','پدربزرگش')+pad,name)?.answer)
assert.ok(!passage(intro+mother+' مادرش معلم هنر است.'+pad,job)?.answer)
assert.ok(!passage(intro+mother+pad,'شغل مادر سارا نادری چیست؟')?.answer)
