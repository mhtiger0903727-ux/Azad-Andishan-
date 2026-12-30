const assert=require('node:assert/strict')
const W=require('../ai/workshop')
const list='هلو، گیلاس، شلیل و زردآلو'
const sentence='انواع میوه های تابستانی ('+list+') در فصل گرم سال به بازار می‌آیند و به صورت تازه مصرف می‌شوند.'
const tail=' این میوه‌ها در مناطق مختلف کشور تولید می‌شوند و زمان برداشت آن‌ها از منطقه‌ای به منطقه دیگر فرق می‌کند. بسیاری از کشاورزان در دهه‌های اخیر برای بررسی آن به مناطق مختلف سفر کرده‌اند و تلاش کرده‌اند تا با همکاری مردم بومی و دیگر پژوهشگران دانش خود را گسترش دهند.'
function ask(question){
 const s=W.session()
 s.answer('متن: '+sentence+tail)
 return s.answer(question).text
}
assert.equal(ask('انواع میوه های تابستانی مثل چی می شه؟'),list+'\n[جملهٔ ۱] '+sentence)
assert.ok(!ask('انواع میوه های زمستانی مثل چی می شه؟').startsWith(list))
