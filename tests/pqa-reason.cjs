const assert=require('node:assert/strict')
const {passageFeatures,reasonPool}=require('../ai/reader')
const question='چرا مسابقه لغو شد؟'
const text='مسابقه به علت باران شدید لغو شد.'
const rows=passageFeatures(text,question)
const pool=reasonPool(rows,question)
for(const answer of ['باران شدید','به علت باران شدید'])assert.ok(pool.some(z=>z.answer===answer))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(reasonPool(rows,'مسابقه کجا بود؟'),[])
assert.deepEqual(reasonPool([],question),[])
