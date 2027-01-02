const assert=require('node:assert/strict')
const {attentionInput,attentionRead,passageFeatures}=require('../ai/reader')
const text='سارا در فروشگاه دو کتاب خرید. او به خانه برگشت.',q='سارا چه چیزی خرید؟',rows=passageFeatures(text,q)
const x=attentionInput(rows,q),f=x.entries[0].features.length
const zeros=(n,m)=>Array.from({length:n},()=>Array(m).fill(0))
const model={mean:Array(f).fill(0),scale:Array(f).fill(1),embedding:{scale:1,weights:Buffer.alloc(4096*2*2).toString('base64')},
 query:zeros(2,2),key:zeros(2,2),A:zeros(f+6,2),b:[0,0],C:zeros(6,2),d:[0,0],G:zeros(2,4),h:[0,0,0,0],lengthBias:[0,5,...Array(18).fill(0)]}
const pred=attentionRead(rows,q,model)
assert.ok(pred.candidates.length)
assert.equal(pred.candidates[0].answer.split(' ').length,2)
assert.ok(pred.spanProbability>0&&pred.spanProbability<=1)
assert.ok(pred.candidates.every(z=>z.sentence.includes(z.answer)&&Number.isFinite(z.value)))
