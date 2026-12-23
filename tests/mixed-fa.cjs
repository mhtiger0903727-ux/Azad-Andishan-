// Fixed local diagnostics, not a standardized general intelligence benchmark.
// Exercise the same synchronous send path with DOM output captured in memory.
const fs=require('node:fs')
const html=fs.readFileSync(process.env.STUDIO_HTML||require.resolve('../ai/index.html'),'utf8')
const [script,spoken]=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
function section(a,b){const i=script.indexOf(a),j=script.indexOf(b,i);if(i<0||j<0)throw Error(a);return script.slice(i,j)}
const create=new Function('module',spoken+'\n;'+section('function localSearch(','const AzadReason=')+`
return function(){
 const controls={idea:{},send:{},localMood:{},exchanges:{querySelectorAll:()=>[]}},$=id=>controls[id]
 let answer
 const respond=(q,r)=>{answer=r.text},reply=(m,o,v)=>{answer=String(v??m)},go=()=>{}
 const workshop=Workshop.session(),companion=Companion.session(),briefs=CreativeBrief.session()
 const lessons=AzadEar.lessons(()=>{}),talk=StudioAssistant.dialogue()
 `+section('const writer=PersianCore.session()', 'function clearTalk(')+section("$('send').onclick=()=>", 'function setFiles(')+`
 return q=>{answer='';controls.idea.value=q;controls.send.onclick();return answer}
}`)(undefined)
const groups={
 reading:[
 ['نادر دو مداد خرید. نادر چی خرید؟',/^دو مداد/],
 ['اردو در تبریز برگزار شد. اردو کجا بود؟',/^تبریز/],
 ['منصور کلید را به هما داد. هما کلید را به بهار داد. کلید دست کیه؟',/^بهار/],
 ['متن: قطار شنبه حرکت کرد.','قطار کجا بود؟',/مدرک کافی/],
 ['متن: هوا سرد بود. پرواز به دلیل مه لغو شد.','چرا پرواز لغو شد؟',/به دلیل مه/],
 ['متن: فرزاد از بندر به کرج رفت.','فرزاد از کجا حرکت کرد؟',/^بندر/]],
 logic:[
 ['هر شاعر هنرمند است. نیلوفر شاعر است. آیا نیلوفر هنرمند است؟',/^بله/],
 ['اگر چراغ روشن باشد، برق وصل است. برق وصل است. آیا چراغ روشن است؟',/قطعی/],
 ['محمد از آرش بلندتره. آرش از علی بلندتره. کی بلندتره؟',/محمد/],
 ['هیچ گیاهی پرنده نیست. سرو گیاه است. آیا سرو پرنده است؟',/^نه/],
 ['اگر نور کافی باشد، تصویر روشن است. تصویر روشن نیست. آیا نور کافی است؟',/^نه/],
 ['سه روز بعد از دوشنبه چه روزیه؟',/پنجشنبه/]],
 math:[
 ['۲۳ × ۷',/۱۶۱|161/],
 ['سه ساعت و ۲۰ دقیقه چند دقیقه است؟',/۲۰۰ دقیقه/],
 ['۲٫۵ کیلومتر چند متره؟',/۲٬۵۰۰ متر/],
 ['۷۵۰ گرم چند کیلوگرم است؟',/۰٫۷۵ کیلوگرم/],
 ['چهار لیتر چند میلی‌لیتره؟',/۴٬۰۰۰ میلی/],
 ['یک و نیم ساعت چند ثانیه میشه؟',/۵٬۴۰۰ ثانیه/]],
 planning:[
 ['بودجه: ۹۰۰ تومان. ساز ۳۰۰ تومان. ضبط ۲۰۰ تومان.',/^۴۰۰/],
 ['بودجه: ۷۰۰ تومان. ضبط ۲۰۰ تومان.','اضافه کن: کاور ۶۰ تومان',/^۴۴۰/],
 ['سه تمرین هر کدام ۱۰ دقیقه با ۲ دقیقه فاصله، چند دقیقه میشه؟',/۳۴ دقیقه/],
 ['از ساعت ۲۲:۴۰ تا ۰۱:۱۰ چقدر طول میکشه؟',/۲ ساعت و ۳۰ دقیقه/],
 ['از ۱۵:۲۰ تا ۱۷:۰۰ چند دقیقه است؟',/۱۰۰ دقیقه/],
 ['۴ جلسه هر کدام ۲۰ دقیقه، چقدر میشه؟','بدون استراحت',/۱ ساعت و ۲۰ دقیقه/]],
 general:[
 ['پایتخت ژاپن کجاست؟',/توکیو/],
 ['چرا فصل‌ها تغییر می‌کنند؟',/محور.*زمین|زمین.*محور/],
 ['درخت به انگلیسی چی میشه؟',/tree/i],
 ['فرق اسم و فعل در دستور زبان چیست؟',/اسم.*نام.*فعل.*کار/s],
 ['در پایتون چطور طول یک لیست را پیدا کنم؟',/len\(/],
 ['آب از چه عناصری تشکیل شده؟',/هیدروژن.*اکسیژن|اکسیژن.*هیدروژن/]]
}
module.exports={create}
if(require.main===module){
let score=0,total=0
for(const [name,rows] of Object.entries(groups)){
 let passed=0
 for(const row of rows){
  const send=create()
  let out=''
  for(const q of row.slice(0,-1))out=send(q)
  if(row.at(-1).test(out))passed++
  else console.log('MISS',row.at(-2),out.slice(0,55))
 }
 console.log(name,passed,rows.length)
 score+=passed;total+=rows.length
}
console.log('Mixed Persian',score,total)
}
