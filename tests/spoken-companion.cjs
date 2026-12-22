const assert=require('node:assert/strict')
const model=require('../ai/companion-model')
const fixtures={
 lyrics:['یه شعر درباره بارون برام بنویس','واسه مادرم یه ترانه بگو','میشه یه متن آهنگ بنویسی'],
 support:['یکم دلگیرم امروز','از کارم خیلی خسته شدم','رفیق حوصله هیچی ندارم'],
 time:['زمان کل رو حساب کن','طول کل فیلم چقدره','روی هم چند ثانیه میشه'],
 lookup:['توی متن کجا گفته','تو متن برام پیدا کن','داخل متن جستجو کن'],
 picture:['یه عکس از جنگل برفی بساز','تصویر طبیعت بارونی میخوام','یه منظره شب بکش'],
 other:['فقط سلام کردم','یه آهنگ پاپ بساز','یه فیلم از غروب بساز']
}
let recognized=0,n=0
for(const [kind,rows] of Object.entries(fixtures))for(const row of rows){
 const result=model(row)||'other'
 n++
 if(result===kind)recognized++
 else assert.equal(result,'other','incorrect routing '+row)
}
console.log('Companion intent probes',recognized,n)
assert.ok(recognized>=17)
const c=require('../ai/companion').session()
const briefs=require('../ai/brief').session()
const ask=(msg,source)=>c.turn(msg,source)?.text
assert.match(ask('میشه یه متن آهنگ بنویسی؟'),/چهار/)
assert.match(ask('یه ترانه غمگین درباره بارون بنویس'),/بند اول/)
assert.match(ask('ترجیع‌بند من: دلم برای باران تنگ است'),/دلم برای/)
assert.match(ask('بند دوم'),/دلم برای/)
const music=briefs.turn(c.turn('براش آهنگ بساز').prompt)
assert.equal(music.bpm,76)
assert.equal(music.seconds,30)
const film=briefs.turn(c.turn('براش کلیپ بساز').prompt)
assert.deepEqual(film.shots.map(s=>s[0]),[15,15])
assert.equal(c.turn('طرح کاور منظره').picture,'غروب بارانی با جنگل')
c.reset()
assert.equal(c.turn('بند دوم'),null)
assert.match(ask('جمع زمان: ۱۵ ثانیه + ۲ دقیقه و ۱۰ ثانیه'),/۱۴۵/)
assert.match(ask('مدت کل: ۲ ساعت و نیم'),/۹٬۰۰۰ ثانیه/)
assert.match(ask('ملودی به انگلیسی'),/melody/)
assert.match(ask('مثال انگلیسی'),/I remember/)
assert.match(ask('بررسی JSON: {"track":true}'),/درسته/)
assert.match(ask('بررسی JSON: {"track":true,}'),/ویرگول/)
assert.match(ask('امروز خیلی دلم گرفته'),/گوش/)
assert.match(ask('فقط گوش بده'),/پیشنهاد/)
assert.match(ask('از تمرین خسته شدم'),/گفتی/)
assert.match(ask('جستجو در متن: بارون','هوا سرد است. بارون میاد.'),/بخش ۲/)
for(const q of ['ترانه ننویس','یک عکس و یک فیلم بساز','اسمم چیه؟','آهنگ رو بخون','خلاصه کن: ترانه غمگین بساز'])assert.equal(c.turn(q),null)
const lessons=require('../ai/listen').lessons()
assert.match(lessons.turn('یادت بمونه: اسم آلبوم = کوه عشق').text,/کوه عشق/)
assert.ok(!lessons.lookup('اسم آلبوم'))
lessons.turn('آره')
assert.equal(lessons.turn('اسم آلبوم').text,'کوه عشق')
console.log('Companion creative, clock, dialogue, search, lessons, JSON and bilingual tools passed')
const companion=require('../ai/companion'),timeline=require('../training/landscape-clip')
const song=companion.session()
song.turn('ترانه بارونی بنویس')
const clip=song.turn('براش کلیپ بساز')
const first=briefs.turn(clip.prompt)
first.lines=clip.lines
const longer=briefs.turn('ده ثانیه بیشتر')
assert.equal(longer.seconds,40)
for(const plan of [first,longer]){
 const cues=timeline.cues(companion.captions(plan.lines,plan.seconds),plan.seconds)
 assert.deepEqual(cues.map(x=>x.text),clip.lines)
 assert.equal(cues.length,8)
}
assert.equal(companion.captions(clip.lines,2),'')
