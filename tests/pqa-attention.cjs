const assert=require('node:assert/strict')
const {attentionInput,attentionRead,passageFeatures}=require('../ai/reader')
const q='سارا چه چیزی خرید؟',text='سارا در فروشگاه کتاب خرید. او به خانه برگشت.',rows=passageFeatures(text,q)
const x=attentionInput(rows,q)
assert.ok(x?.queries.length&&x.entries.length>1)
assert.ok(x.entries.every(t=>t.ids.length===8&&t.ids.every(v=>Number.isInteger(v)&&v>=0&&v<4096)))
assert.ok(x.queries.every(ids=>ids.length===8))
assert.equal(x.entries[0].index,0)
assert.deepEqual(attentionRead([],q,{}),{candidates:[],nullScore:0})
const zeros=(n,m)=>Array.from({length:n},()=>Array(m).fill(0))
const f=x.entries[0].features.length
const model={mean:Array(f).fill(0),scale:Array(f).fill(1),embedding:{scale:1,weights:Buffer.alloc(4096*2*2).toString('base64')},
 query:zeros(2,2),key:zeros(2,2),A:zeros(f+6,2),b:[0,0],C:zeros(6,2),d:[0,0],G:zeros(2,4),h:[0,0,0,0]}
const prediction=attentionRead(rows,q,model)
assert.equal(prediction.answerability,.5)
assert.equal(prediction.nullScore,0)
assert.ok(prediction.candidates.some(z=>z.answer==='کتاب'))
assert.ok(prediction.candidates.every(z=>z.sentence.includes(z.answer)&&Number.isFinite(z.value)))
