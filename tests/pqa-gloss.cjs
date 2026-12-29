const assert=require('node:assert/strict')
const {passage,passageFeatures,glossCandidates}=require('../ai/reader')
const W=require('../ai/workshop')
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
const sentence='سفالگری یا کوزه‌گری (در زبان محلی) هنر ساخت ظروف گلی است.'
const question='سفالگری چیست؟'
const row=passageFeatures(sentence,question)[0]
const pool=glossCandidates(row,question)
assert.ok(pool.some(z=>z.answer==='هنر ساخت ظروف گلی است'))
for(const {answer,features} of pool){
 assert.ok(sentence.includes(answer))
 assert.equal(features.length,36)
 assert.ok(features.every(Number.isFinite))
}
for(const q of ['سفال چیست؟','نام سفالگری چیست؟','سفالگری چه زمانی شروع شد؟','معنی نقاشی چیست؟']){
 assert.deepEqual(glossCandidates(row,q),[])
}
for(const text of ['سفالگری هنر نقاشی نیست.','سفالگری شاید یکی از هنرهای باستانی باشد.']){
 assert.deepEqual(glossCandidates(passageFeatures(text,question)[0],question),[])
}
const session=W.session()
session.answer('متن: '+sentence+' '+padding)
assert.equal(session.answer(question)?.text,'هنر ساخت ظروف گلی است\n[جملهٔ ۱] '+sentence)
assert.ok(!passage(sentence+' '+padding,'تاریخ شروع سفالگری چیست؟')?.answer)
