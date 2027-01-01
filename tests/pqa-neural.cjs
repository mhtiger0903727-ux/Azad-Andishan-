const assert=require('node:assert/strict')
const {passageFeatures,neuralRows}=require('../ai/reader')
const q='رنگ مدرسه چیست؟',rows=passageFeatures('درخت سبز است. رنگ مدرسه آبی است.',q)
const items=neuralRows(rows,q)
assert.equal(items[0].index,0);assert.equal(items[0].token,-1)
assert.ok(items.some(z=>z.index&&rows[z.index-1].text.slice(z.start,z.end)==='آبی'))
assert.equal(new Set(items.map(z=>z.features.length)).size,1)
assert.ok(items.every(z=>z.ids.length===12&&z.ids.every(i=>i>=0&&i<8192)&&z.features.every(Number.isFinite)))
assert.deepEqual(neuralRows(rows,q),items)
assert.deepEqual(neuralRows([],q),[])
const {neuralRead}=require('../ai/reader')
const n=items[0].features.length
const zeros=(a,b)=>Array.from({length:a},()=>Array(b).fill(0))
const model=[Array(n).fill(0),Array(n).fill(1),[1,Buffer.alloc(8192*2).toString('base64')],
 zeros(n+1,2),[0,0],zeros(10,2),[0,0],zeros(2,3),[0,0,0]]
const out=neuralRead(rows,q,model)
assert.ok(out.candidates.length>0&&out.candidates.every(x=>x.sentence.includes(x.answer)&&Number.isFinite(x.value)))
assert.equal(out.nullScore,0)
assert.deepEqual(neuralRead([],q,model),{candidates:[],nullScore:0})
