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
const multiple=r.dialogue();
const documents=['کنسرت جمعه در رشت برگزار شد. قیمت بلیت ۱۲۰ هزار تومان بود.','کنسرت شنبه در ساری برگزار شد. قیمت بلیت ۱۵۰٬۰۰۰ تومان بود.','دربارهٔ برنامه نوشته شد.'];
const money=multiple.turn(documents,'قیمت بلیت چقدر بود؟');
assert.deepEqual(money.hits.map(h=>[h.docIndex,h.index]),[[0,2],[1,2]]);
assert.deepEqual(r.compare(money.hits),{equal:false,gap:'30000',unit:'تومان'});
const amounts=(...values)=>r.compare(values.map((sentence,docIndex)=>({sentence,docIndex})));
assert.deepEqual(amounts('هزینه ۲٫۵ میلیون ریال','هزینه ۲٬۵۰۰٬۰۰۰ ریال'),{equal:true,gap:'0',unit:'ریال'});
assert.equal(amounts('۱۲۰ دلار','120 dollars').equal,true);
assert.equal(amounts('۳.۱ متر','۳٫۱۵ متر').gap,'0.05');
for(const invalid of ['۲ دلار','۳ تا ۶ متر','حدود ۵ متر','۶ متر نیست','۳ متر در ۴ متر','۷-۹ متر','۲۳','۲.۵.۷ متر'])assert.equal(amounts('۳ متر',invalid),null,invalid);
assert.equal(r.compare([...money.hits,money.hits[0]]),null);
const when=multiple.turn(documents,'کنسرت چه روزی بود؟');
const saved={version:1,docs:documents.map((text,i)=>({name:'file'+i,text})),question:'کنسرت چه روزی بود؟',turns:[{q:'کنسرت چه روزی بود؟',refs:when.hits.map(h=>[h.docIndex,h.index])}],context:multiple.context()};
const restored=r.unpack(JSON.parse(JSON.stringify(saved)));
assert.equal(restored.turns[0].hits[1].sentence,'کنسرت شنبه در ساری برگزار شد.');
assert.deepEqual(restored.session.turn(documents,'کجا؟').hits.map(h=>h.docIndex),[0,1]);
assert.equal(restored.session.turn(documents.slice(1),'کجا؟').needsTopic,true);
for(const diff of [{version:2},{context:null},{turns:[{q:'x',refs:[[0,999]]}]},{docs:[]},{docs:Array(6).fill(saved.docs[0])},{docs:[{name:'a',text:'a'.repeat(60001)}]}])assert.throws(()=>r.unpack({...saved,...diff}));
console.log('Multiple documents, numeric units, saved discussions and invalid data passed');
const informal=r.dialogue(),notice='کنسرت در رشت برگزار شد. کنسرت جمعه برگزار شد. کنسرت ساعت ۱۰ شروع شد.';
for(const [q,idx] of [['داداش کنسرت کجاست؟',1],['خب چه روزیه؟',2],['ساعت چنده؟',3]])
 assert.deepEqual(informal.turn(notice,q).hits.map(x=>x.index),[idx]);
