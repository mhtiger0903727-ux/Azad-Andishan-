const W=require('../ai/workshop')
const tail=' در این دوران مردم روستاهای نزدیک به رودخانه به کار کشاورزی و دامپروری مشغول بودند. باستان‌شناسان در کاوش‌های تازه چند سنگ‌نوشته از این دوره یافته‌اند که نام شهرها و روستاهای بزرگ آن زمان و شیوه زندگی مردم را نشان می‌دهد. بخش بزرگی از این آثار در موزه نگهداری می‌شود.'
const sentence='دودمان سپیدار از سال ۱۲۰۰ تا ۱۳۳۰ در سرزمین روشن به مدت صد و سی سال فرمان راندند.'
function ask(text){
 const session=W.session()
 session.answer('متن: '+text+tail)
 return session.answer('دودمان سپیدار در سرزمین روشن چند سال حکومت کرد؟').text
}
const assert=require('node:assert/strict')
assert.equal(ask(sentence),'صد و سی سال\n[جملهٔ ۱] '+sentence)
const other=sentence.replace('صد و سی','سی و دو')
assert.equal(ask(other),'سی و دو سال\n[جملهٔ ۱] '+other)
assert.ok(!ask(sentence.replace('به مدت','به مدت کمتر از')).startsWith('صد و سی سال'))
