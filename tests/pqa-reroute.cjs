const assert=require('node:assert/strict')
const {passageFeatures,reroutePool}=require('../ai/reader')
const question='رنگ دروازه اصلی مدرسه چیست؟'
const text='باغ قدیمی دو درخت دارد. رنگ دروازه اصلی مدرسه آبی است. خانه در کنار مدرسه است.'
const rows=passageFeatures(text,question)
const pool=reroutePool(rows,question)
assert.equal(pool.length,3)
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.features.every(Number.isFinite)))
assert.ok(pool[1].features.at(-21)>pool[0].features.at(-21))
assert.deepEqual(reroutePool([],question),[])
