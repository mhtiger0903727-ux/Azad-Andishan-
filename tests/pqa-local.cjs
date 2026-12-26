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
const complete='مریم تندیس برنزی را به نمایشگاه فرستاد.'
const request='مریم چه چیزی را به نمایشگاه فرستاد؟'
assert.equal(p(intro+intro+complete,request).answer,'تندیس برنزی')
assert.ok(p(intro+intro+complete+' مریم کتاب را به نمایشگاه فرستاد.',request).unknown)
assert.ok(!p(intro+intro+'مریم شاید کتاب را به نمایشگاه فرستاد.',request).answer)
const def='آهنربا جسمی است که میدان مغناطیسی ایجاد می‌کند.'
assert.equal(p(def+' '+intro+intro,'آهنربا چیست؟').answer,def.slice(7,-1))
assert.equal(p(intro+intro+'سارا سه کتاب به کتابخانه داد.','سارا چند کتاب به کتابخانه داد؟').answer,'سه')
const alias='سفالگری یا کوزه‌گری هنری است که با گل انجام می‌شود.'
assert.equal(p(alias+' '+intro+intro,'سفالگری یعنی چی؟').answer,'هنری است که با گل انجام می‌شود')
const pair='سارا ۱۲ کتاب خرید و مریم ۷ کتاب خرید.'
for(const source of [pair,intro+intro+pair]){
 assert.equal(p(source,'سارا چند کتاب خرید؟').answer,'۱۲')
 assert.equal(p(source,'مریم چند کتاب خرید؟').answer,'۷')
}
assert.equal(p('سارا ۱۲٫۵ متر پارچه خرید.','سارا چند متر پارچه خرید؟').answer,'۱۲٫۵')
assert.equal(p('باغ ۱٬۳۵۰ درخت دارد.','باغ چند درخت دارد؟').answer,'۱٬۳۵۰')
assert.equal(p('مدرسه در سال ۱۳۵۰ ساخته و در سال ۱۳۶۰ افتتاح شد.','مدرسه در چه سالی افتتاح شد؟').answer,'۱۳۶۰')
assert.ok(p('باغ ۱۵ درخت دارد. باغ ۱۲ درخت دارد.','باغ چند درخت دارد؟').unknown)
assert.ok(!p('مینا ۷ کتاب خرید.','سارا چند کتاب خرید؟')?.answer)
ask('متن: '+pair)
assert.equal(ask('مریم چند کتاب خرید؟'),'۷\n[جملهٔ ۱] '+pair)
// The frozen boundary models used by the contrast trainer must yield
// finite features even for spans touching the beginning/end of a sentence.
const reader=require('../ai/reader')
for(const [source,question] of [[pair,'مریم چند کتاب خرید؟'],[def,'آهنربا چیست؟'],[intro+fact,'چه کسی کتابخانه عمومی روستا را ساخت؟']]){
 for(const row of reader.passageFeatures(source,question)){
  const {starts,ends}=reader.shortlist(row)
  const features=reader.spanContext(row,question)
  for(const i of starts)for(const j of ends)if(i<=j){
   assert.ok(features(i,j).every(Number.isFinite))
  }
 }
}
