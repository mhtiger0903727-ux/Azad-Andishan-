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
