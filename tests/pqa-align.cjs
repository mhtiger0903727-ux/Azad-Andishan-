const assert=require('node:assert/strict')
const {passageFeatures,alignPool}=require('../ai/reader')
const q='مدرسه‌های قدیمی شهر چه رنگی بودند؟'
const text='باغ در کنار خیابان است. مدرسه قدیمی شهر آبی بود. رنگ ماشین قرمز است.'
const rows=passageFeatures(text,q),pool=alignPool(rows,q)
assert.equal(pool.length,3)
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.features.every(Number.isFinite)))
assert.ok(pool[1].features.at(-45)>pool[0].features.at(-45))
assert.deepEqual(alignPool([],q),[])
assert.deepEqual(alignPool(rows,'ا'.repeat(181)),[])
