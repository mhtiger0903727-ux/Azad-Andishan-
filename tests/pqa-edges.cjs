const assert=require('node:assert/strict')
const {passage,passageFeatures,edgePool}=require('../ai/reader')
const W=require('../ai/workshop')
const pad='در کتابخانه محله کتاب‌های جدید زیادی برای مطالعه پیدا می‌شود. '
for(const [sentence,q,expected,wrong] of [
 ['سفر می‌تواند گروهی (مسافر همراه چند نفر دیگر سفر می‌کند) یا انفرادی باشد.','مسافر گروهی یعنی چه؟','مسافر همراه چند نفر دیگر سفر می‌کند','مسافر انفرادی یعنی چه؟'],
 ['همه بخش‌های سبز درخت، قادر به انجام عمل تنفس هستند.','کدام قسمت های درخت می توانند تنفس کنند؟','همه بخش‌های سبز درخت، قادر به انجام عمل تنفس هستند','کدام قسمت های درخت می توانند حرکت کنند؟']
]){
 const text=pad.repeat(2)+sentence+' '+pad.repeat(4)
 const hit=passage(text,q)
 assert.equal(hit?.answer,expected)
 assert.equal(hit.index,3)
 const pool=edgePool(passageFeatures(text,q),q,hit)
 assert.ok(pool.every(x=>sentence.includes(x.answer)&&x.features.every(Number.isFinite)))
 const session=W.session()
 session.answer('متن: '+text)
 assert.equal(session.answer(q).text.split('\n')[0],expected)
 assert.ok(!passage(text,wrong)?.answer)
}
