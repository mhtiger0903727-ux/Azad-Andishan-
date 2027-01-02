const assert=require('node:assert/strict')
const {attentionInput,attentionRead,passageFeatures}=require('../ai/reader')
const text='سارا سه کتاب خرید. او به خانه برگشت.',q='سارا چه چیزی خرید؟',rows=passageFeatures(text,q)
const x=attentionInput(rows,q),f=x.entries[0].features.length
const zeros=(n,m)=>Array.from({length:n},()=>Array(m).fill(0))
const model={mean:Array(f).fill(0),scale:Array(f).fill(1),embedding:{scale:1,weights:Buffer.alloc(4096*2*2).toString('base64')},
 query:zeros(2,2),key:zeros(2,2),A:zeros(f+6,2),b:[1,1],C:zeros(6,2),d:[1,1],G:zeros(2,3),h:[0,0,0],lengthBias:[0,5,...Array(18).fill(0)],
 pairStart:[[1],[1]],pairEnd:[[1],[1]],nullWeights:Array(6).fill(0),nullBias:20,answerWeights:Array(6).fill(0),answerBias:-2}
let pred=attentionRead(rows,q,model)
assert.ok(pred.candidates.length)
assert.equal(pred.candidates[0].answer.split(' ').length,2)
assert.ok(pred.candidates.every(z=>z.sentence.includes(z.answer)&&Number.isFinite(z.value)))
assert.ok(pred.nullProbability>.99)
assert.ok(pred.answerability<.2)
assert.ok(Math.abs(pred.candidates[0].value-9)<1e-8)
const n=pred.candidates.reduce((s,z)=>s+Math.exp(z.value-pred.nullScore),1)
assert.ok(Math.abs(pred.nullProbability-1/n)<1e-12)
assert.ok(Math.abs(pred.spanProbability+pred.nullProbability)<=1)
pred=attentionRead(rows,q,{...model,nullBias:-20,answerWeights:[0,0,1,1,1,1],answerBias:0})
assert.ok(pred.nullProbability<.001)
assert.ok(pred.answerability>.95) // answerability uses the context mean and max
