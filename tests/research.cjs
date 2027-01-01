const assert=require('node:assert/strict')
const {plan,stage,collect,collectReport,domain,limits}=require('../training/research.cjs')
const p=plan()
assert.equal(plan(undefined,['فناوری']).topic,'فناوری')
assert.equal(plan(undefined,['unrecognized private tag']).topic,p.topic)
assert.ok(p.coverage>=0&&p.queries.length===2&&p.queries.every(q=>q.length<100))
assert.equal(domain('https://openstax.org/books/test'),'openstax.org')
for(const url of ['http://openstax.org/a','https://openstax.org.bad.com/a','https://evil.com/a','https://user@openstax.org/a','https://openstax.org/a?token=private','https://127.0.0.1/a'])assert.equal(domain(url),null)
const sample={answer:'این یک خلاصهٔ نمونه است.',date:'2027-01-01',verification:'cross-checked',sources:[{url:'https://openstax.org/test'},{url:'https://www.mathsisfun.com/test'}]}
assert.equal(stage([sample])[0].status,'verified-proposal')
assert.equal(stage([sample,sample])[1].status,'review')
assert.equal(stage([sample],[sample])[0].status,'review')
assert.ok(stage([{...sample,id:'example',answer:'خلاصهٔ تازه'}],[{...sample,id:'example'}])[0].reason.includes('duplicate-id'))
assert.equal(domain('https://medlineplus.gov/genetics/understanding/basics/cell/'),'medlineplus.gov')
assert.equal(stage([{...sample,sources:[{url:'https://openstax.org/a'},{url:'https://www.openstax.org/b'}]}])[0].status,'review')
assert.equal(stage([{...sample,verification:'unverified'}])[0].status,'review')
;(async()=>{
 let searches=0,reads=0
 const pages=await collect(p,{
  async search(q,opt){searches++;assert.ok(opt.limit<=4);return ['https://openstax.org/a','https://evil.com/ignore','https://www.mathsisfun.com/a','https://www.khanacademy.org/a']},
  async read(url,opt){reads++;assert.equal(opt.maxBytes,limits.maxBytes);return {url,text:url.includes('khanacademy')?'x'.repeat(limits.maxBytes+1):'Research text only '+url}}
 })
 assert.equal(searches,2);assert.equal(reads,3);assert.equal(pages.length,2)
 assert.ok(pages.every(p=>p.status==='unverified'))
 await assert.rejects(()=>collect({...p,queries:['arbitrary user text']},{}))
 const report=await collectReport(p,{
  async search(q){return ['https://www.archives.gov/a','https://guides.library.harvard.edu/b']},
  async read(url){if(url.includes('archives.gov'))throw Error('simulated unavailable source');return {url,text:'unverified educational content'}}
 })
 assert.equal(report.pages.length,1)
 assert.equal(report.attempts.filter(x=>x.operation==='search').length,2)
 assert.equal(report.attempts.filter(x=>x.operation==='read'&&x.status==='failed').length,1)
 assert.equal(report.attempts.filter(x=>x.operation==='read'&&x.status==='unverified').length,1)
 const same=await collectReport(p,{async search(){return ['https://openstax.org/a','https://www.mathsisfun.com/a']},async read(url){return {url,text:'منبع  پژوهشی یکسان'}}})
 assert.equal(same.pages.length,1)
 assert.equal(same.attempts.filter(x=>x.status==='duplicate-content').length,1)
 assert.match(same.pages[0].fingerprint,/^[a-f0-9]{64}$/)
})().catch(e=>{console.error(e);process.exitCode=1})
