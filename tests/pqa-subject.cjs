const assert=require('node:assert/strict')
const {passageFeatures,subjectPool}=require('../ai/reader')
const question='کتاب چیست؟'
const text='کتاب یک نوشته است. کتاب یک ابزار آموزشی است.'
const rows=passageFeatures(text,question)
const pool=subjectPool(rows,question)
assert.deepEqual(pool.slice(0,2).map(t=>t.answer),['کتاب یک نوشته است','یک نوشته است'])
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(subjectPool(rows,'کتاب کجاست؟'),[])
assert.deepEqual(subjectPool([],question),[])
