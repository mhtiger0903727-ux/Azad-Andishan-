const assert=require('node:assert/strict')
const {passageFeatures,objectPool}=require('../ai/reader')
const text='باغبان نهال سیب را در حیاط کاشت. سارا کتاب را خواند.'
for(const marker of ['را','رو']){
 const q='باغبان چه چیزی '+marker+' در حیاط کاشت؟'
 const rows=passageFeatures(text,q)
 const pool=objectPool(rows,q)
 assert.ok(pool.some(z=>z.index===1&&z.answer==='نهال سیب'&&z.features[5]===3))
 assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
 assert.deepEqual(objectPool([],q),[])
 assert.deepEqual(objectPool(rows,'باغبان کیست؟'),[])
}
