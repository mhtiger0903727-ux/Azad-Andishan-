const assert=require('node:assert/strict')
const {passageFeatures,repairPool}=require('../ai/reader')
const text='مریم در کتابخانهٔ شهر چند کتاب داستانی خواند.'
const question='مریم چه چیزی خواند؟'
const pool=repairPool(passageFeatures(text,question),question,{index:1,sentence:text,answer:'داستانی'})
assert.ok(pool.some(z=>z.answer==='داستانی'))
assert.ok(pool.some(z=>z.answer==='چند کتاب داستانی'))
assert.ok(pool.every(z=>text.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(repairPool(passageFeatures(text,question),question,{index:1,sentence:text,suggestion:'عبارت ناموجود'}),[])
