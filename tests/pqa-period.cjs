const assert=require('node:assert/strict')
const {periodPool,passageFeatures}=require('../ai/reader')
const question='باغبان چه زمانی بذرها را کاشت؟'
const text='باغبان در اواخر زمستان بذرها را کاشت. او در اوایل تابستان محصول را برداشت.'
const rows=passageFeatures(text,question)
const pool=periodPool(rows,question)
assert.ok(pool.some(z=>z.index===1&&z.answer==='اواخر زمستان'))
assert.ok(pool.some(z=>z.index===2&&z.answer==='اوایل تابستان'))
assert.ok(pool.every(z=>rows[z.index-1].text.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(periodPool(rows,'باغبان چه چیزی کاشت؟'),[])
assert.deepEqual(periodPool([],question),[])
