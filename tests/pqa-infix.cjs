const assert=require('node:assert/strict')
const {passageFeatures,infixPool}=require('../ai/reader')
const question='مینا در چه شهری به دنیا آمد؟'
const sentence='مینا در شهر زیبای شیراز به دنیا آمد.'
const rows=passageFeatures(sentence,question)
const pool=infixPool(rows,question,{index:1,sentence})
assert.ok(pool.some(z=>z.answer==='شهر زیبای شیراز'))
assert.ok(pool.every(z=>sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(infixPool(rows,question,{index:2,sentence}),[])
assert.deepEqual(infixPool(rows,'مینا به دنیا آمد؟',{index:1,sentence}),[])
