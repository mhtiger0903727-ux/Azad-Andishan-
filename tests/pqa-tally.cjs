const assert=require('node:assert/strict')
const {passageFeatures,tallyPool}=require('../ai/reader')
const text='سارا دو خواهر و سه برادر دارد.'
for(const [role,answer] of [['داداش','سه برادر'],['برادر','سه برادر'],['خواهر','دو خواهر']]){
 const q='سارا چند تا '+role+' دارد؟'
 const rows=passageFeatures(text,q)
 const pool=tallyPool(rows,q)
 assert.ok(pool.some(z=>z.answer===answer&&z.features[5]))
 assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
 assert.deepEqual(tallyPool([],q),[])
}
