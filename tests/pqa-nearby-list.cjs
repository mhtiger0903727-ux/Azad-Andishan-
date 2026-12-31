const assert=require('node:assert/strict')
const {nearbyListPool,passageFeatures}=require('../ai/reader')
const question='رشته‌های این آموزشگاه را نام ببرید؟'
const text='خطاطی، نقاشی و طراحی در اینجا تدریس می‌شوند. آموزشگاه چند رشته دارد. رشته‌های جدید شامل سفال، بافت و چاپ هستند.'
const rows=passageFeatures(text,question)
const selected={index:2,sentence:rows[1].text}
const candidates=nearbyListPool(rows,question,selected)
assert.deepEqual([...new Set(candidates.map(x=>x.index))],[1,3])
assert.ok(candidates.some(x=>x.answer==='سفال، بافت و چاپ'))
assert.ok(candidates.every(x=>rows[x.index-1].text.includes(x.answer)&&x.features.every(Number.isFinite)))
assert.deepEqual(nearbyListPool(rows,'آموزشگاه چند سال دارد؟',selected),[])
