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
const life='سارا بهرامی در ۲۲ تیر ۱۳۰۰ در رشت به دنیا آمد و در سال ۱۳۷۰ درگذشت.'
for(const source of [life,intro+intro+life]){
 assert.equal(p(source,'سارا بهرامی چه سالی متولد شد؟').answer,'۱۳۰۰')
 assert.equal(p(source,'سارا بهرامی در چه سالی فوت کرد؟').answer,'۱۳۷۰')
 assert.equal(p(source,'سارا بهرامی کجا متولد شد؟').answer,'رشت')
 assert.equal(p(source,'تاریخ تولد سارا بهرامی چیست؟').answer,'۲۲ تیر ۱۳۰۰')
}
assert.equal(p('خانه توسط رضا عباسی ساخته شد.','خانه را چه کسی ساخت؟').answer,'رضا عباسی')
assert.ok(!p('مینا در سال ۱۳۶۰ به دنیا آمد.','مریم چه سالی متولد شد؟')?.answer)
assert.ok(!p('سارا در سال ۱۳۷۰ درگذشت.','سارا چه سالی متولد شد؟')?.answer)
const agentText='نقشهٔ میدان در سال ۱۳۴۵ توسط «پری میرزایی» طراحی شد.'
assert.equal(p(agentText,'چه کسی نقشه میدان را طراحی کرد؟').answer,'پری میرزایی')
assert.ok(!p(agentText,'چه کسی نقشه بیمارستان را طراحی کرد؟')?.answer)
assert.ok(!p(agentText+' نقشه میدان توسط حسن آذری طراحی شد.','چه کسی نقشه میدان را طراحی کرد؟')?.answer)
const journey='مانی در سال ۱۳۸۰ از تبریز به زنجان رفت و سپس در سال ۱۳۸۴ به رشت رفت.'
const indirect=p(intro+intro+journey,'مانی در چه سالی از تبریز به رشت رفت؟')
assert.ok(!indirect.answer&&!indirect.suggestion)
assert.equal(p('مانی در سال ۱۳۸۴ از تبریز به رشت رفت.','مانی در چه سالی از تبریز به رشت رفت؟').answer,'۱۳۸۴')
const orderText='آموزشگاه از مقدماتی تا پیشرفته دانشجو می‌پذیرد.'
const unsupported=p(intro+intro+orderText,'آموزشگاه بعد از پیشرفته در چه سطحی دانشجو می‌پذیرد؟')
assert.ok(!unsupported.answer&&!unsupported.suggestion)
for(const row of reader.passageFeatures('او گفت «بهار آمد». باد وزید.','چه کسی گفت بهار آمد؟')){
 const inputs=reader.membership(row,'چه کسی گفت بهار آمد؟')
 row.tokens.forEach((_,i)=>assert.ok(inputs(i).every(Number.isFinite)))
}
const plural='کارگاه‌های سفالگری پاییز آغاز شدند.'
const seasonal='کارگاه های سفالگری چه فصلی شروع شدند؟'
for(const raw of [plural,intro+intro+plural]){
 const hit=p(raw,seasonal)
 assert.equal(hit.answer,'پاییز')
 assert.equal(hit.sentence,plural)
}
assert.ok(p(plural+' کارگاه های سفالگری بهار شروع شدند.',seasonal).unknown)
assert.equal(p('ویرایش کتاب در شهر رشت آغاز شد.','ویرایش کتاب در کدام شهر شروع شد؟').answer,'رشت')
assert.ok(!p('ویرایش کتاب در سال ۱۳۷۲ آغاز شد.','ویرایش کتاب در کدام شهر شروع شد؟')?.answer)
assert.doesNotThrow(()=>p(intro+plural,'منظور از سفالگری یعنی چه؟'))
const stages='کلاس به مراحل زیر تقسیم می‌شود: آموزش، تمرین و ارزیابی.'
const fruits='مرکبات (پرتقال، لیمو و نارنج) پرفروش هستند.'
const because='باران شدیدی بارید، برای همین مسابقه فوتبال لغو شد.'
for(const padding of ['',intro+intro]){
 for(const [text,question,gold] of [
  [stages,'کلاس چه مراحلی دارد؟','آموزش، تمرین و ارزیابی'],
  [fruits,'مرکبات مثل چی می شه؟','پرتقال، لیمو و نارنج'],
  [because,'چرا مسابقه فوتبال لغو شد؟','باران شدیدی بارید'],
  ['پایتخت فرانسه شهر پاریس است.','پایتخت فرانسه کجاست؟','شهر پاریس'],
  ['سارا به دیدن آذرخش علاقه دارد.','سارا به چی علاقه دارد؟','دیدن آذرخش']
 ]){
  const found=p(padding+text,question)
  assert.equal(found.answer,gold)
  assert.equal(found.sentence,text)
  assert.ok(found.sentence.includes(found.answer))
 }
}
assert.ok(!p(stages,'آزمون چه مراحلی دارد؟')?.answer)
assert.ok(!p(fruits,'خشکبار مثل چی می شه؟')?.answer)
assert.ok(!p(stages+' کلاس به مراحل زیر تقسیم می‌شود: معرفی و تمرین.','کلاس چه مراحلی دارد؟')?.answer)
ask('متن: '+stages)
assert.equal(ask('کلاس چه مراحلی دارد؟'),'آموزش، تمرین و ارزیابی\n[جملهٔ ۱] '+stages)
const measures=[
 ['طول پل کمتر از ۲٫۵ کیلومتر است.','طول پل چقدر است؟','کمتر از ۲٫۵ کیلومتر'],
 ['مساحت تالاب حدود ۴٬۵۰۰ هکتار است.','مساحت تالاب چقدره؟','حدود ۴٬۵۰۰ هکتار'],
 ['پوشش جنگل نزدیک به ۴۰٫۳٪ است.','پوشش جنگل چند درصد است؟','نزدیک به ۴۰٫۳٪'],
 ['دما منفی ۱۰ درجه است.','دما چقدر است؟','منفی ۱۰ درجه'],
 ['سرعت قطار ۹۰ کیلومتر بر ساعت است.','سرعت قطار چقدر است؟','۹۰ کیلومتر بر ساعت'],
 ['جرم نمونه ۰٫۷ گرم است.','جرم نمونه چقدر است؟','۰٫۷ گرم']
]
for(const [line,question,gold] of measures){
 for(const padding of ['',intro+intro]){
  const h=p(padding+line,question)
  assert.equal(h?.answer,gold,question)
  assert.equal(h.sentence,line)
 }
}
assert.ok(!p('طول پل ۵ تا ۷ کیلومتر است.','طول پل چقدر است؟')?.answer)
assert.ok(!p('طول پل ۱۴ متر است. طول پل ۱۶ متر است.','طول پل چقدر است؟')?.answer)
assert.ok(!p('طول پل ۱۴ متر است.','طول تونل چقدر است؟')?.answer)
ask('متن: '+measures[0][0])
assert.equal(ask(measures[0][1]),measures[0][2]+'\n[جملهٔ ۱] '+measures[0][0])
const colors='قرمز، آبی و زرد'
const listQ='سه رنگ اصلی پرچم کدامند؟'
for(const raw of ['سه رنگ اصلی پرچم '+colors+' هستند.',colors+' سه رنگ اصلی پرچم هستند.']){
 for(const pad of ['',intro+intro]){
  const h=p(pad+raw,listQ)
  assert.equal(h.answer,colors)
  assert.equal(h.sentence,raw)
 }
}
assert.equal(p('آلات موسیقی شامل گیتار، پیانو و ویولن هستند.','آلات موسیقی شامل چه مواردی هستند؟').answer,'گیتار، پیانو و ویولن')
assert.ok(!p('سه رنگ اصلی پرچم قرمز و آبی هستند.',listQ)?.answer)
assert.ok(!p('سه رنگ اصلی پرچم قرمز، آبی و زرد نیستند.',listQ)?.answer)
assert.ok(!p('سه رنگ اصلی پرچم قرمز، آبی و زرد هستند. سه رنگ اصلی پرچم سفید، سبز و سرخ هستند.',listQ)?.answer)
