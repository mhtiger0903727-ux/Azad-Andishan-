const assert=require('node:assert/strict'),budget=require('../ai/budget')
const session=budget.session(),ask=q=>session.turn(q)?.text
assert.equal(ask('۲ میلیون تومان چند ریاله؟'),undefined)
assert.match(ask('۲ میلیون تومن دارم، ۵۰۰ هزار تومن برای رفت و آمد دادم، چقدر مونده؟'),/^۱٬۵۰۰٬۰۰۰/)
assert.match(ask('۴ میلیون تومن داشتم و ۲۰۰ هزار تومن خرج کردم و ۵۰ هزار تومن غذا خریدم. چقدر مونده؟'),/^۳٬۷۵۰٬۰۰۰/)
assert.match(ask('بودجه: ۲ میلیون تومان. ضبط ۸۰۰ هزار تومان. کاور ۳۵۰ هزار تومان. چقدر می‌مونه؟'),/^۸۵۰٬۰۰۰/)
assert.match(ask('اگه ضبط ۱ میلیون تومان بشه چی؟'),/موقت.*۶۵۰٬۰۰۰/)
assert.match(ask('ریز هزینه‌ها'),/^۸۵۰٬۰۰۰/)
assert.match(ask('اضافه کن: دو بلیت هر کدوم ۵۰۰ هزار تومان'),/^۱۵۰٬۰۰۰ تومان کم/)
assert.match(ask('برگرد به بودجه قبلی'),/^۸۵۰٬۰۰۰/)
assert.match(ask('اصلاح: ضبط ۱٫۲ میلیون تومان'),/^۴۵۰٬۰۰۰/)
assert.match(ask('حذف: کاور'),/^۸۰۰٬۰۰۰/)
assert.match(ask('اصلاح: بودجه ۱٫۲ میلیون تومن'),/تموم/)
for(const invalid of ['اضافه کن: صدا ۵ دلار','اضافه کن: ضبط ۳ تومان','اصلاح: عکس ۸ تومان','حذف: فیلم','بودجه: ۲۰ تومان. ناهار حدود ۴ تومان','بودجه: ۲۰ تومان. ناهار ۳ تا ۵ تومان','فرض موقت: ضبط ۳ تومن. حذف: ضبط','بودجه: ۱۰۰ تومان. فیلم ۵۰ تومن تخفیف','بودجه: ۲ دلار. ۱ ریال هزینه کردم']){
 assert.match(ask(invalid),/تغییر نکرد/,invalid)
 assert.match(ask('ریز هزینه‌ها'),/تموم/)
}
session.reset()
assert.equal(ask('ریز هزینه‌ها'),undefined)
for(let i=1;i<=300;i++){
 const limit=1000000+i*491,count=i%12+1,price=i*963,remain=limit-count*price
 const out=ask('بودجه: '+limit+' تومان. '+count+' کتاب هر کدام '+price+' تومان.')
 assert.ok(out.includes(Math.abs(remain).toLocaleString('fa-IR')+' تومان '+(remain<0?'کم':'می‌مونه')),out)
}
console.log('Budget arithmetic and state checks passed, 300 amounts')
