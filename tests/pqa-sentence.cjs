const assert=require('node:assert/strict')
const {passageFeatures,sentencePool}=require('../ai/reader')
const text='باغبان هر روز به درختان باغ آب می‌دهد. امروز هوا صاف است.'
const q='باغبان هر روز چه کار می‌کند؟'
const rows=passageFeatures(text,q)
const pool=sentencePool(rows,q)
assert.ok(pool.some(z=>z.index===1&&z.answer==='باغبان هر روز به درختان باغ آب می‌دهد'))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(sentencePool([],q),[])
assert.deepEqual(sentencePool(rows,'آهنربا چیست؟'),[])
