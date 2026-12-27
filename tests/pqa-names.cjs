const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const alias='ناهید محسنی با نام هنری «باران» فعالیت می‌کرد.'
const city='تغییر نام شهر از «سفیدکوه» به «سپیددشت» اعلام شد.'
const abbreviation='مرکز آموزش هنر با نام اختصاری «ماه» فعالیت دارد.'
const quote='به گفته نادر مرادی، پل قدیمی در سال ۱۳۵۴ ساخته شد.'
const padding='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '.repeat(6)
for(const prefix of ['',padding]){
 for(const [text,question,gold] of [
  [alias,'نام هنری ناهید محسنی چیست؟','باران'],
  [alias,'نام اصلی باران چیست؟','ناهید محسنی'],
  [city,'نام قبلی سپیددشت چه بود؟','سفیدکوه'],
  [city,'نام جدید سفیدکوه چیست؟','سپیددشت'],
  [abbreviation,'نام کامل ماه چیست؟','مرکز آموزش هنر'],
  [abbreviation,'نام اختصاری مرکز آموزش هنر چیست؟','ماه'],
  [quote,'چه کسی گفت پل قدیمی در سال ۱۳۵۴ ساخته شد؟','نادر مرادی']
 ]){
  const result=passage(prefix+text,question)
  assert.equal(result?.answer,gold,question)
  assert.equal(result.sentence,text)
  assert.equal(result.index,prefix?7:1)
 }
}
assert.ok(!passage(alias,'نام اصلی برف چیست؟')?.answer)
assert.ok(!passage(city,'نام قبلی سفیدکوه چه بود؟')?.answer)
assert.ok(!passage(quote,'چه کسی گفت پل قدیمی در سال ۱۳۸۰ ساخته شد؟')?.answer)
assert.ok(!passage(alias+' بهناز با نام هنری «باران» فعالیت می‌کرد.','نام اصلی باران چیست؟')?.answer)
assert.ok(!passage('سها با نام هنری «باد شمال» فعالیت می‌کرد.','نام اصلی باد چیست؟')?.answer)
const session=W.session()
session.answer('متن: '+alias)
assert.equal(session.answer('نام اصلی باران چیست؟').text,'ناهید محسنی\n[جملهٔ ۱] '+alias)
console.log('Alias direction, name changes, attribution and ambiguity passed')
