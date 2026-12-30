const W=require('../ai/workshop')
const tail=' این هنر در دوره‌های مختلف تاریخی دستخوش تغییراتی بوده و شیوه‌های گوناگونی دارد. بسیاری از پژوهشگران در دهه‌های اخیر برای بررسی آن به مناطق مختلف سفر کرده‌اند و تلاش کرده‌اند تا با همکاری مردم بومی و دیگر پژوهشگران فهرستی از آثار برجسته محلی را تدوین کنند. این فهرست اکنون در اختیار علاقه‌مندان است.'
function ask(text,q){
 const s=W.session()
 s.answer('متن: '+text+tail)
 return s.answer(q).text
}
const assert=require('node:assert/strict')
const text='سفالگری هنری است که برای ساخت ظروف سفالی و اشیای تزئینی در سراسر جهان استفاده می‌شود.'
const q='سفالگری چی هست؟'
assert.equal(ask(text,q),text.slice(0,-1)+'\n[جملهٔ ۱] '+text)
assert.ok(ask(text,'بافندگی چی هست؟').includes('مدرک کافی'))
assert.ok(ask(text.replace('می‌شود','نمی‌شود'),q).includes('مدرک کافی'))
