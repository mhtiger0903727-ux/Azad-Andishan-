const assert=require('node:assert/strict')
const W=require('../ai/workshop')
const {passage}=require('../ai/reader')
const extra=' این خبر در روز دوشنبه در روزنامه محلی منتشر شد. مسئولان شهر درباره برنامه سال آینده توضیحاتی دادند. اعضای گروه مسئولیت تنظیم برنامه را به عهده داشتند. بسیاری از اهالی برای شنیدن سخنان مدیر در تالار اصلی گرد آمدند. پس از پایان نشست گزارش کامل آن برای همه اعضای انجمن ارسال شد.'
const reason='به مناسبت روز تولد امیر'
const sentence='پدر امیر '+reason+' برای او هدیه خرید.'
const text=sentence+extra
const question='پدر امیر چرا برای او هدیه خرید؟'
const session=W.session()
session.answer('متن: '+text)
assert.equal(session.answer(question).text,reason+'\n[جملهٔ ۱] '+sentence)
assert.ok(!passage(text,'پدر امیر چرا برای او خانه ساخت؟')?.answer)
assert.ok(!passage(text.replace(reason,''),question)?.answer)
