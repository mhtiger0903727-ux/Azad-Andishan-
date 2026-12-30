const assert=require('node:assert/strict')
const {alignment,features}=require('../training/pqa-evidence.cjs')
const {passageFeatures}=require('../ai/reader')
const words=['تهران','سال','۱۳۲۰']
assert.deepEqual(alignment([],[]),[0,0,0,0,0,0,0])
assert.deepEqual(alignment(words,words),[3,3,2,0,0,0,1])
assert.equal(alignment(words,[...words].reverse())[1],1)
assert.equal(alignment(['تهران','1320'],['تهران','1321'])[4],1)
const q='دانشگاه تهران در چه سالی تأسیس شد؟'
const rows=passageFeatures('دانشگاه تهران از دانشگاه‌های ایران است. این دانشگاه در سال ۱۳۱۳ تأسیس شد.',q)
const f=features(rows,q,{index:1,sentence:rows[0].text})
assert.ok(f.every(Number.isFinite))
assert.ok(f[7]>f[0])
