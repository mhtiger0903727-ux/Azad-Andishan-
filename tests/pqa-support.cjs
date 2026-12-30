const assert=require('node:assert/strict')
const {passage,passageFeatures,supportFeatures}=require('../ai/reader')
const W=require('../ai/workshop')
const padding=' در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود.'.repeat(6)
for(const [sentence,q,expected] of [
 ['بادسنج یک ابزار دقیق است که برای تعیین سرعت باد که در منطقه می‌وزد، به کار می‌رود.','بادسنج برای تعیین چیست؟','سرعت باد'],
 ['زرشک یا بربریس نوعی گیاه است که در مناطق کوهستانی می‌روید.','زرشک از چه نوعی است؟','گیاه']
]){
 const text=sentence+padding
 const h=passage(text,q)
 assert.equal(h?.answer,expected)
 assert.equal(h.sentence,sentence)
 assert.ok(supportFeatures(passageFeatures(text,q),q,h).every(Number.isFinite))
 const s=W.session()
 s.answer('متن: '+text)
 assert.equal(s.answer(q).text.split('\n')[0],expected)
}
for(const sentence of ['زرشک غذای نوعی پرنده است که در کوهستان زندگی می‌کند.','زرشک یا بربریس نوعی جانور نیست.']){
 assert.ok(!passage(sentence+padding,'زرشک از چه نوعی است؟')?.answer)
}
