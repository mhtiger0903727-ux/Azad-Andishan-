const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const extra=' این خبر در روز دوشنبه در روزنامه محلی منتشر شد. مسئولان شهر درباره برنامه سال آینده توضیحاتی دادند. اعضای گروه مسئولیت تنظیم برنامه را به عهده داشتند. بسیاری از اهالی برای شنیدن سخنان مدیر در تالار اصلی گرد آمدند. پس از پایان نشست گزارش کامل آن برای همه اعضای انجمن ارسال شد.'
const {tailPool,passageFeatures}=require('../ai/reader')
const question='کتابخانه مناسب چه شرایطی دارد؟'
const list='تهویه مناسب، نور کافی برای مطالعه'
const sentence='یک کتابخانه مناسب دارای شرایط زیر است: '+list+'.'
const rows=passageFeatures(sentence,question)
const pool=tailPool(rows,question,{index:1,sentence})
assert.ok(pool.some(z=>z.answer===list))
assert.ok(pool.every(z=>sentence.endsWith(z.answer+'.')&&z.features.every(Number.isFinite)))
assert.deepEqual(tailPool(rows,question,{index:1,sentence:'متن دیگر'}),[])
assert.ok(!passage(sentence+extra,'کارخانه چه شرایطی دارد؟')?.answer)
