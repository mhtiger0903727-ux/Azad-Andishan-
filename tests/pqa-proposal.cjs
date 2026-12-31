const assert=require('node:assert/strict')
const {passageFeatures,proposalPool}=require('../ai/reader')
const question='مریم در کدام شهر به دنیا آمد؟'
const text='مریم در شهر تبریز به دنیا آمد. پدر او در شهر کرمان زندگی کرد.'
const rows=passageFeatures(text,question)
const selected={index:1,sentence:rows[0].text,suggestion:'تبریز',score:.6}
const [candidate]=proposalPool(rows,question,selected)
assert.equal(candidate.answer,selected.suggestion)
assert.ok(candidate.features.every(Number.isFinite))
assert.deepEqual(candidate.features.slice(1,6),[4,4,1,3,0])
assert.deepEqual(proposalPool(rows,question,{...selected,answer:'تبریز'}),[])
assert.deepEqual(proposalPool(rows,question,{...selected,suggestion:'کرمان'}),[])
assert.deepEqual(proposalPool(rows,question,{...selected,suggestion:'تبری'}),[])
const repeated=passageFeatures('تبریز در استان آذربایجان است و مریم در تبریز به دنیا آمد.',question)
assert.deepEqual(proposalPool(repeated,question,{...selected,sentence:repeated[0].text}),[])
