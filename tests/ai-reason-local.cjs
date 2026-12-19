const assert=require('node:assert/strict')
const model=require('../ai/reason.js')
const tests=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
const counts={}
for(const [suite,cases] of Object.entries(tests)){
 let ok=0
 for(const r of cases){
  const facts=r.claims.map(c=>[c.source,c.key,c.value].join(' | ')).join('\n')
  try{
   const result=model.run(r.prompt,facts)
   const got={state:result.state,value:result.value,refs:result.matches.map(m=>m.line)}
   assert.deepEqual(got,r.expected)
   ok++
  }catch(e){if(!ok)console.error(r.prompt,e.message)}
 }
 counts[suite]={ok,total:cases.length}
 assert.equal(ok,cases.length)
}
const facts='انبار یک | تهران | ۱۲۵\nانبار دو | شیراز | ۷۰\nانبار سه | کرمان | ۴۲'
const examples=[
 ['لطفاً مجموع «تهران» و «شیراز» رو بگو',195],
 ['تهران و شیراز روی هم چند میشه؟',195],
 ['تفاوت بین تهران و شیراز چقدره؟',55],
 ['معدل تهران و شیراز',97.5],
 ['تهران و شیراز کدوم بیشتره؟','>'],
 ['میانگین «تهران» و «شیراز» را حساب کن',97.5],
 ['مقایسه شیراز و تهران','<'],
 ['کدام بیشتر است تهران یا شیراز؟','>']
]
for(const [q,a] of examples)assert.equal(model.run(q,facts).value,a)
for(const q of ['جمع تهران','جمع و میانگین تهران و شیراز','منفی تهران و شیراز','جمع تهران و تهران','جمع تهران و شیراز و کرمان','پیش بینی تهران','جمع تهران و شیراز را حساب نکن'])assert.throws(()=>model.run(q,facts))
assert.equal(model.run('بررسی «تهران»',facts+'\nانبار چهار | تهران | ۱۲۶').state,'conflict')
assert.equal(model.run('بررسی تهران',facts+'\nانبار یک | تهران | ۱۲۵').state,'insufficient')
assert.equal(model.run('جمع «تهران» و «تبریز»',facts).state,'insufficient')
assert.throws(()=>model.run('بررسی تهران',facts+'\nخراب'))
assert.equal(model.run('جمع الف و ب','اول | الف | −۳\nدوم | ب | ٤').value,1)
console.log({counts,examples:model.examples,features:model.features})
assert.equal(model.run('تهران یا شیراز کدام کوچک‌تر است؟',facts).text,'شیراز کمتر است.')
assert.equal(model.run('تهران یا شیراز کدام بزرگ‌تر است؟',facts).text,'تهران بیشتر است.')
