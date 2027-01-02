const assert=require('node:assert/strict')
const k=require('../ai/knowledge')
const cases=[
 ['میانگین حسابی چه تعریفی دارد؟','math-arithmetic-mean'],
 ['فرمول میانگین از جمع و تعداد چیست؟','math-arithmetic-mean'],
 ['میانه آماری چگونه محاسبه می‌شود؟','math-median'],
 ['مد در آمار یعنی چه؟','math-mode'],
 ['تفاوت میانگین و میانه چیست؟','math-mean-median'],
 ['اثر داده پرت بر میانگین چیست؟','math-mean-outlier'],
 ['رابطه مجموع و تعداد با میانگین چیست؟','math-mean-sum']
]
// Alternative phrasings must resolve to a real local record with independent publishers.
for(const [q,id] of cases){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.equal(h.confidence,'cross-checked')
 assert.ok(h.sources.every(x=>x.checked==='2027-01-02'))
 assert.ok(new Set(h.sources.map(s=>new URL(s.url).hostname.replace(/^www\./,''))).size>=2)
}
assert.equal(k.lookup('مد جدید لباس چیست؟'),null)
assert.equal(k.lookup('میانگین و میانه چیستند؟'),null)
assert.equal(k.lookup('آیا میانگین و میانه یکی نیستند؟'),null)
assert.ok(k.lookup('اثر داده پرت بر میانگین چیست؟').answer.includes('۳۵'))
