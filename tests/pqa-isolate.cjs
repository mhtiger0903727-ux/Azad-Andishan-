const assert=require('node:assert/strict')
const {passageFeatures,isolatePool}=require('../ai/reader')
const text='کتاب مجموعه‌ای از صفحه‌های نوشته شده است که با هم صحافی شده‌اند. کتابخانه محل نگهداری کتاب است.'
const q='کتاب را تعریف کنید؟'
const rows=passageFeatures(text,q)
const pool=isolatePool(rows,q)
assert.ok(pool.some(z=>z.index===1&&z.answer.startsWith('مجموعه‌ای')))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(isolatePool(rows.slice(0,1),q),[])
assert.deepEqual(isolatePool(rows,'آهنربا چیست؟'),[])
