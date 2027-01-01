const assert=require('node:assert/strict')
const {passageFeatures,atlasPool}=require('../ai/reader')
const question='مریم رضایی در کدام شهر متولد شد؟'
const text='مریم رضایی در شیراز متولد شد. او در تهران زندگی کرد.'
const rows=passageFeatures(text,question)
const pool=atlasPool(rows,question,{شیراز:[9,4,3,1]})
assert.ok(pool.some(z=>z.answer==='شیراز'&&z.index===1&&z.features[4]===9))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(atlasPool(rows,'او چه کاری انجام داد؟'),[])
assert.deepEqual(atlasPool([],question),[])
