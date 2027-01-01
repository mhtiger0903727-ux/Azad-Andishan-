const assert=require('node:assert/strict')
const {passageFeatures,windowPool}=require('../ai/reader')
const text='کتاب مجموعه‌ای از صفحه‌های نوشته شده است که با هم صحافی شده‌اند. کتابخانه محل نگهداری کتاب است. این کار تاریخچه‌ای طولانی دارد.'
const q='کتاب را تعریف کنید؟'
const rows=passageFeatures(text,q)
const pool=windowPool(rows,q)
assert.ok(pool.some(z=>z.index===1&&z.answer.startsWith('مجموعه‌ای')))
assert.ok(pool.every(z=>rows[z.index-1].text===z.sentence&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(windowPool(rows.slice(0,2),q),[])
assert.deepEqual(windowPool(rows,'آهنربا چیست؟'),[])
