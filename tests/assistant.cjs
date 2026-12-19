const assert=require('node:assert/strict');
const engine=require('../ai/assistant.js');
const cases=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
let n=0;
for(const [intent,questions] of Object.entries(cases))for(const question of questions){
 assert.equal(engine.route(question).intent,intent,question);n++
}
console.log('Studio intent examples:',engine.count,'fixture cases:',n);
for(const [q,expected] of [
 ['حاصل ۱۲×(۵+۳)؟','96'],['۰٫۱+۰٫۲','0.3'],['compute 3/7','3/7'],['2/3+1/3','1'],['-7/8','-0.875'],
 ['9-2-3','4'],['8/2/2','2'],['2+3*4','14'],['(2+3)*4','20'],['۴ × ۵ چند میشه؟','20'],
 ['تقسیم ۴ بر ۲',undefined],['۴÷۰','تقسیم بر صفر تعریف نشده است.'],['۲۷ زوج یا فرد؟','فرد'],
 ['مقایسه ۲+۳ و ۳×۳','5 < 9'],['1/0+alert(1)',undefined],['4*(5','عبارت نامعتبر یا بیش از حد طولانی است.']
])assert.equal(engine.route(q).answer,expected,q);
assert.equal(engine.route('سرعت آهنگ را تنظیم کن').intent,'audio');
assert.equal(engine.route('چطور فیلم بسازم؟').intent,'chat');
assert.equal(engine.route('music video').intent,'video');
assert.equal(engine.route('ویدیو و آهنگ بساز').candidates.length,2);
const talk=engine.dialogue();
assert.match(talk.answer('سلااام داداش خوبی؟').text,/مرسی/);
assert.match(talk.answer('منو محمد حسین صدا کن').text,/محمد حسین/);
assert.match(talk.answer('خب، اسمم چی بود؟').text,/محمد حسین/);
assert.deepEqual(talk.answer('داداش چجوری صدامو کوک کنم؟').options,['audio']);
assert.match(talk.answer('خب بعدش چی؟').text,/شدت کوک/);
assert.match(talk.answer('چطور کلیپ بسازم؟').text,/فیلم/);
assert.match(talk.answer('ادامه بده').text,/آهنگ/);
assert.equal(talk.answer('فیلم نساز'),null);
assert.equal(talk.answer('یه عکس و یه فیلم بساز'),null);
assert.equal(engine.route('داداش ۱۲ ضربدر ۳ چند میشه؟').answer,'36');
assert.equal(engine.route('۴۵ تقسیم بر ۹ چند می‌شه؟').answer,'5');
assert.doesNotMatch(engine.dialogue().answer('اسمم چیه؟').text,/محمد/);
talk.reset();
assert.doesNotMatch(talk.answer('اسمم چیه؟').text,/محمد/);
assert.match(talk.answer('بهم بگو چه کارایی میتونی انجام بدی؟').text,/کوک/);
assert.match(talk.answer('اسمم محمده').text,/محمد!/);
assert.match(talk.answer('اسمم ستاره').text,/ستاره!/);
assert.match(talk.answer('یه سوال ازم بپرس').text,/آهنگ/);
assert.match(talk.answer('اسمشو می‌ذاشتم کوه عشق').text,/«کوه عشق»/);
assert.equal(talk.answer('آروم').mood,'dusk');
const casual=engine.dialogue();
assert.match(casual.answer('سلااام رفیق خوبی؟ 😎').text,/سلام رفیق/);
assert.match(casual.answer('داداش').text,/جانم داداش/);
assert.match(casual.answer('چخبرا').text,/تو چه خبرا/);
assert.match(casual.answer('هیچی سلامتی').text,/سلامتی خودت/);
assert.match(casual.answer('شب بخیر داداش').text,/شبت آروم/);
assert.match(casual.answer('بازم خودمونی‌تر حرف بزنه').text,/خودمونیم/);
assert.equal(new Set(['مرسی','مرسییییی','مرسی ❤️'].map(s=>casual.answer(s).text)).size,3);
assert.match(casual.answer('خیلی خستم').text,/خسته نباشی/);
assert.match(casual.answer('سر کار کلی کار داشتم').text,/حجم کار/);
assert.match(casual.answer('دلم گرفته').text,/گوش می‌دم/);
assert.match(casual.answer('نه مرسی').text,/اصرار نمی‌کنم/);
assert.equal(casual.answer('سلام داداش یه کلیپ بساز'),null);
assert.equal(casual.answer('سلام داداش فیلم نساز'),null);
casual.answer('چجوری صدامو کوک کنم؟');
casual.answer('دمت گرم');
assert.match(casual.answer('خب؟').text,/شدت کوک/);
casual.reset();
assert.match(casual.answer('سلام داداش خوبی؟').text,/مرسی/);
console.log('Casual conversation checks passed');
const thread=engine.dialogue();
thread.answer('بیا حرف بزنیم');
assert.ok(thread.answer('تو بگو').choices.includes('لب دریا'));
assert.ok(thread.answer('لب دریا').choices.includes('هر دو'));
assert.match(thread.answer('هر دو').text,/پخش/);
assert.match(thread.answer('آرزوی محال').text,/«آرزوی محال»/);
assert.equal(thread.answer('تو بگو').mood,'dusk');
thread.answer('مرسی');
assert.match(thread.answer('اسم آهنگ چی بود؟').text,/آرزوی محال/);
thread.reset();
assert.doesNotMatch(thread.answer('اسم آهنگ چی بود؟').text,/آرزوی محال/);
thread.answer('یه سوال بپرس');
let proposed=thread.answer('تو پیشنهاد بده');
const other=thread.answer('یه اسم دیگه');
assert.notEqual(proposed.title,other.title);
assert.equal(thread.answer('آره').title,other.title);
thread.answer('یه سوال بپرس');
assert.equal(thread.answer('یه کلیپ بساز'),null);
thread.answer('گپ بزنیم');
thread.interrupt();
assert.equal(thread.answer('تو بگو'),null);
thread.answer('سلام خوبی؟');
assert.match(thread.answer('نه').text,/چی شده/);
assert.match(thread.answer('نه مرسی').text,/اصرار/);
console.log('Context-sensitive short replies passed');
