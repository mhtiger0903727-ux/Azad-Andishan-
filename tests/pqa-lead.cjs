const assert=require('node:assert/strict')
const {passage,leadFeatures}=require('../ai/reader')
const W=require('../ai/workshop')
const intro='شب گذشته چند ستاره در آسمان دیده شدند.'
const bio='کامران راد (زادهٔ ۵ تیر ۱۳۶۱ در ساری) مترجم است.'
const family='راد دو برادر و یک خواهر دارد.'
const text=[intro,bio,family,...Array(6).fill('در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود.')].join(' ')
const q='کامران راد چندتا خواهر و برادر داره؟'
const hit=passage(text,q)
assert.equal(hit.answer,'دو برادر و یک خواهر')
assert.equal(hit.index,3)
assert.equal(hit.sentence,family)
assert.ok(!passage(text,q,false,false)?.answer)
assert.ok(leadFeatures([intro,bio,family],q).every(Number.isFinite))
const s=W.session()
s.answer('متن: '+text)
assert.equal(s.answer(q).text,'دو برادر و یک خواهر\n[جملهٔ ۳] '+family)
assert.ok(!passage(text,'مریم جلالی چندتا خواهر و برادر داره؟')?.answer)
