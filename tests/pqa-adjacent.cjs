const assert=require('node:assert/strict')
const {passageFeatures}=require('../ai/reader')
const {adjacent}=require('../training/pqa-adjacent.cjs')
const q='سارا در کدام شهر به دنیا آمد؟'
const rows=passageFeatures('سارا یک نویسنده است. او در شیراز به دنیا آمد. کتاب او در اصفهان چاپ شد.',q)
const pool=adjacent(rows,q,{index:1,sentence:rows[0].text})
for(const shift of [0,1])assert.ok(pool.some(z=>z.shift===shift))
for(const z of pool){
 assert.equal(z.sourceIndex,1+z.shift)
 assert.ok(rows[z.sourceIndex-1].text.includes(z.answer))
 assert.ok(z.features.every(Number.isFinite))
}
assert.deepEqual(adjacent(rows,q,{index:3,sentence:rows[2].text}),[])
assert.deepEqual(adjacent(rows,q,{index:1,sentence:rows[1].text}),[])
