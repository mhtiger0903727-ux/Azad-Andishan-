const assert=require('node:assert/strict')
const model=require('../ai/spoken.js'),assistant=require('../ai/assistant.js')
const training=require('../training/spoken-data.json'),cases=require('./spoken-eval.json')
const norm=s=>s.replace(/[آأإ]/g,'ا').replace(/[\s\u200c؟،!.]/g,'')
const trainingSet=new Set(Object.values(training).flat().map(norm))
let raw=0,total=0,correct=0,wrong=0,unknown=0,irrelevant=0
for(const [intent,lines] of Object.entries(cases))for(const text of lines){
 assert(!trainingSet.has(norm(text)),text)
 total++
 raw+=Number((model(text)||'other')===intent)
 const response=assistant.dialogue().answer(text),actual=response?.skill
 if(intent==='other'){irrelevant++;assert(!actual,text);continue}
 if(!actual){unknown++;continue}
 if(actual===intent)correct++;else wrong++
}
console.log({raw,total,correct,wrong,unknown,irrelevant})
assert(correct>=58&&wrong===0)
for(const text of ['کلیپ بساز','اصلا زیرنویس نذار','عکس و فیلم درست کن','آهنگ نساز','صدای خواننده رو عوض کن','رمز عبور گالری من','نمیخوام وکال میکس کنم','وقت بخیر','من علی هستم','یه نقاشی بکش','کوک نکن','صدای من رو شبیه صدای خواننده کن']){
 assert(!assistant.dialogue().answer(text)?.skill,text)
}
const d=assistant.dialogue()
assert.equal(d.answer('میخوام زیرنویس با موزیک هماهنگ شه').skill,'captions')
assert.match(d.answer('بیشتر بگو').text,/LRC/)
assert.deepEqual(d.answer('میخوام صدای خودمو بندازم روی بیت').options,['audio'])
assert.match(d.answer('بعدش چی؟').text,/شدت کوک/)
let hits=0,misses=0,errors=0
for(const [target,queries] of Object.entries(require('./spoken-fresh.json')))for(const q of queries){
 assert(!trainingSet.has(norm(q)),q)
 const result=assistant.dialogue().answer(q)?.skill||'other'
 if(result===target)hits++
 else if(result==='other')misses++
 else errors++
}
console.log('Additional authored checks',{hits,misses,errors})
assert(hits>=24&&errors<=3)
