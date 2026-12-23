const assert=require('node:assert/strict')
const {create}=require('./mixed-fa.cjs')
const ask=create()
const intro='باغ قدیمی در حاشیه شهر قرار دارد و مردم عصرها برای قدم زدن به آنجا می‌روند. '.repeat(3)
const fact='نادر مرادی کتابخانه عمومی روستا را در سال ۱۳۵۴ ساخت.'
ask('متن: '+intro+fact+' کتابخانه عمومی روستا امروز هزاران جلد کتاب دارد و کودکان از آن استفاده می‌کنند.')
assert.equal(ask('نادر مرادی کتابخانه عمومی روستا را در چه سالی ساخت؟'),'۱۳۵۴\n[جملهٔ ۴] '+fact)
assert.equal(ask('چه کسی کتابخانه عمومی روستا را ساخت؟'),'نادر مرادی\n[جملهٔ ۴] '+fact)
assert.match(ask('تعداد قله های کوه البرز چند تا است؟'),/مدرک کافی/)
ask('متن: '+intro+'کلاس روز جمعه در قزوین برگزار شد. کلاس ساعت ۱۵ شروع شد.')
assert.match(ask('کلاس چه روزی و کجا برگزار شد؟'),/جمعه[^]*قزوین/)
assert.match(ask('ساعت چند؟'),/۱۵/)
console.log('Passage evidence, missing information and schedule handoff passed')
const article='گیتار یک ساز زهی است. '+intro+intro
ask('متن: '+article)
assert.equal(ask('گیتار چیست؟'),'ساز زهی\n[جملهٔ ۱] گیتار یک ساز زهی است.')
ask('متن: '+article+' گیتار یک ساز بادی است.')
assert.match(ask('گیتار چیست؟'),/مدرک کافی/)
const p=require('../ai/reader').passage
const timed='مهتاب در سال ۱۳۷۸ به تهران رفت. '+intro+intro
assert.equal(p(timed,'مهتاب چه زمانی به تهران رفت؟').answer,'در سال ۱۳۷۸')
assert.ok(!p(timed,'مهتاب در چه سالی و به کجا رفت؟').answer)
