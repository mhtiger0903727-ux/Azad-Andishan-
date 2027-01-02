const assert=require('node:assert/strict')
const k=require('../ai/knowledge.js'),{session}=require('../ai/workshop.js')
const {plan,domain}=require('../training/research.cjs')
const probes=[
 ['شبکهٔ رایانه‌ای چیست؟','tech-network','دستگاه'],
 ['شبکه کامپیوتری چه فایده‌ای دارد؟','tech-network','فایل'],
 ['تفاوت شبکه محلی و شبکه گسترده چیست؟','tech-lan-wan','WAN'],
 ['فرق LAN و WAN چیه؟','tech-lan-wan','LAN'],
 ['تفاوت سوئیچ با مسیریاب چیست؟','tech-router-switch','میان شبکه'],
 ['router و switch چه هستند؟','tech-router-switch','بسته'],
 ['پروتکل ارتباطی یعنی چه؟','tech-protocol','TCP'],
 ['پروتکل شبکه چیست؟','tech-protocol','قواعد'],
 ['کلاینت و سرور چه نقشی دارند؟','tech-client-server','درخواست'],
 ['تفاوت کارخواه و خدمت‌دهنده چیست؟','tech-client-server','سرور']
]
for(const [q,id,fragment] of probes){
 const h=k.lookup(q)
 assert.equal(h?.id,id,q)
 assert.ok(h.answer.includes(fragment),q)
 assert.equal(h.confidence,'cross-checked')
 assert.ok(h.sources.every(s=>domain(s.url)&&s.checked==='2027-01-02'))
 assert.ok(new Set(h.sources.map(s=>domain(s.url))).size>=2)
}
assert.equal(k.lookup('فرق روتر و سوئیچ و LAN و WAN چیست؟'),null)
assert.equal(k.lookup('شبکه رایانه‌ای چیست و چرا شبکه نیست؟'),null)
assert.equal(k.lookup('شبکه های اجتماعی چه هستند؟'),null)
assert.equal(domain('https://www.cisco.com.invalid/page'),null)
assert.equal(domain('https://www.ibm.com/think/topics/networking?private=1'),null)
assert.ok(plan().tierAudit.passed>=4)
assert.notEqual(plan().expected,'tech-network')
assert.ok(session().answer('دانشنامه: شبکه رایانه ای چیست؟').text.includes('دستگاه'))
console.log('Network retrieval: 10/10; ambiguity, provenance and public-domain guards passed.')
