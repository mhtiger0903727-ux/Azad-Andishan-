const W=require('../ai/workshop')
const tail=' این واژه در متن‌های ادبی و تاریخی دیده می‌شود و نویسندگان زیادی در روزگار گذشته از آن استفاده کرده‌اند. در سال‌های اخیر گروهی از پژوهشگران برای بررسی کاربرد این واژه و ثبت نمونه‌های آن در گویش‌های محلی به شهرهای گوناگون سفر کرده‌اند و نتیجه پژوهش خود را در چند مقاله منتشر کرده‌اند.'
function ask(text,word){
 const session=W.session()
 session.answer('متن: '+text+tail)
 return session.answer('معنی لغوی '+word+' چیه؟').text
}
const assert=require('node:assert/strict')
const text='بامداد در لغت به معنی صبح است.'
assert.equal(ask(text,'بامداد'),'صبح\n[جملهٔ ۱] '+text)
assert.ok(!ask(text,'شباهنگ').startsWith('صبح'))
assert.ok(!ask(text.replace('است','نیست'),'بامداد').startsWith('صبح'))
