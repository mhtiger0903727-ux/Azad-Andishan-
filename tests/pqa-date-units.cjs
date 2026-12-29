const assert=require('node:assert/strict')
const {passage,passageFeatures,datePool}=require('../ai/reader')
const W=require('../ai/workshop')
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
const old='کهن‌ترین ابزار سنگی حدود ۴ هزار سال پیش ساخته شد.'
const birth='آرش کی نژاد (زادهٔ ۵ تیر ۱۳۶۱ در ساری) مترجم است.'
const age='مریم در ۷ سالگی نقاشی را شروع کرد.'
for(const [sentence,q,expected] of [
 [old,'قدیمی‌ترین ابزار سنگی چه زمانی ساخته شد؟','حدود ۴ هزار سال پیش'],
 [birth,'آرش کی نژاد متولد چه سالی است؟','۱۳۶۱'],
 [birth,'آرش کی نژاد متولد چه سالی و چه شهری است؟','۵ تیر ۱۳۶۱ در ساری'],
 [age,'مریم چه زمانی نقاشی را شروع کرد؟','در ۷ سالگی']
]){
 for(const text of [sentence,sentence+' '+padding]){
  const h=passage(text,q)
  assert.equal(h?.answer,expected,q)
  assert.equal(h.sentence,sentence)
  const session=W.session()
  session.answer('متن: '+text)
  assert.equal(session.answer(q)?.text,expected+'\n[جملهٔ ۱] '+sentence,q)
 }
}
const q='مریم چه زمانی نقاشی را شروع کرد؟'
for(const text of [age+' مریم در ۹ سالگی نقاشی را شروع کرد.',
 'مریم در ۷ سالگی نقاشی را شروع نکرد.',
 'مینا در ۷ سالگی نقاشی را شروع کرد.',
 'مریم شاید در ۷ سالگی نقاشی را شروع کرد.'])assert.ok(!passage(text,q)?.answer,text)
assert.equal(passage('مریم در ۷ تا ۹ سالگی نقاشی را شروع کرد.',q)?.answer,'در ۷ تا ۹ سالگی')
const pool=datePool(passageFeatures('در سال ۱۳۷۸ مریم در ۷ سالگی نقاشی را شروع کرد.',q),q)
assert.ok(pool.some(z=>z.age&&z.answer==='در ۷ سالگی'))
assert.ok(pool.some(z=>!z.age&&z.answer==='۱۳۷۸'))
assert.ok(pool.every(z=>z.features.length===48&&z.features.every(Number.isFinite)))
