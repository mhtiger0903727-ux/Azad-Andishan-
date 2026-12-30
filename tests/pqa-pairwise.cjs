const assert=require('node:assert/strict')
const {delta,pairs,choose}=require('../training/pqa-pairwise.cjs')
const a=Array(19).fill(1),b=Array(19).fill(0)
const rows=id=>[[id,1,1,1,...a],[id,1,0,1,...b]]
assert.deepEqual(pairs(rows(780)),[])
assert.deepEqual(pairs(rows(779)),[[779,1,1,1,...a],[779,1,0,1,...a.map(x=>-x)]])
assert.deepEqual(pairs([rows(0)[1]]),[])
assert.deepEqual(delta([...a,20],[...b,10]),a)
const model=[0,[0,0,-2,2]]
const candidates=[{features:b},{features:a}]
assert.equal(choose(candidates,model).winner,1)
assert.equal(choose(candidates.reverse(),model).winner,0)
assert.equal(choose([candidates[0]],model).confidence,0)
