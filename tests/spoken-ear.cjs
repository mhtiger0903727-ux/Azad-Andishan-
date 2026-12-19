const assert=require('node:assert/strict')
const ear=require('../ai/listen.js').create()
let seed=17
function tone(from,to,secs,offset=0){
 const a=new Float32Array(4000+16000*secs)
 let phase=0
 for(let j=0;j<secs*16000;j++){
  const t=j/16000
  phase+=2*Math.PI*(from+offset+(to-from)*t/secs)/16000
  a[2000+j]=.25*Math.sin(phase)+.1*Math.sin(phase*2)+.002*((seed=Math.imul(seed,16807)>>>0)/4294967296-.5)
 }
 return a
}
assert.throws(()=>ear.teach('سلام',new Float32Array(16000)))
for(const sec of [.7,.85]){
 ear.teach('سلام',tone(250,980,sec))
 ear.teach('خداحافظ',tone(980,250,sec))
}
for(const sec of [.61,.78,1]){
 assert.equal(ear.hear(tone(250,980,sec,6)),'سلام')
 assert.equal(ear.hear(tone(980,250,sec,6)),'خداحافظ')
}
assert.equal(ear.hear(tone(2800,3500,.8)),null)
ear.remove('سلام')
assert.throws(()=>ear.hear(tone(980,250,.8)))
ear.reset();assert.deepEqual(ear.entries(),[])
console.log('Audio templates: 6 synthetic matches, silence and unknown sound rejection passed')
const assistant=require('../ai/assistant.js')
const d=assistant.dialogue(),say=q=>d.answer(q)?.text||''
assert.match(say('میشه فقط گوش بدی و نصیحت نکنی'),/گوش/)
assert.match(say('دوستم نذاشت حرفمو بزنم'),/آخر/)
assert.match(say('با هم راه حل پیدا کنیم'),/گزینه/)
assert.match(say('بین ضبط و تمرین'),/مهم/)
say('هزینه');assert.match(say('۳ و ۵'),/ضبط.*۲ واحد کمتر/)
say('کیفیت');assert.match(say('۱۲ و ۸'),/ده/)
assert.match(say('۶ و ۸'),/تمرین.*۲ امتیاز/)
assert.match(say('حرفم رو اشتباه فهمیدی'),/بد فهمیدم/)
assert.equal(d.answer('صدامو درست کن').choices.length,3)
d.reset()
assert.match(say('علی از امیر قد بلندتره'),/یادم/)
assert.match(say('امیر از امید بلندتره'),/یادم/)
assert.match(say('علی بلندتره یا امید؟'),/علی از امید/)
assert.match(say('چرا؟'),/علی از امیر.*امیر از امید/)
assert.match(say('امید از علی بلندتره'),/جور درنمیاد/)
assert.match(say('کدوم کوتاه‌تره؟'),/امید/)
assert.match(say('علی از امیر گرونتره؟'),/نمی‌دونم/)
assert.match(say('سارا از مریم بلندتره. کی بلندتره؟'),/معلوم نیست/)
d.reset()
assert(!d.answer('کی بلندتره؟')?.logic)
assert.match(say('باران از مهسا بزرگتره. مهسا از نیما بزرگتره. کی بزرگتره؟'),/باران/)
assert.match(say('برگرد یه قدم'),/برداشتم/)
assert.match(say('باران از نیما بزرگتره؟'),/نمی‌دونم/)
console.log('Listening, decision support, comparison chains, contradiction and reset passed')
