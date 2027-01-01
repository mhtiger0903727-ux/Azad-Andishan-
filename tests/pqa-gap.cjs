const assert=require('node:assert/strict')
const {passageFeatures,gapPool}=require('../ai/reader')
const text='مربی سارا بهرامی تیم را تمرین داد. علی در شهر ماند.'
const q='چه کسی تیم را تمرین داد؟'
const rows=passageFeatures(text,q)
const pool=gapPool(rows,q)
assert.ok(pool.some(z=>z.index===1&&z.answer==='سارا بهرامی'))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.equal(new Set(pool.map(x=>x.features.length)).size,1)
assert.deepEqual(gapPool([],q),[])
assert.deepEqual(gapPool(rows,'ا'.repeat(181)),[])
