const assert=require('node:assert/strict')
const {passageFeatures,listwisePool,listwiseProb}=require('../ai/reader')
const q='چه کسی تیم را تمرین داد؟'
const rows=passageFeatures('مربی سارا بهرامی تیم را تمرین داد. علی در شهر ماند.',q)
const pool=listwisePool(rows,q)
assert.equal(pool[0].index,0)
assert.equal(pool[0].answer,'')
assert.equal(pool[0].features[0],1)
assert.ok(pool.slice(1).some(z=>z.answer==='سارا بهرامی'&&z.index===1))
assert.ok(pool.slice(1).every(z=>z.features[0]===0&&z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.equal(new Set(pool.map(z=>z.features.length)).size,1)
const n=pool[0].features.length
const model={mean:Array(n).fill(0),scale:Array(n).fill(1),A:Array.from({length:n},(_,i)=>[i===0?1:0]),b:[0],C:[[1]],d:[0],G:[2],h:0}
const p=listwiseProb(pool,model)
assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-10)
assert.ok(p[0]>p[1])
assert.deepEqual(listwisePool([],q),[])
assert.deepEqual(listwiseProb([],model),[])
