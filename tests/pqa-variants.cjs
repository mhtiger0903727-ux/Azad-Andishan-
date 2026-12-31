const W=require('../ai/workshop')
const tail=' سفالگری در دوره‌های مختلف تاریخی دستخوش تغییراتی بوده و شیوه‌های گوناگونی دارد. بسیاری از پژوهشگران در دهه‌های اخیر برای بررسی آن به مناطق مختلف سفر کرده‌اند و تلاش کرده‌اند تا با همکاری مردم بومی و دیگر پژوهشگران فهرستی از آثار برجسته محلی را تدوین کنند. این فهرست اکنون در اختیار علاقه‌مندان است.'
function ask(text,q){
 const s=W.session()
 s.answer('متن: '+text+tail)
 return s.answer(q).text
}
const text='سفالگری یا کوزه‌گری (به انگلیسی: Pottery) هنر ساخت ظروف گلی است؛'
const q='سفالگری یعنی چی؟'
const assert=require('node:assert/strict')
const r=require('../ai/reader')
const input=text+' همچنین به معنی هنر ساختن ظروف، شکل دادن و پختن آن‌ها است.'
assert.ok(!r.passage(input+tail,q,false,true,false)?.answer)
assert.equal(ask(input,q),'هنر ساخت ظروف گلی است\n[جملهٔ ۱] '+text)
assert.ok(ask(input,'نگارگری یعنی چی؟').includes('مدرک کافی'))
assert.deepEqual(r.variantPool(input+tail,'سفالگری یعنی چی نیست؟'),[])
