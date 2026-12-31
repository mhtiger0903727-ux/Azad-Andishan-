const assert=require('node:assert/strict')
const W=require('../ai/workshop')
const {passage}=require('../ai/reader')
const extra=' این خبر در روز دوشنبه در روزنامه محلی منتشر شد. مسئولان شهر درباره برنامه سال آینده توضیحاتی دادند. اعضای گروه مسئولیت تنظیم برنامه را به عهده داشتند. بسیاری از اهالی برای شنیدن سخنان مدیر در تالار اصلی گرد آمدند. پس از پایان نشست گزارش کامل آن برای همه اعضای انجمن ارسال شد.'
const answer='پارچه نوعی بافته سنتی است که از پشم و نخ تهیه می‌شود'
const text=answer+'.'+extra
const question='پارچه چیست؟'
assert.equal(passage(text,question).answer,answer)
const session=W.session()
session.answer('متن: '+text)
assert.equal(session.answer(question).text,answer+'\n[جملهٔ ۱] '+answer+'.')
const {trimPool,passageFeatures}=require('../ai/reader')
const rows=passageFeatures(text,question)
assert.deepEqual(trimPool(rows,question,{index:1,sentence:answer+'.',answer:'ناموجود'}),[])
