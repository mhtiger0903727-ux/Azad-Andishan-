const assert=require('node:assert/strict')
const k=require('../ai/knowledge.js'),{session}=require('../ai/workshop.js')
const {plan,domain}=require('../training/research.cjs')
const probes=[
 ['پیوند شیمیایی چیست؟','chem-bond','پایدارتر'],
 ['تعریف پیوند شیمیایی چیه؟','chem-bond','انرژی'],
 ['پیوند یونی چطور تشکیل می‌شود؟','chem-ionic','مثبت و منفی'],
 ['پیوند یونی یعنی چه؟','chem-ionic','جاذبه'],
 ['پیوند اشتراکی چگونه شکل می‌گیرد؟','chem-covalent','الکترون'],
 ['تعریف پیوند کووالانسی چیست؟','chem-covalent','H₂'],
 ['فرق پیوند یونی و کووالانسی چیست؟','chem-ionic-covalent','اشتراک'],
 ['مقایسه پیوند اشتراکی و یونی چیه؟','chem-ionic-covalent','بار مخالف'],
 ['انرژی گسستن پیوند یعنی چه؟','chem-bond-energy','فاز گازی'],
 ['انرژی شکستن پیوند چیه؟','chem-bond-energy','استحکام']
]
for(const [q,id,fragment] of probes){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.ok(h.answer.includes(fragment),q)
 assert.equal(h.confidence,'cross-checked')
 assert.ok(h.sources.every(s=>domain(s.url)&&s.checked==='2027-01-02'))
 assert.ok(new Set(h.sources.map(s=>domain(s.url))).size>=2)
}
assert.equal(k.lookup('پیوند یونی و پیوند کووالانسی چیست؟'),null)
assert.equal(k.lookup('چرا پیوند یونی پیوند شیمیایی نیست؟'),null)
assert.equal(k.lookup('پیوند دوستی چیست؟'),null)
assert.equal(k.lookup('ساختار اتم چیست؟')?.id,'chem-atom')
assert.equal(k.lookup('تعریف انرژی چیست؟')?.id,'physics-energy')
assert.ok(plan().tierAudit.passed>=5)
assert.notEqual(plan().expected,'chem-bond')
assert.ok(session().answer('دانشنامه: پیوند شیمیایی چیست؟').text.includes('پایدارتر'))
console.log('Bond knowledge retrieval: 10/10; provenance and ambiguity guards passed.')
