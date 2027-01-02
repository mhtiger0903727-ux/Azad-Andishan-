const assert=require('node:assert/strict')
const {attentionInput,attentionRead,passageFeatures,structuredVerifierPool,structuredVerifierRank}=require('../ai/reader')
const text='سارا در فروشگاه دو کتاب خرید. او به خانه برگشت.',q='سارا چه چیزی خرید؟',rows=passageFeatures(text,q)
const x=attentionInput(rows,q),f=x.entries[0].features.length
const zeros=(n,m)=>Array.from({length:n},()=>Array(m).fill(0))
const model={mean:Array(f).fill(0),scale:Array(f).fill(1),embedding:{scale:1,weights:Buffer.alloc(4096*2*2).toString('base64')},
 query:zeros(2,2),key:zeros(2,2),A:zeros(f+6,2),b:[0,0],C:zeros(6,2),d:[0,0],G:zeros(2,4),h:[0,0,0,0],lengthBias:[0,5,...Array(18).fill(0)]}
const pred=attentionRead(rows,q,model),result={sentence:rows[0].text,index:1}
const pool=structuredVerifierPool(rows,q,result,model)
assert.ok(pool.candidates.length>0&&pool.candidates.length<=60)
assert.ok(pool.candidates.every(z=>z.index===1&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.ok(pool.questionFeatures.every(Number.isFinite))
assert.equal(new Set(pool.candidates.map(z=>z.index+'\t'+z.answer)).size,pool.candidates.length)
const ranked=structuredVerifierRank(pool,[[0],[2]])
assert.equal(ranked.candidates.length,pool.candidates.length)
assert.ok(ranked.candidates.every(z=>z.probability===.5))
assert.ok(ranked.answerability>.8)
assert.equal(structuredVerifierPool(rows,q,{...result,answer:'دو کتاب'},model).candidates.length,0)
assert.equal(structuredVerifierPool(rows,'سارا چه چیزی نخرید؟',{...result,unknown:true},model).candidates.length,0)
assert.equal(structuredVerifierRank({candidates:[],questionFeatures:[]},[[0],[0]]).answerability,0)
