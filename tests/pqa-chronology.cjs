const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
const bio='نادر مرادی (زادهٔ ۳ تیر ۱۳۰۲ در رشت – درگذشتهٔ ۲ آبان ۱۳۷۶ در کرمان) شاعر بود.'
const birth='نادر مرادی در چه سالی و چه شهری متولد شد؟'
const first='نخستین مسابقه در سال ۱۳۵۰ در رشت برگزار شد.'
const last='آخرین مسابقه در سال ۱۳۶۴ در قم برگزار شد.'
for(const before of ['',padding]){
 for(const [question,gold] of [
  [birth,'۳ تیر ۱۳۰۲ در رشت'],
  ['نادر مرادی در چه سالی و چه شهری فوت کرد؟','۲ آبان ۱۳۷۶ در کرمان'],
  ['نادر مرادی کجا فوت کرد؟','کرمان'],
  ['نادر مرادی چه سالی متولد شد؟','۱۳۰۲'],
  ['تاریخ تولد نادر مرادی چیست؟','۳ تیر ۱۳۰۲']
 ]){
  const hit=passage(before+bio,question)
  assert.equal(hit?.answer,gold,question)
  assert.equal(hit.sentence,bio)
 }
 for(const events of [first+' '+last,last+' '+first]){
  for(const [question,gold] of [
   ['اولین مسابقه در کجا برگزار شد؟','رشت'],
   ['آخرین مسابقه در چه سالی برگزار شد؟','۱۳۶۴'],
   ['نخستین مسابقه در چه سالی برگزار شد؟','۱۳۵۰']
  ])assert.equal(passage(before+events,question)?.answer,gold,question)
 }
 assert.ok(!passage(before+'نادر مرادی (زاده ۱۳۵۰) شاعر بود.',birth)?.answer)
 assert.ok(!passage(before+'یکی از اولین نمایشگاه‌های هنر در سال ۱۳۵۰ برگزار شد.','اولین نمایشگاه هنر در چه سالی برگزار شد؟')?.answer)
 assert.ok(!passage(before+last,'اولین مسابقه در چه سالی برگزار شد؟')?.answer)
}
const s=W.session()
s.answer('متن: '+bio)
assert.equal(s.answer(birth).text,'۳ تیر ۱۳۰۲ در رشت\n[جملهٔ ۱] '+bio)
console.log('Biographical dates, places, event order and missing details passed')
