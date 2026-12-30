const W=require('../ai/workshop')
const tail=' این دستگاه از قطعات فلزی ساخته شده و از دو بخش اصلی تشکیل شده است. در سال‌های اخیر سازندگان این ابزار کوشیده‌اند با استفاده از روش‌های تازه تولید و بهبود کیفیت مواد اولیه و بهره‌گیری از فناوری‌های روز، طول عمر آن را افزایش دهند و هزینه‌های نگهداری و تعمیر قطعات داخلی آن را کاهش دهند.'
function ask(sentence,question){
 const session=W.session()
 session.answer('متن: '+sentence+tail)
 return session.answer(question).text
}
const assert=require('node:assert/strict')
const text='مخزن اصلی برای گرم کردن آب به کار می‌رود.'
assert.equal(ask(text,'مخزن اصلی برای چی به کار می‌رود؟'),'گرم کردن آب\n[جملهٔ ۱] '+text)
assert.ok(ask(text,'هواکش صنعتی برای چی به کار می‌رود؟').includes('مدرک کافی'))
assert.ok(!ask(text.replace('می‌رود','نمی‌رود'),'مخزن اصلی برای چی به کار می‌رود؟').startsWith('گرم کردن آب'))