;{
 const chat=require('../ai/workshop').session()
 const send=q=>chat.answer(q).text
 const answer=(q,short,n)=>{
  const reply=send(q)
  assert.equal(reply.split('\n')[0],short,q)
  assert.ok(reply.includes('[جملهٔ '+n.toLocaleString('fa-IR')+']'),q)
 }
 send('متن: کنسرت روز جمعه در رشت برگزار می‌شود. کنسرت ساعت ۱۹:۳۰ شروع می‌شود. قیمت بلیت کنسرت ۲۵۰ هزار تومان است. تمرین شنبه در ساری برگزار می‌شود. تمرین رایگان است.')
 answer('کنسرت کجاست','رشت',1)
 answer('چه روزی؟','جمعه',1)
 answer('ساعتش چنده؟','ساعت ۱۹:۳۰',2)
 answer('قیمت بلیتش چنده؟','۲۵۰ هزار تومان',3)
 answer('تمرین چی؟','رایگان',5)
 assert.match(send('ساعت چند؟'),/مدرک کافی/)
 answer('کجاست؟','ساری',4)
 answer('چه روزی؟','شنبه',4)
 send('متن: نمایش ساعت ۱۸ شروع شد.')
 assert.match(send('نمایش چه روزی بود؟'),/مدرک کافی/)
 assert.match(send('نمایش کجا بود؟'),/مدرک کافی/)
 send('متن: جشن جمعه برگزار شد. جشن دوشنبه برگزار شد.')
 assert.match(send('جشن چه روزی بود؟'),/چند جواب متفاوت/)
 send('متن: نمایش جمعه برگزار نشد.')
 assert.ok(send('نمایش چه روزی بود؟').startsWith('[جمله'))
 send('متن: هزینه ثبت نام حدود ۱۰۰ هزار تومان بود.')
 assert.ok(send('قیمت ثبت نام چقدر بود؟').startsWith('[جمله'))
 send('متن: سفر در اصفهان برگزار شد.')
 assert.match(send('ساعت چند؟'),/اسمش/)
 console.log('Grounded Persian short answers, citations, ambiguity and abstention passed')
}
;{
 const chat=require('../ai/workshop').session()
 const send=q=>chat.answer(q).text
 send('متن: قیمت‌ها به‌روز هستند. بلیت رشت ۱۲۰ هزار تومان است. بلیت ساری ۱۵۰ هزار تومان است.')
 const cheap=send('کدوم ارزون‌تره و چقدر؟')
 assert.match(cheap,/بلیت رشت، ۳۰٬۰۰۰ تومان/)
 assert.match(cheap,/جملهٔ ۲.*رشت/)
 assert.match(cheap,/جملهٔ ۳.*ساری/)
 assert.match(send('جمعشون چنده؟'),/۲۷۰٬۰۰۰/)
 assert.match(send('کدومش گرونتره؟'),/ساری، ۳۰٬۰۰۰/)
 assert.match(send('مجموعشون چقدر میشه؟'),/۲۷۰٬۰۰۰/)
 send('کاور:۲٫۵ میلیون تومن\nپوستر: ۷۵۰٬۰۰۰ تومان')
 assert.match(send('فرقشون چنده؟'),/پوستر، ۱٬۷۵۰٬۰۰۰/)
 assert.match(send('جمعشون چنده؟'),/۳٬۲۵۰٬۰۰۰/)
 send('متن: الف ۰٫۱ دلار. ب ۰٫۲ دلار.')
 assert.match(send('جمعشون چنده؟'),/۰٫۳ دلار/)
 send('متن: صندلی جلو ۱۰۰۰ تومان. صندلی عقب ۱ هزار تومان.')
 assert.match(send('کدوم ارزون تره؟'),/یکی/)
 for(const text of ['الف ۲ دلار. ب ۳ تومان.','الف ۳ ریال. ب حدود ۵ ریال.','الف ۴ تا ۵ تومان. ب ۶ تومان.','الف ۲ تومان. الف ۳ تومان.','الف ۲ تومان. ب ۳ تومان. ج ۴ تومان.','الف ۵ تومان نیست. ب ۶ تومان.','الف ۲ تومان. ب ۳ تومان گرون‌تره.']){
  assert.equal(r.pair(text),null,text)
  send('متن: '+text)
  assert.match(send('جمعشون چنده؟'),text==='الف ۲ تومان. ب ۳ تومان. ج ۴ تومان.'?/۹ تومان/:/دو مبلغ دقیق/)
 }
 chat.reset()
 assert.equal(chat.answer('جمعشون چنده؟'),null)
 console.log('Exact decimal prices, source offsets, totals, ties and unsafe comparisons passed')
}
{
 const dialog=r.dialogue()
 const pair='کنسرت در رشت برگزار شد. جشن در ساری برگزار شد.'
 dialog.turn(pair,'کنسرت کجا بود؟')
 assert.equal(dialog.turn(pair,'اون یکی چی؟').hits[0].index,2)
 assert.equal(dialog.turn(pair,'آن یکی چطور؟').hits[0].index,1)
 assert.equal(dialog.turn(pair,'نه، منظورم جشن بود').hits[0].index,2)
 assert.equal(dialog.turn('اردو در قم بود.','اون یکی چی؟').hits.length,0)
 const trio=pair+' اردو در کرمان برگزار شد.'
 dialog.turn(trio,'کنسرت کجا بود؟')
 assert.deepEqual(dialog.turn(trio,'اون یکی چی؟').alternatives,['جشن','اردو'])
 assert.equal(dialog.turn(trio,'منظورم اردو بود').hits[0].index,3)
 assert.equal(dialog.turn(trio,'منظورم قطار بود').hits.length,0)
 const session=require('../ai/workshop').session()
 session.answer('متن: '+trio)
 session.answer('کنسرت کجا بود؟')
 const choices=session.answer('اون یکی چی؟').choices
 assert.equal(choices.length,2)
 assert.match(session.answer(choices[1]).text,/^کرمان/)
}
{
 const s=require('../ai/workshop').session()
 const send=q=>s.answer(q).text
 send('متن: کنسرت جمعه برگزار شد. کنسرت ساعت ۱۸ شروع شد. کنسرت در رشت برگزار شد. جشن شنبه در ساری برگزار شد.')
 const a=send('کنسرت چه روزی، ساعت چند و کجا برگزار شد؟')
 assert.match(a,/روز — جمعه\nساعت — ۱۸\nمحل — رشت/)
 const b=send('اون یکی چی؟')
 assert.match(b,/روز — شنبه\nساعت — توی متن پیدا نکردم\nمحل — ساری/)
 assert.equal(b.split('جملهٔ').length,2)
 assert.doesNotMatch(b,/۱۸|رشت/)
 assert.equal(send('نه، منظورم کنسرت بود'),a)
 assert.match(send('ساعت چند و کجا؟'),/^ساعت — ۱۸\nمحل — رشت/)
 send('متن: جلسه شنبه برگزار شد. جلسه جمعه برگزار شد. جلسه در شیراز برگزار شد.')
 assert.match(send('جلسه چه روزی و کجا بود؟'),/چند جواب متفاوت هست\nمحل — شیراز/)
}
{
 const src='کنسرت جمعه برگزار شد. کنسرت در رشت برگزار شد. جشن در ساری برگزار شد. اردو شنبه در کرمان برگزار شد.'
 const q='کنسرت چه روزی و کجا بود؟'
 const chat=require('../ai/workshop').session()
 chat.answer('متن: '+src)
 chat.answer(q)
 const partial=chat.answer('جشن چی؟').text
 assert.match(partial,/^روز — توی متن پیدا نکردم\nمحل — ساری/)
 assert.doesNotMatch(partial,/جمعه|رشت/)
 assert.match(chat.answer('اردو چطور').text,/^روز — شنبه\nمحل — کرمان/)
 assert.match(chat.answer('جشن کجا بود؟').text,/^ساری/)
 assert.match(chat.answer('اردو چی؟').text,/^کرمان/)
 const d=r.dialogue()
 d.turn(src,q)
 assert.deepEqual(d.turn(src,'اون یکی چی؟').alternatives,['جشن','اردو'])
 const saved=JSON.parse(JSON.stringify(d.context()))
 const fresh=r.dialogue()
 fresh.restore(src,saved)
 assert.deepEqual(fresh.turn(src,'جشن چی؟').parts.map(p=>p.hits.map(h=>h.index)),[[],[3]])
 assert.equal(fresh.turn('اردو جمعه در قم بود.','اردو چی؟').parts,undefined)
 for(const group of [null,['day'],['day','day'],['day','constructor'],['price','clock']])
  assert.throws(()=>fresh.restore(src,{...saved,group}))
 console.log('Multi-field follow-ups, partial evidence and saved context passed')
}
{
 const src='کنسرت جمعه در رشت برگزار شد. جشن شنبه در ساری برگزار شد. کنسرت ساعت ۱۸ شروع شد.'
 const q='کنسرت و جشن چه روزی و کجا برگزار شدن؟'
 const chat=require('../ai/workshop').session()
 const send=q=>chat.answer(q).text
 send('متن: '+src)
 const rows=send(q).split('\n\n')
 assert.equal(rows.length,2)
 assert.match(rows[0],/^کنسرت\nروز — جمعه\nمحل — رشت\n\[جملهٔ ۱\]/)
 assert.match(rows[1],/^جشن\nروز — شنبه\nمحل — ساری\n\[جملهٔ ۲\]/)
 assert.doesNotMatch(rows[1],/رشت/)
 assert.match(send('ساعت چند؟'),/ساعت — ۱۸[^]*جشن\nساعت — توی متن پیدا نکردم/)
 assert.match(send('جشن و کنسرت کجا بودن؟'),/^جشن\nمحل — ساری/)
 assert.match(send('جشن چه روزی بود؟'),/^شنبه/)
 assert.match(send('کجا؟'),/^ساری/)
 send('متن: کنسرت جمعه در رشت برگزار شد و جشن شنبه برگزار شد.')
 assert.doesNotMatch(send(q),/محل — رشت/)
 const d=r.dialogue(),docs=[src,'اردو شنبه در قم برگزار شد.']
 const result=d.turn(docs,'اردو و کنسرت و جشن چه روزی و کجا بود؟')
 assert.deepEqual(result.hits.map(h=>[h.docIndex,h.index]),[[1,1],[0,1],[0,2]])
 const restored=r.dialogue()
 restored.restore(docs,JSON.parse(JSON.stringify(d.context())))
 assert.deepEqual(restored.turn(docs,'ساعت چند؟').rows.map(row=>row.parts[0].hits.length),[0,1,0])
 assert.equal(restored.turn('جشن شنبه بود.','کجا؟').needsTopic,true)
 console.log('Multiple topics, citations, shared sentences and saved follow-ups passed')
}
{
 const s=require('../ai/workshop').session()
 s.answer('متن: کنسرت ۱۰۰ تومان است. جشن ۲۰۰ تومان است.')
 assert.match(s.answer('کنسرت و جشن قیمتشون چنده؟').text,/کنسرت\nقیمت — ۱۰۰ تومان[^]*جشن\nقیمت — ۲۰۰ تومان/)
}
{
 const s=require('../ai/workshop').session()
 const send=q=>s.answer(q).text
 send('متن: کلاس ساعت ۱۶ شروع شد. کلاس دو ساعت طول کشید. کلاس رایگان است.')
 assert.match(send('کلاس چند ساعت بود؟'),/^دو ساعت\n\[جملهٔ ۲/)
 assert.match(send('ساعت چند بود؟'),/^ساعت ۱۶/)
 assert.match(send('چقدر طول کشید؟'),/^دو ساعت/)
 assert.match(send('کلاس قیمتش چقدره؟'),/^رایگان/)
 send('متن: کلاس ساعت ۱۲ شروع شد.')
 assert.match(send('کلاس چند ساعت بود؟'),/مدرک کافی/)
}
