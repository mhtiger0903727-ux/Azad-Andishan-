const assert=require('node:assert/strict')
const r=require('../ai/reader')
const text='آب در فشار معمول در دمای صد درجهٔ سلسیوس به جوش می‌آید. یخ در دمای صفر درجهٔ سلسیوس ذوب می‌شود.'
const q='آب در چه دمایی می‌جوشد؟',rows=r.passageFeatures(text,q)
const x=r.rivalInput(rows,q)
assert.ok(x&&x.entries.length>0&&x.entries.length<=4)
assert.equal(x.length.length,24)
assert.deepEqual(x,r.rivalInput(rows,q))
for(const row of x.entries){
 assert.equal(row.A.length,row.B.length);assert.equal(row.A.length,row.I.length)
 assert.ok([...row.features,...row.A.flat(),...row.B.flat(),...row.I.flat()].every(v=>Number.isInteger(v)&&v>=0&&v<65536))
}
const model={weights:Buffer.alloc(131072).toString('base64'),scale:1}
const p=r.rivalRead(rows,q,model)
assert.ok(p.candidates.length>10)
assert.ok(p.candidates.some(z=>z.answer==='صد درجهٔ سلسیوس'))
assert.equal(p.nullValue,0);assert.ok(p.candidates.every(x=>x.value===0&&x.j-x.i<24))
const f=r.rivalConfidence(p,rows,q,{})
assert.equal(f.length,20);assert.ok(f.every(Number.isFinite));assert.equal(f[2],0)
assert.equal(r.rivalConfidence(p,rows,q,{index:999,sentence:'other'}),null)
// Null and span weights are read through the same quantized feature map.
const w=Buffer.alloc(131072)
w.writeInt16LE(100,x.nullFeatures[0]*2)
const p2=r.rivalRead(rows,q,{weights:w.toString('base64'),scale:.01})
assert.equal(p2.nullValue,1)
