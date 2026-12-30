const assert=require('node:assert/strict')
const {passage,passageFeatures,longPool}=require('../ai/reader')
const W=require('../ai/workshop')
const padding='مردم این منطقه در گذشته برای ساخت وسایل از مواد محلی استفاده می‌کردند. '
const answer='پژوهشگر به دنبال کشف راز ستارگان و سیارات است'
const text=padding+answer+'. '+padding.repeat(5)
const q='پژوهشگر در کل دنبال چی هست؟'
const hit=passage(text,q)
assert.equal(hit.answer,answer)
assert.equal(hit.index,2)
const pool=longPool(passageFeatures(text,q),q,hit)
assert.ok(pool.some(x=>x.answer===answer))
assert.ok(pool.every(x=>x.features.every(Number.isFinite)&&hit.sentence.includes(x.answer)))
const s=W.session()
s.answer('متن: '+text)
assert.equal(s.answer(q).text.split('\n')[0],answer)
assert.ok(!passage(text.replace('سیارات است','سیارات نیست'),q)?.answer)
assert.ok(!passage(text,'نقاش در کل دنبال چی هست؟')?.answer)
