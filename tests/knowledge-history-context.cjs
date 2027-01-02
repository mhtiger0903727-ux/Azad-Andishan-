const assert=require('node:assert/strict')
const k=require('../ai/knowledge')
const {domain,plan}=require('../training/research.cjs')
const cases=[
 ['چرا در تاریخ باید بافت زمانی سند را بررسی کرد؟','history-context'],
 ['زمینهٔ تاریخی سند چه اهمیتی دارد؟','history-context'],
 ['سرنخ‌های تاریخی در عکس چه هستند؟','history-context-clues'],
 ['سرنخ‌های تعیین زمان منبع چگونه شناخته می‌شوند؟','history-context-clues'],
 ['هدف پدیدآورندهٔ سند تاریخی چه نقشی دارد؟','history-source-purpose'],
 ['هدف نویسندهٔ منبع چه تاثیری دارد؟','history-source-purpose'],
 ['چرا حاشیه‌نویسی سند تاریخی را بررسی کنیم؟','history-annotation'],
 ['توضیح بایگان روی سند چگونه بررسی می‌شود؟','history-annotation']
]
for(const [q,id] of cases){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.equal(h.confidence,'cross-checked')
 assert.ok(h.sources.every(x=>x.checked==='2027-01-02'))
 assert.ok(new Set(h.sources.map(s=>domain(s.url))).size>=2)
}
assert.equal(k.lookup('چگونه سند تاریخی را بررسی کنیم؟')?.id,'history-document')
assert.equal(k.lookup('چه کسی امروز سند را فرستاد؟'),null)
assert.equal(k.lookup('چگونه بافت تاریخی و هدف نویسندهٔ سند را بررسی کنیم؟'),null)
assert.notEqual(plan().expected,'history-context')
