const assert=require('node:assert/strict')
const make=require('../ai/topics')
const W=require('../ai/workshop')
const fresh=()=>make(require('../ai/budget').session(),require('../ai/inference').session(),W.session(),W.predict)
const cases=[
 ['سه برداشت هر کدوم دو دقیقه و بینشون ۳۰ ثانیه استراحت، کلش چقدر میشه؟',420],
 ['۴ جلسه هر جلسه ۴۵ دقیقه با ۱۰ دقیقه فاصله بین جلسات، چقدر طول می‌کشه؟',12600],
 ['پنج بخش ۲۰ ثانیه‌ای با فاصله ۵ ثانیه، جمع زمان چقدره؟',120],
 ['یک برداشت ۳ دقیقه‌ای با ۱۵ ثانیه فاصله، چند ثانیه میشه؟',180],
 ['۶ آهنگ هر کدام سه دقیقه و نیم، در مجموع چقدر میشه؟',1260],
 ['۲ کلاس هر کدوم یک ساعت و ربع، بینشون نیم ساعت استراحت، چقدر میشه؟',10800],
 ['سه قسمت هر قسمت ۲ دقیقه و ۱۰ ثانیه، روی هم چند دقیقه است؟',390],
 ['ده دور ۴۵ ثانیه‌ای با ۱۵ ثانیه استراحت بین هر دو دور، چند دقیقه میشه؟',585],
 ['از ساعت ۲۳:۵۰ شروع کنیم، سه برداشت ۵ دقیقه‌ای با دو دقیقه فاصله، کی تموم میشه؟',1140,'۰۰:۰۹'],
 ['ساعت ۹:۰۰ شروع می‌کنیم. دو جلسه هر کدام ۴۰ دقیقه و بینشون ۵ دقیقه استراحت. ساعت چند تموم میشه؟',5100,'۱۰:۲۵'],
 ['۳ تمرین ۲۰ دقیقه‌ای، ساعت ۱۶:۳۰ شروع، چه ساعتی تموم میشه؟',3600,'۱۷:۳۰'],
 ['دو کلیپ هر کدوم ۱۵ ثانیه و بینشون ۵ ثانیه فاصله، چقدر میشه؟',35],
 ['۴ برداشت هر کدوم ۱۰ دقیقه با کمی استراحت، چقدر میشه؟',null],
 ['سه جلسه هر کدوم حدود نیم ساعت، مجموع چقدر میشه؟',null],
 ['صفر برداشت ۱۰ ثانیه‌ای، چند ثانیه میشه؟',null],
 ['سه تمرین هرکدوم ۲ دقیقه از ساعت ۲۶:۰۰ شروع، کی تموم میشه؟',null],
 ['یه کلیپ ۲۰ ثانیه‌ای از جنگل بساز',false],
 ['متن: کلاس ساعت ۱۰ شروع شد. کلاس کجا بود؟',false],
 ['اگر چراغ روشن باشد، هوا روشن است. آیا هوا روشن است؟',false],
 ['برای ضبط سه آهنگ هر کدام ۲۰۰ تومان، چقدر میشه؟',false]
]
let n=0
for(const [q,seconds,end] of cases){
 const a=fresh().route(q)?.text||''
 const ok=seconds===false?!/زمان کل|تعداد رو|زمان هر/.test(a):seconds===null?!!a&&!/زمان کل/.test(a):a.includes('= '+seconds.toLocaleString('fa-IR')+' ثانیه')&&(!end||a.includes(end))
 if(ok)n++
 else console.log('Miss',q,a)
}
console.log(n+'/'+cases.length)
assert.equal(n,cases.length)
const t=fresh(),send=q=>t.route(q)?.text||''
assert.match(send('۳ برداشت هر کدوم ۱۰ دقیقه با کمی استراحت، چقدر میشه؟'),/هر فاصله/)
assert.match(send('۳۰ ثانیه'),/۱٬۸۶۰ ثانیه/)
assert.match(send('اگه تعداد ۴ بشه چی؟'),/۲٬۴۹۰ ثانیه/)
assert.match(send('شروع ۲۳:۵۰'),/۰۰:۳۱:۳۰ روز بعد/)
assert.match(send('فاصله ۲ دقیقه'),/۰۰:۳۶ روز بعد/)
assert.match(send('بدون استراحت'),/۰۰:۳۰ روز بعد/)
assert.match(send('برگرد به زمان قبلی'),/۰۰:۳۶ روز بعد/)
send('بودجه: ۱۰۰۰ تومان. ضبط ۲۰۰ تومان.')
assert.match(send('برگرد به زمان‌بندی'),/۰۰:۳۶ روز بعد/)
assert.match(send('برگرد به بودجه'),/^۸۰۰/)
send('گفت‌وگوی تازه')
assert.match(send('برگرد به زمان‌بندی'),/هنوز/)
let tested=0
for(const count of [1,2,3,7,12,24])for(const each of [1,15,59,60,90,120,3600])for(const gap of [0,1,30,61]){
 const a=send(count+' برداشت هر کدام '+each+' ثانیه با '+gap+' ثانیه فاصله از ساعت ۲۳:۵۹ شروع، چند ثانیه میشه؟')
 let seconds=0
 for(let i=0;i<count;i++){if(i)seconds+=gap;seconds+=each}
 const clock=new Date((86340+seconds)*1000).toISOString().slice(11,19).replace(/:00$/,'').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
 assert.ok(a.includes('= '+seconds.toLocaleString('fa-IR')+' ثانیه')&&a.includes('پایان ساعت '+clock),a)
 tested++
}
console.log(tested+' duration and clock combinations passed')
