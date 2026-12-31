const assert=require('node:assert/strict')
const {passageFeatures,duoPool}=require('../ai/reader')
const question='باغ چه محصولاتی دارد؟'
const text='باغ سیب و گلابی دارد. درختان بلند هستند.'
const rows=passageFeatures(text,question)
const pool=duoPool(rows,question)
assert.ok(pool.some(z=>z.answer==='سیب و گلابی'&&z.index===1))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(duoPool(passageFeatures('باغ سیب دارد و باران می‌بارد.',question),question),[])
assert.deepEqual(duoPool([],question),[])
