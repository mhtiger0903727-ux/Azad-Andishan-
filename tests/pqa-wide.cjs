const assert=require('node:assert/strict')
const r=require('../ai/reader')
const question='کتابخانه در چه شهری ساخته شده است؟'
const text='ساختمان قدیمی کتابخانه در شهر شیراز نزدیک بازار بزرگ و کنار مدرسه تاریخی با هدف نگهداری کتاب‌های نایاب و دست‌نوشته‌های قدیمی ساخته شده است.'
const rows=r.passageFeatures(text,question)
const get=limit=>r.votePool(rows,question,{index:1,sentence:rows[0].text},limit)
const narrow=get(5),wide=get(15)
assert.deepEqual(get(),narrow)
assert.throws(()=>get(0),RangeError)
assert.ok(narrow.length>0&&narrow.length<=15)
assert.ok(wide.length>narrow.length&&wide.length<=45)
assert.equal(new Set(wide.map(z=>z.answer)).size,wide.length)
for(const item of wide){
 assert.ok(text.includes(item.answer))
 assert.ok(item.features.every(Number.isFinite))
 const ranks=item.features.slice(3,6)
 assert.ok(ranks.every(x=>x>=1&&x<=16)&&Math.min(...ranks)<=15)
}
for(const a of narrow){
 const b=wide.find(z=>z.answer===a.answer)
 assert.ok(b)
 assert.deepEqual(b.features.slice(3,6).map(x=>Math.min(x,6)),a.features.slice(3,6))
}
