const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const samples=[
 ['در زبان محلی، به سبد کوچک حصیری «وارا» گفته می‌شود.','وارا یعنی چه؟','سبد کوچک حصیری'],
 ['به جای نگهداری کتاب‌ها کتابخانه گفته می‌شود.','کتابخانه چیست؟','جای نگهداری کتاب‌ها'],
 ['بادسنج یا آنمومتر (به انگلیسی: Anemometer) ابزاری است که سرعت باد را اندازه می‌گیرد.','بادسنج چیه؟','ابزاری است که سرعت باد را اندازه می‌گیرد'],
 ['کانی، از نظر زمین‌شناسی، ماده‌ای است که در طبیعت تشکیل می‌شود.','کانی چیست؟','ماده‌ای است که در طبیعت تشکیل می‌شود']
]
for(const [sentence,q,expected] of samples){
 const text='باران بارید. '+sentence
 assert.equal(passage(text,q)?.answer,expected,q)
 const s=W.session()
 s.answer('متن: '+text)
 assert.equal(s.answer(q)?.text,expected+'\n[جملهٔ ۲] '+sentence,q)
}
const [source,q]=samples[0]
for(const text of [
 source+' به گلدان سفالی وارا گفته می‌شود.',
 'به سبد کوچک وارا گفته نمی‌شود.',
 'به سبد کوچک وارانی گفته می‌شود.',
 'به سبد کوچک وارا بزرگ گفته می‌شود.'
])assert.ok(!passage(text,q)?.answer,text)
assert.ok(!passage(samples[2][0]+' بادسنج دستگاهی است که دما را می‌سنجد.','بادسنج چیست؟')?.answer)
assert.ok(!passage(samples[2][0]+' بادسنج یک گیاه است.','بادسنج چیست؟')?.answer)
