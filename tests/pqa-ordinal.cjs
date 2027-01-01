const assert=require('node:assert/strict')
const {passageFeatures,ordinalPool}=require('../ai/reader')
const text='مینا بهرامی بیست و دومین رئیس‌جمهور کشور بود.'
for(const role of ['رییس جمهور','رئیس‌جمهور']){
 const q='مینا بهرامی چندمین '+role+' کشور بود؟'
 const rows=passageFeatures(text,q)
 const pool=ordinalPool(rows,q)
 assert.ok(pool.some(z=>z.answer==='بیست و دومین'&&z.features[0]>=9&&z.features[1]))
 assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
 assert.deepEqual(ordinalPool([],q),[])
}
