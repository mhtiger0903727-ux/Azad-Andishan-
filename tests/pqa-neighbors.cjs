const assert=require('node:assert/strict')
const {passageFeatures,retrievalFeatures,neighborFeatures,passage}=require('../ai/reader')
function compare(text,q){
 const rows=passageFeatures(text,q)
 const evidence=retrievalFeatures(rows,q)
 const features=neighborFeatures(rows,q,evidence)
 assert.equal(features.length,rows.length)
 features.forEach((v,i)=>{
  assert.deepEqual(v.slice(0,evidence[i].length),evidence[i])
  assert.equal(v.length,167)
  assert.ok(v.every(Number.isFinite))
 })
 return features.map((v,i)=>v.slice(evidence[i].length))
}
const q='سارا بهارفر در کدام شهر کار می‌کرد؟'
const lines=compare('سارا بهارفر پژوهشگر بود. او در شیراز کار می‌کرد. مردم از باران خوشحال شدند.',q)
assert.ok(lines[1][12]>0)
assert.equal(lines[0][12],0)
assert.equal(lines[2][13],0)
assert.equal(compare('یک جمله.', 'چه؟')[0][0],0)
assert.deepEqual(compare('',q),[])
const pad='در باغ موزهٔ شهر گیاهان گوناگون و گل‌های زیادی دیده می‌شوند. '.repeat(7)
const bio='سارا بهارفر (زادهٔ ۳ آبان ۱۳۵۴ در شیراز) مهندس برق است.'
assert.equal(passage(pad+bio,'شغل سارا بهارفر چیست؟').answer,'مهندس برق')
assert.ok(!passage(pad+bio,'سارا بهارفر در چه تاریخی درگذشت؟')?.answer)
