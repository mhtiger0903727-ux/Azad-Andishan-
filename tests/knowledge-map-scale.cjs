const assert=require('node:assert/strict')
const k=require('../ai/knowledge')
const {domain,plan}=require('../training/research.cjs')
const cases=[
 ['مقیاس نقشه چیست؟','geo-map-scale'],
 ['مقیاس یک نقشه چه معنایی دارد؟','geo-map-scale'],
 ['انواع مقیاس نقشه چیستند؟','geo-scale-types'],
 ['شیوه‌های نمایش مقیاس نقشه چگونه است؟','geo-scale-types'],
 ['چگونه فاصله واقعی را با مقیاس نقشه محاسبه کنیم؟','geo-scale-distance'],
 ['فرمول فاصله روی زمین با مقیاس عددی چیست؟','geo-scale-distance'],
 ['تفاوت مقیاس بزرگ و مقیاس کوچک نقشه چیست؟','geo-large-small-scale'],
 ['نوار مقیاس در نقشه چه کاربردی دارد؟','geo-scale-bar'],
 ['مقیاس خطی نقشه چیست؟','geo-scale-bar']
]
for(const [q,id] of cases){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.ok(h.sources.every(x=>x.checked==='2027-01-02'))
 assert.equal(h.confidence,'cross-checked')
 assert.ok(new Set(h.sources.map(s=>domain(s.url))).size>=2)
}
assert.equal(k.lookup('مقیاس نقشه و انواع مقیاس و نوار مقیاس چیست؟'),null)
assert.equal(k.lookup('مقیاس موسیقی چیست؟'),null)
assert.equal(domain('https://open.lib.umn.edu/mapping1e/chapter/3-scale-and-projections/'),'open.lib.umn.edu')
assert.equal(domain('https://umn.edu/'),null)
assert.equal(domain('https://open.lib.umn.edu.evil.invalid/'),null)
assert.notEqual(plan().expected,'geo-map-scale')
