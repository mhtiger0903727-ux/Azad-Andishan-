const assert=require('node:assert/strict')
const W=require('../ai/workshop')
const {passage}=require('../ai/reader')
const extra=' این خبر در روز دوشنبه در روزنامه محلی منتشر شد. مسئولان شهر درباره برنامه سال آینده توضیحاتی دادند. اعضای گروه مسئولیت تنظیم برنامه را به عهده داشتند. بسیاری از اهالی برای شنیدن سخنان مدیر در تالار اصلی گرد آمدند. پس از پایان نشست گزارش کامل آن برای همه اعضای انجمن ارسال شد.'
const place='کرج، مرکز استان البرز'
const sentence='بهرام دارا نیکنام در ۵ آبان ۱۳۷۰ در '+place+' متولد شد.'
const text=sentence+extra
const question='بهرام نیکنام زاده کجاست؟'
const session=W.session()
session.answer('متن: '+text)
assert.equal(session.answer(question).text,place+'\n[جملهٔ ۱] '+sentence)
assert.ok(!passage(text,'بهرام صالحی زاده کجاست؟')?.answer)
assert.ok(!passage(text.replace('متولد شد','زندگی کرد'),question)?.answer)
