const assert=require('node:assert/strict')
const {islandPool,passageFeatures}=require('../ai/reader')
const question='مریم در کدام شهر به دنیا آمد؟'
const text='مریم در تبریز به دنیا آمد. پدر او در شیراز زندگی کرد.'
const rows=passageFeatures(text,question)
const pool=islandPool(rows,question)
assert.ok(pool.some(z=>z.answer==='تبریز'&&z.index===1))
assert.ok(pool.every(z=>rows[z.index-1].text.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(islandPool(rows.map(({text,seq,tokens})=>({text,seq,tokens})),question),pool)
assert.deepEqual(islandPool(rows,'مسافت پرواز چقدر بود؟'),[])
assert.deepEqual(islandPool([],question),[])
