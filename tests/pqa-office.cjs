const assert=require('node:assert/strict')
const {passageFeatures,officePool}=require('../ai/reader')
const text='سارا مدیر شرکت بود. پدرش، علی، رئیس سازمان ورزش در شهر بود.'
for(const role of ['پدر','بابای']){
 const q='شغل '+role+' سارا چه بود؟'
 const rows=passageFeatures(text,q)
 const pool=officePool(rows,q)
 assert.ok(pool.some(z=>z.index===2&&z.answer==='رئیس سازمان ورزش'&&z.features[10]))
 assert.ok(!pool.some(z=>z.index===1&&z.features[10]))
 assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
 assert.deepEqual(officePool([],q),[])
}
