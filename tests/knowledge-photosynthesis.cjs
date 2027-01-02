const assert=require('node:assert/strict')
const k=require('../ai/knowledge.js'),{session}=require('../ai/workshop.js')
const {plan,domain}=require('../training/research.cjs')
const probes=[
 ['فتوسنتز چیست؟','bio-photosynthesis','انرژی شیمیایی'],
 ['تعریف فوتوسنتز چیه؟','bio-photosynthesis','اکسیژن'],
 ['معادله فتوسنتز چیست؟','bio-photo-equation','C₆H₁₂O₆'],
 ['مواد اولیه و محصولات فتوسنتز کدامند؟','bio-photo-equation','CO₂'],
 ['سبزینه چه کاری می‌کند؟','bio-chlorophyll','نور'],
 ['تعریف کلروفیل چیست؟','bio-chlorophyll','رنگدانه'],
 ['کلروپلاست چیست؟','bio-chloroplast','اندامک'],
 ['سبزدیسه چه نقشی دارد؟','bio-chloroplast','فتوسنتز'],
 ['مراحل فتوسنتز چیست؟','bio-photo-stages','ATP'],
 ['چرخه کالوین در فتوسنتز چیست؟','bio-photo-stages','NADPH'],
 ['اهمیت فتوسنتز در زنجیره غذایی چیست؟','bio-photo-foodweb','شبکه'],
 ['نقش فتوسنتز در طبیعت چیست؟','bio-photo-foodweb','کربن دی‌اکسید']
]
for(const [q,id,fragment] of probes){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.ok(h.answer.includes(fragment),q)
 assert.equal(h.confidence,'cross-checked')
 assert.ok(h.sources.every(s=>domain(s.url)&&s.checked==='2027-01-02'))
 assert.ok(new Set(h.sources.map(s=>domain(s.url))).size>=2)
}
assert.equal(k.lookup('کلروفیل و کلروپلاست چیست؟'),null)
assert.equal(k.lookup('چرا فتوسنتز وجود ندارد؟'),null)
assert.equal(k.lookup('نورساخت چیست و مراحل آن چیست؟')?.id,'bio-photo-stages')
assert.equal(k.lookup('ساختار اتم چیست؟')?.id,'chem-atom')
assert.equal(k.lookup('تعریف انرژی چیست؟')?.id,'physics-energy')
assert.ok(plan().tierAudit.passed>=6)
assert.notEqual(plan().expected,'bio-photosynthesis')
assert.ok(session().answer('دانشنامه: فتوسنتز چیست؟').text.includes('انرژی شیمیایی'))
console.log('Photosynthesis knowledge retrieval: 12/12; provenance and ambiguity guards passed.')
