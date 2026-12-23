const assert=require('node:assert/strict')
const core=require('../ai/persian-core')
const generate=core.decoder(require('../ai/fa-core-v1.json'))
const examples=[
 ['یه قصه از موج‌های ساحل و سیم‌های ساز با حس جای خالیت بنویس','دریا گیتار دلتنگی'],
 ['داستانی بنویس که کنار ریل و ایستگاه، یه پاکت پستی نشونه‌ی فردای بهتر باشه','قطار نامه امید'],
 ['یه ترانه با صدای رعد و قطره‌ها، آلبوم تصاویر و غم دوری بنویس','باران عکس دلتنگی'],
 ['شعر از قله‌های بلند، سیم ساز و دل عاشق بگو','کوه گیتار عشق'],
 ['قصه‌ای از درختان انبوه و ورق زدن رمان با حس آسودگی بنویس','جنگل کتاب آرامش'],
 ['داستانی درباره شکوفه‌های عید و روزای گذشته با حس خوشحالی بنویس','بهار خاطره شادی'],
 ['یه ترانه با دونه‌های سفید یخ، عقربه‌ها و آخرین خداحافظی بنویس','برف ساعت جدایی'],
 ['داستانی از بوی قهوه و فنجون و یک ملودی با دل آروم بنویس','کافه آهنگ آرامش'],
 ['یه قصه توی خیابون‌های شلوغ با عکسی از گذشته و حس خوشحالی بنویس','شهر عکس شادی'],
 ['ترانه زیر نور ماه و ستاره‌ها با یه قول و عشق بنویس','شب قول عشق'],
 ['یه داستان از کوه و گیتار با حس امید بنویس','کوه گیتار امید'],
 ['داستان کوتاه زیر بارون با عکس و دلتنگی بنویس','باران عکس دلتنگی']
]
let score=0
for(const [q,expected] of examples){
 const p=core.session().turn(q)?.prompt
 if(!p||p.slice(1,4).join(' ')!==expected){console.log(q,p);continue}
 assert.ok(generate(p).length)
 score++
}
console.log('Writer prompts:',score,'/',examples.length)
assert.ok(score>=11)
const transfer=[
 ['قصه با اسکله، تمبر و نوید آینده بنویس','دریا نامه امید'],
 ['یه شعر از کولاک با یه قاب روی میز و حسرت بنویس','برف عکس دلتنگی'],
 ['یه ترانه با مهتاب و یه آکورد و وداع بگو','شب گیتار جدایی'],
 ['داستان با واگن، دفتر و ورق زدن رمان و سکوت بنویس','قطار کتاب آرامش'],
 ['شعر از دامنه و نغمه و لبخند بگو','کوه آهنگ شادی'],
 ['داستان چراغای چهارراه، دوربین و معشوق بنویس','شهر عکس عشق'],
 ['ترانه زیر رگبار با سایبان و تنهایی بساز','باران چتر دلتنگی'],
 ['شعری از فروردین با عهد و خوشحالی بگو','بهار قول شادی'],
 ['داستانی با کاج و زمزمه و سکون بنویس','جنگل صدا آرامش'],
 ['داستان از ایوان، یادگاری و رفتنت بنویس','خانه خاطره جدایی'],
 ['قصه با سنگفرش باریک و تیکتاک و حس انتظار بنویس','کوچه ساعت دلتنگی'],
 ['ترانه از اسپرسو و حنجره با حس دوست داشتن بنویس','کافه صدا عشق']
]
let hits=0
for(const [q,expected] of transfer){
 const p=core.session().turn(q)?.prompt
 if(!p||p.slice(1,4).join(' ')!==expected){console.log('Miss',q,p);continue}
 const output=generate(p).join(' ')
 assert.match(output,/[آ-ی]/)
 hits++
}
console.log('Transfer:',hits,'/',transfer.length)
assert.ok(hits>=11)
const chat=core.session()
const first=chat.turn('یه داستان کوتاه با بارون، گیتار و دلتنگی بنویس').prompt
assert.deepEqual(first,['داستان','باران','گیتار','دلتنگی','>'])
assert.deepEqual(chat.turn('حس لبخند باشه').prompt,['داستان','باران','گیتار','شادی','>'])
assert.deepEqual(chat.turn('برگرد به متن قبلی').prompt,first)
for(const q of ['ترانه ننویس','ساعت چند بود؟','یه کلیپ با جنگل و کوه بساز','متن: گیتار و دوری و ساحل','چطور شعر بنویسم؟'])assert.equal(core.session().turn(q),null)
// Test unseen combinations of known clues against the embedded writer as well.
const html=require('node:fs').readFileSync(require.resolve('../ai/index.html'),'utf8')
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1]
const digest=require('node:crypto').createHash('sha256').update(source).digest('base64')
assert.ok(html.includes('sha256-'+digest))
const embedded=new Function('module',source.slice(source.indexOf('const PersianCore='),source.indexOf('const AzadCompanion='))+';return PersianCore')(undefined)
const decode=embedded.decoder(require('../ai/fa-core-v1.json'))
let combos=0
for(const [scene,s] of [['اسکله','دریا'],['کولاک','برف'],['کوچه','کوچه'],['نوروز','بهار']])
for(const [item,i] of [['ساز','گیتار'],['تمبر','نامه'],['ریتم','آهنگ'],['قاب','عکس']])
for(const [mood,m] of [['وداع','جدایی'],['خوشحالی','شادی'],['تنهایی','دلتنگی'],['سکوت','آرامش']]){
 const prompt=embedded.session().turn('یه ترانه با '+scene+' و '+item+' با حس '+mood+' بنویس')?.prompt
 assert.deepEqual(prompt,['ترانه',s,i,m,'>'])
 assert.ok(decode(prompt).length)
 combos++
}
console.log(combos,'embedded combinations passed')
