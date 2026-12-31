const assert=require('node:assert/strict')
const {passageFeatures,mentionPool}=require('../ai/reader')
const question='چه کسی تیم را تمرین داد؟'
const text='مربی سارا بهرامی تیم را تمرین داد. سارا بهرامی در شهر ماند.'
const rows=passageFeatures(text,question)
const pool=mentionPool(rows,question)
assert.ok(pool.some(z=>z.answer==='سارا بهرامی'&&z.features[25]===2))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(mentionPool(rows,'تیم کجا رفت؟'),[])
assert.deepEqual(mentionPool([],question),[])
