const assert=require('node:assert/strict')
const {passageFeatures,bridgePool}=require('../ai/reader')
const question='چرا درختان باغ خشک شدند؟'
const first='درختان باغ سال‌ها آب کافی دریافت نکردند.'
const second='به همین دلیل بیشتر درختان خشک شدند.'
const third='بعدها یک باغ تازه در نزدیکی شهر ساخته شد.'
const rows=passageFeatures([first,second,third].join(' '),question)
const pool=bridgePool(rows,question)
assert.ok(pool.some(z=>z.index===1&&z.answer===first+' '+second.slice(0,-1)))
assert.ok(pool.every(z=>z.sentence===rows[z.index-1].text&&z.following===rows[z.index].text))
assert.ok(pool.every(z=>(z.sentence+' '+z.following).includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(bridgePool([rows[0]],question),[])
assert.deepEqual(bridgePool(rows,'هواپیما چه ساعتی حرکت کرد؟'),[])
