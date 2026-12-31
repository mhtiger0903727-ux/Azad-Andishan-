const assert=require('node:assert/strict')
const {passageFeatures,quantityPool}=require('../ai/reader')
function candidates(text,q){
 const pool=quantityPool(passageFeatures(text,q),q)
 assert.ok(pool.every(z=>z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
 return pool.map(z=>z.answer)
}
assert.deepEqual(candidates('او چهل و چهارمین رئیس بود.','او چندمین رئیس بود؟'),['چهل و چهارمین'])
assert.deepEqual(candidates('مسیر ۲۱٬۱۹۶ کیلومتر است.','طول مسیر چقدر است؟'),['۲۱٬۱۹۶','۲۱٬۱۹۶ کیلومتر'])
assert.deepEqual(candidates('مسیر سه کیلومتر است.','مسیر کجاست؟'),[])
