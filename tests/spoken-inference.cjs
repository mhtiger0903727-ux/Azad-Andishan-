const assert=require('node:assert/strict')
const engine=require('../ai/inference')
const s=engine.session(),ask=q=>s.turn(q)?.text
const problem='استدلال: اگر ضبط تمام باشد و صدا شفاف باشد، آهنگ آماده است. اگر آهنگ آماده باشد، انتشار ممکن است. ضبط تمام است. صدا شفاف است. آیا انتشار ممکن است؟'
assert.match(ask(problem),/^بله/)
assert.match(ask('فرض موقت: صدا شفاف نیست'),/صدا شفاف.*ثابت نشده/)
assert.match(ask('نتیجه اصلی'),/^بله/)
assert.match(ask('از کجا فهمیدی؟'),/ضبط تمام/)
assert.match(ask('مرور فرض‌ها'),/صدا شفاف/)
assert.match(ask('اضافه کن: صدا شفاف نیست'),/تناقض/)
assert.match(ask('برگرد به قبل'),/^بله/)
assert.match(ask('اصلاح: صدا شفاف نیست'),/قطعی/)
assert.match(ask('آیا صدا شفاف است؟'),/^نه/)
assert.match(ask('آیا صدا شفاف نیست؟'),/^بله/)
assert.match(ask('آیا صدای خواننده زیبا است؟'),/قطعی/)
assert.equal(ask('قیمتش چنده؟'),undefined)
assert.match(ask('مسئله: اگر هوا سرد باشد، باران می‌بارد. باران می‌بارد. آیا هوا سرد است؟'),/قطعی/)
assert.match(ask('مسئله: اگر اول درست باشد، دوم درست است. اگر دوم درست باشد، اول درست است. آیا اول درست است؟'),/قطعی/)
assert.match(ask('مسئله: اگر در باز نباشد، ورود ممکن نیست. در باز نیست. آیا ورود ممکن است؟'),/^نه/)
assert.match(ask('مسئله: اگر در باز باشد یا زنگ فعال باشد، ورود ممکن است. آیا ورود ممکن است؟'),/ساده/)
s.reset()
assert.equal(ask('از کجا فهمیدی؟'),undefined)
let count=0
for(const noun of ['اتاق','مسیر','سالن','استودیو','گروه'])for(let length=1;length<=8;length++){
 const chain=Array.from({length},(_,i)=>'اگر '+noun+' '+i+' آماده باشد، '+noun+' '+(i+1)+' آماده است')
 for(const order of [chain,chain.slice().reverse()])for(let skip=-1;skip<length;skip++){
  const rules=order.filter((_,i)=>i!==skip)
  assert.match(ask('مسئله: '+[...rules,noun+' 0 آماده است','آیا '+noun+' '+length+' آماده است؟'].join('. ')),skip<0?/^بله/:/قطعی/)
  count++
 }
}
console.log('Conditional inference, counterfactual, conflicts, reset and chain probes passed:',count)
