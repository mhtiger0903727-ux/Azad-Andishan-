const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const extra=' این خبر در روز دوشنبه در روزنامه محلی منتشر شد. مسئولان شهر درباره برنامه سال آینده توضیحاتی دادند. اعضای گروه مسئولیت تنظیم برنامه را به عهده داشتند. بسیاری از اهالی برای شنیدن سخنان مدیر در تالار اصلی گرد آمدند. پس از پایان نشست گزارش کامل آن برای همه اعضای انجمن ارسال شد.'
const text='مینا فرهمند در شهر تبریز متولد شد. او نخستین فرزند خانواده است و یک خواهر دارد.'+extra
const question='مینا فرهمند چندمین فرزند خانواده است؟'
const hit=passage(text,question)
assert.equal(hit?.answer,'نخستین فرزند')
assert.equal(hit.index,2)
assert.ok(!passage(text,question.replace('مینا','سارا'))?.answer)
assert.ok(!passage(text.replace('او نخستین','برادر او نخستین'),question)?.answer)
assert.ok(!passage(text.replace('خانواده است','خانواده نیست'),question)?.answer)
