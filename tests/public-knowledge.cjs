const assert=require('node:assert/strict')
const k=require('../ai/knowledge.js')
const {session}=require('../ai/workshop.js')
assert.equal(k.size,13)
const cases=[
 ['منظومه شمسی چند سیاره دارد؟','planets-count'],
 ['نام سیاره های منظومه شمسی چیست؟','planets-order'],
 ['در SI چند یکای پایه داریم؟','si-count'],
 ['واحد طول چیه؟','si-length'],
 ['جرم را با چه یکایی اندازه می‌گیرند؟','si-mass'],
 ['یکای زمان چیست؟','si-time'],
 ['سرعت نور در خلأ چقدر است؟','light-vacuum'],
 ['بارش یعنی چه؟','precipitation'],
 ['کسر یعنی چی؟','fraction-meaning'],
 ['صورت و مخرج در کسر چه چیزی را نشان می‌دهند؟','fraction-parts'],
 ['کسرهای هم‌ارز چگونه ساخته می‌شوند؟','equal-fractions'],
 ['تعریف نسبت در ریاضی چیست؟','ratio-meaning'],
 ['مفهوم تناسب چیست؟','proportion-meaning']
]
// One extra form is checked after normalization, not an exact stored question.
for(const [q,id] of cases){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.ok(h.source.url.startsWith('https://')&&h.source.checked==='2027-01-01')
}
assert.equal(k.lookup('صورت کسر چیست؟')?.id,'fraction-parts')
assert.equal(k.lookup('مخرج کسر چیست؟')?.id,'fraction-parts')
assert.equal(k.lookup('پایتخت کشور فرانسه کجاست؟'),null)
assert.equal(k.lookup('واحد جرم و زمان چیست؟'),null)
assert.equal(k.lookup('واحد جرم چیست و چرا کیلوگرم نیست؟'),null)
assert.equal(k.nextStudy().topic,'زیست‌شناسی')
for(const [q] of cases.slice(-5)){
 const h=k.lookup(q)
 assert.equal(h.confidence,'cross-checked')
 assert.equal(new Set(h.sources.map(s=>new URL(s.url).hostname)).size,2)
}
assert.equal(k.nextStudy().status,'needs-source-verification')
assert.equal(k.inventory().reduce((a,b)=>a+b.count,0),k.size)
const chat=session()
assert.ok(chat.answer('دانشنامه: یکای جرم چیست؟').text.includes('کیلوگرم'))
assert.ok(chat.answer('دانشنامه: پایتخت فرانسه کجاست؟').text.includes('پاسخ تأییدشده'))
assert.equal(chat.answer('موضوع یادگیری بعدی').operation,'learning-plan')
chat.answer('متن: رنگ مدرسه آبی است.')
assert.notEqual(chat.answer('دانشنامه: یکای جرم چیست؟')?.operation,'knowledge')
