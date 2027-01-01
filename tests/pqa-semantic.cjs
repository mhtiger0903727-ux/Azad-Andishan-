const assert=require('node:assert/strict')
const {passageFeatures,semanticTokens,semanticPool}=require('../ai/reader')
assert.deepEqual(semanticTokens('آیینِ كهن'),['ایین','کهن'])
const q='رنگ مدرسه چیست؟',rows=passageFeatures('درخت سبز است. رنگ مدرسه آبی است.',q)
const model=[['رنگ','مدرسه'],2,Buffer.from([127,0,0,127]).toString('base64')]
const p=semanticPool(rows,q,model)
assert.ok(p.some(z=>z.answer==='آبی'))
assert.ok(p.every(z=>z.sentence.includes(z.answer)&&z.features.every(Number.isFinite)))
assert.deepEqual(semanticPool([],q,model),[])
