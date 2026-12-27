const assert=require('node:assert/strict')
const {passageFeatures,sequenceScores}=require('../ai/reader')
const question='چه کسی نامه را فرستاد؟'
const rows=passageFeatures('سارا نامه را به تهران فرستاد. رضا پاسخ داد. پایان.',question)
for(const row of rows){
 const scores=sequenceScores(row,question)
 assert.equal(scores.length,row.tokens.length)
 assert.deepEqual(scores,sequenceScores(row,question))
 for(const s of scores){
  assert.equal(s.length,3)
  assert.ok(s.every(p=>Number.isFinite(p)&&p>=0&&p<=1))
 }
 for(const k of [0,1])assert.ok(Math.abs(scores.reduce((sum,s)=>sum+s[k],0)-1)<1e-10)
}
assert.deepEqual(sequenceScores({tokens:[]},question),[])
console.log('Sequence probabilities and sentence edges passed')
