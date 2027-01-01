const assert=require('node:assert/strict')
const {passageFeatures,calendarPool}=require('../ai/reader')
const question='جشن محلی روستا چه زمانی برگزار می‌شود؟'
const text='جشن محلی روستا در اواخر بهار یا اوایل تابستان برگزار می‌شود. در پاییز و زمستان بازار تعطیل است.'
const rows=passageFeatures(text,question)
const pool=calendarPool(rows,question)
assert.ok(pool.some(z=>z.answer==='در اواخر بهار یا اوایل تابستان'&&z.features[9]&&z.features[19]===2))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.ok(!pool.some(z=>z.index===2&&z.features[9]))
assert.deepEqual(calendarPool(rows,'جشن کجاست؟'),[])
assert.deepEqual(calendarPool([],question),[])
