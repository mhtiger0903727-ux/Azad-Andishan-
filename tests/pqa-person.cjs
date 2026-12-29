const assert=require('node:assert/strict')
const {passage,passageFeatures,personSpans}=require('../ai/reader')
const W=require('../ai/workshop')
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
const intro='لیلا راد (زادهٔ ۱۳۶۰) نویسنده است. '
const spouse='همسر وی، امین سلطانی، نویسنده است.'
const q='نام همسر لیلا راد چیست؟'
for(const [text,question,gold] of [
 [intro+spouse,q,'امین سلطانی'],
 [intro+'پدر او (جواد راد) معلم است.','اسم پدر لیلا راد چیه؟','جواد راد'],
 ['همسر ناهید مرادی، امین سلطانی، نویسنده است.','نام همسر ناهید مرادی چیست؟','امین سلطانی'],
 ['سید امین حسینی کاشانی (زادهٔ ۱۳۶۰) شاعر است.','نام کامل امین حسینی چیست؟','سید امین حسینی کاشانی']
]){
 for(const raw of [text,text+' '+padding]){
  const h=passage(raw,question)
  assert.equal(h?.answer,gold,question)
  assert.ok(h.sentence.includes(gold))
  const s=W.session()
  s.answer('متن: '+raw)
  assert.equal(s.answer(question).text.split('\n')[0],gold)
 }
}
for(const text of [
 'لیلا رادفر (زادهٔ ۱۳۶۰) نویسنده است. '+spouse,
 intro+'پدر او (جواد راد) معلم است.',
 intro+'همسر وی، امین سلطانی، نیست.',
 intro+'همسر وی معلم زبان است.',
 intro+'مریم در قم متولد شد. '+spouse,
 intro+spouse+' همسر لیلا راد، جواد زمانی، مترجم است.'
])assert.ok(!passage(text,q)?.answer,text)
const row=passageFeatures(spouse,q)[0]
const pool=personSpans(row,2)
assert.ok(pool.every(z=>z.features.length===39&&z.features.every(Number.isFinite)))
assert.equal(pool.at(-1).answer,'امین سلطانی')
