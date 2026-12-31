const assert=require('node:assert/strict')
const {groundedPool,passageFeatures}=require('../ai/reader')
const question='مریم در کدام شهر به دنیا آمد؟'
const sentence='مریم در شهر تبریز به دنیا آمد.'
const rows=passageFeatures(sentence+' مریم در شیراز تحصیل کرد.',question)
const selected={index:1,sentence,score:.6}
const pool=groundedPool(rows,question,selected)
assert.ok(pool.length>1)
assert.ok(pool.every(z=>sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.equal(new Set(pool.map(z=>z.answer)).size,pool.length)
assert.deepEqual(groundedPool(rows,question,{...selected,index:2}),[])
assert.deepEqual(groundedPool([],question,selected),[])
