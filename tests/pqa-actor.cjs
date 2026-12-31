const assert=require('node:assert/strict')
const W=require('../ai/workshop')
const {passage}=require('../ai/reader')
const extra=' این خبر در روز دوشنبه در روزنامه محلی منتشر شد. مسئولان شهر درباره برنامه سال آینده توضیحاتی دادند. اعضای گروه مسئولیت تنظیم برنامه را به عهده داشتند. بسیاری از اهالی برای شنیدن سخنان مدیر در تالار اصلی گرد آمدند. پس از پایان نشست گزارش کامل آن برای همه اعضای انجمن ارسال شد.'
const name='مینا رضایی'
const sentence='کاویانی توانست در کنار '+name+' در فیلم آسمان جایزه بهترین فیلم در جشنواره را بگیرد.'
const text=sentence+extra
const question='بهرام کاویانی در فیلم آسمان کنار چه شخصی بود؟'
const session=W.session()
session.answer('متن: '+text)
assert.equal(session.answer(question).text,name+'\n[جملهٔ ۱] '+sentence)
assert.ok(!passage(text,question.replace('کنار','نزد'))?.answer)
assert.ok(!passage(text.replace(name,'شرکت سازنده'),question)?.answer)
