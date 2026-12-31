const assert=require('node:assert/strict')
const {passageFeatures,junctionPool}=require('../ai/reader')
const question='پایتخت کشور ایران کدام شهر است؟'
const text='پایتخت کشور ایران شهر تهران است. شیراز در جنوب ایران قرار دارد.'
const rows=passageFeatures(text,question)
const pool=junctionPool(rows,question)
assert.ok(pool.some(z=>z.answer==='تهران'&&z.index===1))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)))
assert.ok(pool.every(z=>z.features[1]>=2&&z.features[2]>=2&&z.features.every(Number.isFinite)))
assert.equal(new Set(pool.map(z=>z.answer)).size,pool.length)
assert.deepEqual(junctionPool([],question),[])
