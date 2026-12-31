const assert=require('node:assert/strict')
const {passageFeatures,anchorPool}=require('../ai/reader')
const question='رنگ دروازه اصلی چیست؟'
const text='رنگ دروازه اصلی آبی روشن است.'
const pool=anchorPool(passageFeatures(text,question),question)
assert.ok(pool.some(z=>z.answer==='آبی روشن'&&z.features[4]===3))
assert.ok(pool.every(z=>z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(anchorPool(passageFeatures(text+' '+text,question),question),[])
assert.deepEqual(anchorPool([],question),[])
const reverse='تالار پارک در کدام شهر قرار دارد؟'
const rows=passageFeatures('ساختمان در تبریز قرار دارد.',reverse)
assert.ok(anchorPool(rows,reverse).some(z=>z.answer==='تبریز'&&z.features[8]===-1))
