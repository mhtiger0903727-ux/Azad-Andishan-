const {session}=require('../ai/inference')
const assert=require('node:assert/strict')
// Expected verdict and all supporting premise numbers, in any order.
const cases=[
 ['اگر برق وصل باشد، لامپ روشن است. لامپ روشن نیست. آیا برق وصل است؟','no','12'],
 ['اگر در باز باشد، چراغ روشن است. چراغ روشن است. آیا در باز است؟','unknown',''],
 ['اگر باران شدید باشد، زمین خیس است. باران شدید نیست. آیا زمین خیس است؟','unknown',''],
 ['اگر تمرین تمام باشد، ضبط شروع می‌شود. ضبط شروع نمی‌شود. آیا تمرین تمام نیست؟','yes','12'],
 ['اگر دستگاه سالم نباشد، صدا قطع است. صدا قطع نیست. آیا دستگاه سالم است؟','yes','12'],
 ['اگر هوا سرد باشد، آب گرم نیست. آب گرم است. آیا هوا سرد است؟','no','12'],
 ['اگر سایت فعال باشد، ثبت نام آزاد است. اگر ثبت نام آزاد باشد، فرم آماده است. فرم آماده نیست. آیا سایت فعال است؟','no','123'],
 ['اگر کد درست باشد و در بسته باشد، قفل باز است. قفل باز نیست. آیا کد درست نیست؟','unknown',''],
 ['اگر کد درست باشد و در بسته باشد، قفل باز است. قفل باز نیست. در بسته است. آیا کد درست نیست؟','yes','123'],
 ['اگر صدا شفاف باشد و ضبط تمام باشد، آهنگ آماده است. صدا شفاف است. ضبط تمام است. آیا آهنگ آماده است؟','yes','123'],
 ['اگر هوا صاف باشد، آسمان روشن است. هوا صاف است. آسمان روشن نیست. آیا آسمان روشن است؟','conflict','123'],
 ['اگر در باز باشد، اتاق روشن است. اگر اتاق روشن باشد، در باز است. آیا در باز است؟','unknown',''],
 ['همه پرندگان بال دارند. سار پرنده است. آیا سار بال دارد؟','yes','12'],
 ['همه پرندگان بال دارند. مهره بال ندارد. آیا مهره پرنده است؟','no','12'],
 ['همه پرندگان بال دارند. خفاش بال دارد. آیا خفاش پرنده است؟','unknown',''],
 ['هیچ پرنده‌ای سنگ نیست. سار پرنده است. آیا سار سنگ است؟','no','12'],
 ['هیچ ماهی پرنده نیست. قزل ماهی است. آیا قزل پرنده نیست؟','yes','12'],
 ['یا علی حاضر است یا رضا حاضر است. علی حاضر نیست. آیا رضا حاضر است؟','yes','12'],
 ['یا علی حاضر است یا رضا حاضر است. علی حاضر است. آیا رضا حاضر نیست؟','unknown',''],
 ['یا فیلم آماده است یا صدا آماده است. فیلم آماده نیست. صدا آماده نیست. آیا صدا آماده است؟','conflict','123'],
 ['یا قطار دیر است یا اتوبوس دیر است یا راه بسته است. قطار دیر نیست. راه بسته نیست. آیا اتوبوس دیر است؟','yes','123'],
 ['یا صدا قطع است یا فایل خراب است. فایل خراب نیست. اگر صدا قطع باشد، ضبط ناقص است. آیا ضبط ناقص است؟','yes','123'],
 ['اگر بارش شدید باشد، مسیر بسته است. مسیر بسته نیست. یا بارش شدید است یا هوا خشک است. آیا هوا خشک است؟','yes','123'],
 ['اگر رضا کارت دارد، ورود آزاد است. ورود آزاد نیست. هوا سرد است. آیا رضا کارت ندارد؟','yes','12']
]
let passed=0
for(const [q,state,refs] of cases){
 const text=session().turn('مسئله: '+q)?.text||''
 const verdict=['بله،','نه،','با این اطلاعات','فرض‌ها دربارهٔ'].findIndex(s=>text.startsWith(s))
 const proof=[...text.matchAll(/\[([۰-۹]+)\]/g)].map(m=>m[1].charCodeAt(0)-1776).sort().join('')
 if(['yes','no','unknown','conflict'][verdict]===state&&refs===proof)passed++
 else console.log('Miss',cases.findIndex(c=>c[0]===q)+1,text.split('\n')[0],proof)
}
console.log(passed+'/'+cases.length)
assert.equal(passed,cases.length)
// Independent truth-table oracle. Unknown is valid only when both values are possible.
const names=['در باز','هوا سرد','نور کم']
const sentence=(i,v)=>names[i]+(v?' است':' نیست')
const families=[
 ['اگر در باز باشد، هوا سرد است',([a,b])=>!a||b],
 ['اگر در باز باشد و هوا سرد باشد، نور کم نیست',([a,b,c])=>!(a&&b&&c)],
 ['یا در باز است یا هوا سرد نیست یا نور کم است',([a,b,c])=>a||!b||c],
 ['اگر در باز نباشد، هوا سرد است. اگر هوا سرد باشد، نور کم است',([a,b,c])=>(a||b)&&(!b||c)]
]
let checks=0
for(const [rule,valid] of families)for(let mask=0;mask<27;mask++){
 const facts=names.map((_,i)=>Math.floor(mask/3**i)%3)
 const given=facts.flatMap((f,i)=>f?[sentence(i,f===2)]:[])
 const worlds=Array.from({length:8},(_,m)=>names.map((_,i)=>Boolean(m&(1<<i))))
  .filter(w=>valid(w)&&facts.every((f,i)=>!f||w[i]===(f===2)))
 for(let i=0;i<3;i++)for(const positive of [true,false]){
  const values=new Set(worlds.map(w=>w[i]===positive))
  const expected=!values.size?'فرض‌ها دربارهٔ':values.size===2?'با این اطلاعات':values.has(true)?'بله،':'نه،'
  const q='مسئله: '+[rule,...given,'آیا '+sentence(i,positive)+'؟'].join('. ')
  const reply=session().turn(q).text
  assert.ok(reply.startsWith(expected),q+' => '+reply)
  checks++
 }
}
console.log(checks+' truth-table checks passed')
{
 const s=session()
 const send=q=>s.turn(q).text
 assert.match(send('استدلال: یا آسمان صاف است یا هوا سرد است. آسمان صاف نیست. آیا هوا سرد است؟'),/^بله/)
 assert.match(send('فرض موقت: آسمان صاف است'),/نمی‌شه قطعی/)
 assert.match(send('نتیجه اصلی'),/^بله/)
 assert.match(send('اضافه کن: هوا سرد نیست'),/تناقض/)
 assert.match(send('برگرد به قبل'),/^بله/)
 assert.match(send('از کجا فهمیدی؟'),/آسمان صاف نیست/)
 assert.match(send('اصلاح: آسمان صاف است'),/^با این اطلاعات/)
}
