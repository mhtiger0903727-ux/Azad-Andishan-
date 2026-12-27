const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const cases=[
 ['مریم هر روز کتاب‌هایش را می‌خواند.','مریم هر روز چه چیزی را می خواند؟','کتاب‌هایش'],
 ['مریم هر روز کتاب هایش را می خواند.','مریم هر روز چه چیزی را می‌خواند؟','کتاب هایش'],
 ['بچه‌های کلاس هر روز نقاشی می‌کنند.','بچه های کلاس هر روز چه چیزی می کنند؟','نقاشی'],
 ['آثار هنرمندان در مجلهٔ «صدای دریا» چاپ شده‌است.','آثار هنرمندان در چه مجله‌ای چاپ شده است؟','صدای دریا'],
 ['گزارش هایش در شبکهٔ «آسمان» پخش شده است.','گزارش‌هایش در کدوم شبکه پخش شده‌است؟','آسمان'],
 ['علی داستان را در کتاب «باغ آبی» می نویسد.','علی داستان را در کدام کتاب می‌نویسد؟','باغ آبی']
]
for(const [text,q,answer] of cases){
 assert.equal(passage(text,q)?.answer,answer,q)
 const s=W.session()
 s.answer('متن: '+text)
 assert.equal(s.answer(q).text,answer+'\n[جملهٔ ۱] '+text,q)
}
for(const text of [
 cases[0][0]+' مریم هر روز روزنامه را می خواند.',
 'مریم هر روز روزنامه را نمی‌خواند.',
 'مریم هر روز شاید روزنامه را می خواند.',
 'مریم هر روز کتاب را می، خواند.'
])assert.ok(!passage(text,cases[0][1])?.answer,text)
const story='هوا سرد بود؛ در سال ۱۳۷۸، مونا در فیلم «نسیم» بازی می‌کرد.'
const query='مونا در چه فیلمی بازی می کرد؟'
assert.equal(passage(story,query)?.answer,'نسیم')
assert.equal(passage(story,query)?.sentence,story.split('؛ ')[1])
assert.ok(!passage(story+' مونا در فیلم آذر بازی می کرد.',query)?.answer)
assert.equal(passage('مونا در سال ۱۳۷۸ در فیلم نسیم بازی می‌کرد.','مونا در سال 1378در چه فیلمی بازی می کرد؟')?.answer,'نسیم')
