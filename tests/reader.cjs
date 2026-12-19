const assert=require('node:assert/strict');
const r=require('../ai/reader.js');
const cases=[
 ['تور شیراز در بهمن آغاز شد. تور کرمان در مهر آغاز شد.','تور شیراز چه زمانی شروع شد؟',1],
 ['جشن شنبه برگزار شد. جشن در ساری برگزار شد.','جشن کجا برگزار شد؟',2],
 ['هزينه سفر ۲۵۰ دلار بود. سفر لغو شد.','قیمت سفر چقدر بود؟',1],
 ['هوا سرد است. بازی به دلیل بارش لغو شد.','چرا بازی لغو شد؟',2],
 ['این گزارش توسط نرگس تهیه شد.','چه کسی گزارش را تهیه کرد؟',1],
 ['آهنگ منتشر شد.','تاریخ انتشار آهنگ چیست؟',null],
 ['قطار فردا حرکت می‌کند.','هزینه بلیت چقدر است؟',null],
 ['نشست شنبه برگزار شد. نشست جمعه برگزار شد.','نشست کی برگزار شد؟',1],
 ['The shop opened on Friday. The shop opened in Rome.','Where did the shop open?',2],
 ['The boat was built by Ruth.','Who built the boat?',1],
 ['The road closed because of snow.','Why was the road closed?',1],
 ['The museum opened yesterday.','When did the museum open?',1],
 ['Tea costs 12 dollars. Milk costs 4 dollars.','How much does milk cost?',2],
 ['Our event was held in London.','When was the event held?',null],
 ['A cat sleeps.','What is the city population?',null],
 ['The lake is blue.','What color is the lake?',1]
];
for(const [text,q,index] of cases){
 const result=r.ask(text,q);
 assert.equal(result[0]?.index??null,index,q);
 assert.equal(r.dialogue().turn(text,q).hits[0]?.index??null,index,q);
 assert.ok(result.every(item=>text.includes(item.sentence)));
}
assert.equal(r.ask(cases[7][0],cases[7][1]).length,2);
assert.equal(r.summarize('یک متن. یک متن.').length,1);
assert.deepEqual(r.ask('', 'why'),[]);
assert.throws(()=>r.summarize('x'.repeat(60001)),RangeError);
console.log('Reader training pairs:',r.examples,'evaluation cases:',cases.length);
const fa='کنسرت جمعه برگزار شد. کنسرت در رشت برگزار شد. جشن دوشنبه برگزار شد. جشن در ساری برگزار شد.';
const en='The concert was held on Friday. The concert was held in Rome. The workshop was held on Sunday. The workshop was held in Oslo.';
const turns=r.dialogue();
function check(raw,q,index){
 const answer=turns.turn(raw,q);
 assert.deepEqual(answer.hits.map(h=>h.index),index?[index]:[],q);
 return answer
}
assert.equal(check(fa,'چه روزی؟',null).needsTopic,true);
check(fa,'کنسرت کجا برگزار شد؟',2);
assert.equal(check(fa,'چه روزی؟',1).inherited,true);
check(fa,'جشن چی؟',3);
check(fa,'کجا؟',4);
check(fa,'اردو کجا برگزار شد؟',null);
assert.equal(check(fa,'چه روزی؟',null).needsTopic,true);
check(fa,'کنسرت کجا بود؟',2);
assert.equal(check(en,'When?',null).needsTopic,true);
check(en,'Where was the concert held?',2);
check(en,'What day?',1);
check(en,'What about the workshop?',3);
check(en,'Where was it?',4);
turns.reset();
assert.equal(check(en,'When?',null).needsTopic,true);
check('آزمون در ساعت ۱۰ بود.','آزمون کجا بود؟',null);
check('The meeting was at noon.','Where was the meeting?',null);
const repeated='  سلام.  یک روز.\nسلام.  ';
assert.equal(r.locate(repeated,3)[0],repeated.lastIndexOf('سلام'));
assert.equal(r.locate(repeated,4),null);
console.log('Follow-ups, changed subjects, reset and source selection passed.');
const prices='همایش ساعت ۱۰ شروع شد. هزینه همایش ۱۵ هزار تومان بود.';
check(prices,'همایش چه ساعتی شروع شد؟',1);
check(prices,'قیمتش چقدر بود؟',2);
