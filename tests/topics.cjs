const assert=require('node:assert/strict')
const fs=require('node:fs')
const Workshop=require('../ai/workshop')
const Inference=require('../ai/inference')
const Budget=require('../ai/budget')
const createTopics=require('../ai/topics')
const make=()=>createTopics(Budget.session(),Inference.session(),Workshop.session(),Workshop.predict)
const money='بودجه: ۵۰۰ تومان. ضبط ۱۰۰ تومان.'
const logic='مسئله: اگر نور کم باشد، هوا تاریک است. نور کم است. آیا هوا تاریک است؟'
const text='متن: کلاس جمعه در رشت برگزار شد. کلاس ساعت ۱۵ شروع شد.'
function verify(send){
 assert.match(send(text),/خوندمش/)
 assert.match(send('کلاس کجا بود؟'),/^رشت/)
 assert.match(send(money),/^۴۰۰/)
 assert.match(send('اضافه کن: کاور ۵۰ تومان'),/^۳۵۰/)
 assert.match(send(logic),/^بله/)
 assert.match(send('اضافه کن: نور کم نیست'),/تناقض/)
 assert.match(send('برگرد به متن، چه روزی بود؟'),/^جمعه/)
 assert.match(send('برگرد به بودجه'),/^۳۵۰/)
 assert.match(send('برگرد به بودجه قبلی'),/^۴۰۰/)
 assert.match(send('برگرد به مسئله'),/تناقض/)
 assert.match(send('برگرد به قبل'),/^بله/)
 assert.match(send('طبق متن ساعت چند بود؟'),/^ساعت ۱۵/)
 assert.match(send('ادامه بودجه: اصلاح: ضبط ۱۵۰ تومان'),/^۳۵۰/)
 assert.match(send('بریم سراغ متن'),/برگشتیم/)
 assert.match(send('چه روزی بود؟'),/^جمعه/)
 assert.match(send('بودجه رو پاک کن'),/پاک/)
 assert.match(send('برگرد به بودجه'),/هنوز/)
 assert.match(send('برگرد به فرض‌ها'),/^بله/)
 assert.match(send('متن رو پاک کن'),/پاک/)
 assert.match(send('برگرد به متن'),/هنوز/)
 assert.match(send('فرض‌ها رو پاک کن'),/پاک/)
 assert.match(send('موضوعات'),/هنوز/)
}
const t=make()
verify(q=>(t.route(q)||t.read(q))?.text||'')
t.route(text)
t.route(money)
assert.equal(t.source(),'')
assert.deepEqual(t.route('موضوعات').choices,['برگرد به بودجه','برگرد به متن'])
assert.equal(make().route('موضوعات').choices.length,0)
t.route('همه چی رو فراموش کن')
assert.deepEqual(t.route('موضوعات').choices,[])
// Exercise the embedded click handler with a minimal UI adapter and real engines.
const html=fs.readFileSync(require.resolve('../ai/index.html'),'utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
const section=(a,b)=>{const i=script.indexOf(a),j=script.indexOf(b,i);assert.ok(i>=0&&j>i);return script.slice(i,j)}
const engines=section('function localSearch(', 'const AzadRelations=')+section('const AzadReader=', 'const AzadReason=')
const click=section("$('send').onclick=()=>", 'function setFiles(')
const init=section('const writer=PersianCore.session()', 'function clearTalk(')
const send=new Function('module',engines+`
 const controls={idea:{},send:{}},$=id=>controls[id]
 let answer
 const respond=(q,r)=>{answer=r.text}
 const workshop=Workshop.session(),companion=Companion.session(),briefs=CreativeBrief.session()
 const lessons={turn:()=>null},talk={interrupt(){}}
 `+init+click+`
 return q=>{answer='';controls.idea.value=q;controls.send.onclick();return answer}
`)(undefined)
verify(send)
console.log('Topic switching and embedded send handler passed')
const inputs=[text,money,logic]
const resumes=['برگرد به متن، کلاس کجا بود؟','برگرد به بودجه','برگرد به استدلال']
const expected=[/^رشت/,/^۴۰۰/,/^بله/]
for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
 for(const i of order)send(inputs[i])
 for(const i of order)assert.match(send(resumes[i]),expected[i])
 send('گفت‌وگوی تازه')
 for(const i of order)assert.match(send(resumes[i]),/هنوز/)
}
console.log('All six entry orders and new-chat isolation passed')
send('گفت‌وگوی تازه')
assert.match(send('گردش پنجشنبه در گرگان برگزار شد. گردش کجا بود؟'),/^گرگان/)
assert.match(send('چه روزی بود؟'),/^پنجشنبه/)
assert.match(send('هر پرنده جانور است. کبوتر پرنده است. آیا کبوتر جانور است؟'),/^بله/)
assert.match(send('برگرد به متن، کجا بود؟'),/^گرگان/)
assert.match(send('برگرد به مسئله'),/^بله/)
assert.match(send('هیچ ماهی فلز نیست. قزل ماهی است. آیا قزل فلز است؟'),/^نه،/)
assert.match(send('هیچ ماهی فلز نیست. خرداد ماه است. آیا خرداد فلز است؟'),/^با این اطلاعات/)
console.log('Natural questions and follow-ups passed')
send('گفت‌وگوی تازه')
assert.match(send('سه برداشت هر کدوم دو دقیقه و بینشون ۳۰ ثانیه استراحت، کلش چقدر میشه؟'),/۴۲۰ ثانیه/)
assert.match(send('شروع ۲۳:۵۸'),/۰۰:۰۵ روز بعد/)
assert.match(send('بدون استراحت'),/۰۰:۰۴ روز بعد/)
send(text)
assert.match(send('برگرد به زمان‌بندی'),/۰۰:۰۴ روز بعد/)
assert.match(send('برگرد به متن، کلاس چه روزی بود؟'),/^جمعه/)
console.log('Embedded timing and context switching passed')
send('گفت‌وگوی تازه')
assert.match(send('نیما توپ را به سارا داد. سارا توپ را به مینا داد. توپ دست کیه؟'),/^مینا\n\[جملهٔ ۱\][^]*جملهٔ ۲/)
assert.match(send('مینا توپ را از کی گرفت؟'),/^سارا\n/)
assert.match(send('چه کسی توپ را به سارا داد؟'),/^نیما\n/)
console.log('Handover follow-ups and evidence passed')
