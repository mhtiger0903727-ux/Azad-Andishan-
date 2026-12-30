const W=require('../ai/workshop')
const tail=' این ابزار در شکل‌های مختلف ساخته می‌شود و در خانه و محل کار کاربرد دارد. در سال‌های اخیر سازندگان این ابزار کوشیده‌اند با استفاده از روش‌های تازه تولید و بهبود کیفیت مواد اولیه و بهره‌گیری از فناوری‌های روز، طول عمر آن را افزایش دهند و هزینه‌های نگهداری و تعمیر قطعات داخلی آن را کاهش دهند.'
function ask(text,word){
 const s=W.session()
 s.answer('متن: '+text+tail)
 return s.answer(word+' چیه؟').text
}
const assert=require('node:assert/strict')
const r=require('../ai/reader')
const text='دماسنج وسیله‌ای است که برای اندازه‌گیری دمای محیط به کار می‌رود.'
const original=r.passage(text+tail,'دماسنج چیه؟',false,true)
assert.equal(original.answer,text.slice('دماسنج '.length,-1))
assert.deepEqual(r.resizePool(r.passageFeatures(text+tail,'دماسنج چیه؟'),'دماسنج چیه؟',{...original,answer:'دمای محیط نادرست'}),[])
assert.equal(ask(text,'دماسنج'),original.answer+'\n[جملهٔ ۱] '+text)
const pool=r.resizePool(r.passageFeatures(text+tail,'دماسنج چیه؟'),'دماسنج چیه؟',original)
assert.ok(pool.some(z=>z.answer===text.slice(0,-1)))
assert.ok(pool.some(z=>z.answer===original.answer))
assert.ok(pool.every(z=>z.features.every(Number.isFinite)))
