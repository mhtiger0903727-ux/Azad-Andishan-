const assert=require('node:assert/strict')
const {passageFeatures,copulaPool}=require('../ai/reader')
const question='جنس بدنه چیست؟'
const phrase='چوبِ فشرده'
const text='جنس بدنه، '+phrase+'‌است.'
const pool=copulaPool(passageFeatures(text,question),question)
assert.ok(pool.some(z=>z.answer===phrase))
assert.ok(pool.every(z=>z.sentence.includes(z.answer+'‌است')&&z.features.every(Number.isFinite)))
const separated=passageFeatures(text.replace('‌است',' است'),question)
assert.deepEqual(copulaPool(separated,question),[])
assert.ok(copulaPool(separated,question,true).some(z=>z.answer===phrase))
assert.deepEqual(copulaPool(passageFeatures('او راست ایستاد.',question),question),[])
