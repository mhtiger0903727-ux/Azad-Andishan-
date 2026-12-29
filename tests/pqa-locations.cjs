const assert=require('node:assert/strict')
const {passage,passageFeatures,locationPool}=require('../ai/reader')
const W=require('../ai/workshop')
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
const born='امیر راد در سال ۱۳۴۵ در کرمان متولد شد.'
const home='امیر راد از سال ۱۳۸۰ تاکنون در لس آنجلس زندگی می‌کند.'
const q='امیر راد متولد کدام شهر است؟'
const live='امیر راد الان کجا زندگی می کنه؟'
for(const [sentence,question,answer] of [[born,q,'کرمان'],[home,live,'لس آنجلس']]){
 for(const raw of [sentence,sentence+' '+padding]){
  const h=passage(raw,question)
  assert.equal(h?.answer,answer,question)
  assert.equal(h.sentence,sentence)
  const session=W.session()
  session.answer('متن: '+raw)
  assert.equal(session.answer(question)?.text,answer+'\n[جملهٔ ۱] '+sentence)
 }
}
for(const [text,question] of [
 [born,live],[home,q],[born,'امیر راد در کدام شهر تحصیل کرد؟'],
 [born,'شادی راد متولد کدام شهر است؟'],
 [born+' امیر راد در سال ۱۳۴۵ در قم متولد شد.',q],
 ['امیر راد در قم تحصیل کرد و پسر او در تهران متولد شد.',q],
 ['امیر راد در سال ۱۳۴۵ در شیراز متولد نشد.',q],
 ['امیر راد در گذشته در مشهد زندگی می‌کرد.',live]
])assert.ok(!passage(text,question)?.answer,text)
const pool=locationPool(passageFeatures(home,live),live)
assert.ok(pool.some(z=>z.answer==='لس آنجلس'))
assert.ok(pool.every(z=>z.features.length===84&&z.features.every(Number.isFinite)))
