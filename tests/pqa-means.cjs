const assert=require('node:assert/strict')
const {passage,meansPool,passageFeatures}=require('../ai/reader')
const W=require('../ai/workshop')
const padding=' در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود.'.repeat(6)
const sentence='نور و تهویه در انبار به وسیله دریچه‌های تعبیه شده در سقف تأمین می‌شد.'
const text=sentence+padding
const q='نور انبار چه جوری تامین می شد؟'
const answer='به وسیله دریچه‌های تعبیه شده در سقف'
const h=passage(text,q)
assert.equal(h?.answer,answer)
assert.equal(h?.sentence,sentence)
const pool=meansPool(passageFeatures(text,q),q,h)
assert.ok(pool.some(x=>x.answer===answer))
assert.ok(pool.every(x=>x.features.every(Number.isFinite)))
const session=W.session()
session.answer('متن: '+text)
assert.equal(session.answer(q).text.split('\n')[0],answer)
assert.ok(!passage(text.replace('می‌شد','نمی‌شد'),q)?.answer)
assert.ok(!passage(text,'نور سالن چه جوری تامین می شد؟')?.answer)
