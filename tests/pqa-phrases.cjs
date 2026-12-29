const assert=require('node:assert/strict')
const {passage,passageFeatures,phrasePool}=require('../ai/reader')
const question='نام نخستین نمایش این گروه چه بود؟'
const text='این گروه نخستین نمایش خود را با نام «ابرهای آبی» اجرا کرد.'
const rows=passageFeatures(text,question)
const pool=phrasePool(rows,question,{index:1,score:.6})
assert.equal(pool.length,20)
assert.ok(pool.some(p=>p.answer==='ابرهای آبی'))
for(const {answer,features} of pool){
 assert.ok(text.includes(answer))
 assert.equal(features.length,92)
 assert.ok(features.every(Number.isFinite))
}
assert.deepEqual(phrasePool(rows,question,{index:2}),[])
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
assert.ok(!passage(padding+' نام نمایش هنوز مشخص نیست.',question)?.answer)
assert.ok(!passage(padding+text,'نام نخستین مدیر کتابخانه چه بود؟')?.answer)
