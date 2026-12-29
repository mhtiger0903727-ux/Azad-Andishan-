const assert=require('node:assert/strict')
const {shortPool,passageFeatures,passage}=require('../ai/reader')
const W=require('../ai/workshop')
const padding=' در روزگار گذشته در این منطقه مردم بسیاری زندگی می‌کردند.'.repeat(6)
for(const [sentence,q,expected] of [
 ['درختان از خانواده گیاهان هستند.','درختان از خانواده چیه؟','گیاهان'],
 ['پرندگان از ایران به سایر نقاط جهان مهاجرت کردند.','پرندگان از کجا به سایر نقاط جهان مهاجرت کردند؟','ایران']
]){
 const text=sentence+padding
 const pool=shortPool(passageFeatures(text,q),q,{index:1,score:.6})
 assert.ok(pool.some(x=>x.answer===expected))
 assert.ok(pool.every(x=>sentence.includes(x.answer)&&x.features.every(Number.isFinite)))
 assert.equal(passage(text,q)?.answer,expected)
 const session=W.session()
 session.answer('متن: '+text)
 assert.equal(session.answer(q).text.split('\n')[0],expected)
}
assert.ok(!passage('درختان از خانواده گیاهان هستند.'+padding,'پروانه‌ها از خانواده چیه؟')?.answer)
