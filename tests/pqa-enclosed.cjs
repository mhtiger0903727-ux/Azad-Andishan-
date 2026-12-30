const W=require('../ai/workshop')
const tail=' این پژوهش در چند مرحله و با همکاری گروهی از پژوهشگران محلی انجام شده است. در این بررسی نمونه‌هایی از مناطق مختلف کشور گردآوری شد و هر یک از آن‌ها به صورت جداگانه مورد مطالعه قرار گرفت. نتایج این تحقیق در چندین مقاله و کتاب برای علاقه‌مندان به این موضوع منتشر شد.'
function ask(text,q){
 const s=W.session()
 s.answer('متن: '+text+tail)
 return s.answer(q).text
}
const text='بهار نیکنام (زادهٔ ۱۳۶۰) بازیگر و نویسنده است. او نویسندگی و کارگردانی نمایش «روز روشن» را نیز در کارنامه هنری خود ثبت کرده است.'
const q='بهار نیکنام نویسندگی و کارگردانی چه نمایشی را بر عهده داشت؟'
const assert=require('node:assert/strict')
assert.equal(ask(text,q),'روز روشن\n[جملهٔ ۲] '+text.split('. ')[1])
assert.ok(ask(text,q.replace('بهار','مینا')).includes('مدرک کافی'))
assert.ok(!ask(text.replace('ثبت کرده','ثبت نکرده'),q).startsWith('روز روشن'))
