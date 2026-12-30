const W=require('../ai/workshop')
const intro='آرمان نیکروش سال‌ها در زمینه آموزش موسیقی فعالیت کرده است. او در کودکی به سازهای سنتی علاقه داشت و در دوران تحصیل با دوستان خود یک گروه کوچک تشکیل داد. این گروه در سال‌های اخیر چند بار در شهرهای مختلف برنامه اجرا کرده و برای آموزش موسیقی به کودکان نیز دوره‌هایی برگزار کرده است. '
function ask(text,q){
 const s=W.session()
 s.answer('متن: '+intro+text)
 return s.answer(q).text
}
const assert=require('node:assert/strict')
const spouse='آرمان نیکروش و همسرش نازنین، در تهران زندگی می‌کنند.'
const sibling='سارا خواهر آرمان نیکروش نیز در همین آموزشگاه تدریس می‌کند.'
const q='اسم زن آرمان نیکروش چیه؟'
assert.equal(ask(spouse,q),'نازنین\n[جملهٔ ۴] '+spouse)
assert.equal(ask(sibling,'اسم آبجی آرمان نیکروش چیه؟'),'سارا\n[جملهٔ ۴] '+sibling)
assert.ok(ask(sibling,q).includes('مدرک کافی'))
assert.ok(ask(spouse+' '+spouse.replace('نازنین','مریم'),q).includes('مدرک کافی'))
assert.ok(ask(spouse.replace('زندگی می‌کنند','زندگی نمی‌کنند'),q).includes('مدرک کافی'))
