const assert=require('node:assert/strict')
const {passage}=require('../ai/reader')
const W=require('../ai/workshop')
const padding=' مردم این منطقه در گذشته برای ساخت وسایل از مواد محلی استفاده می‌کردند.'.repeat(6)
const sentence='این ظروف از برنج که یک آلیاژ مس و روی است، ساخته شده‌اند.'
const text=sentence+padding,q='برنج چیست؟',answer='یک آلیاژ مس و روی'
assert.deepEqual(passage(text,q),{answer,index:1,sentence})
const s=W.session()
s.answer('متن: '+text)
assert.equal(s.answer(q).text.split('\n')[0],answer)
assert.ok(!passage(text.replace('است،','نیست،'),q)?.answer)
assert.ok(!passage(text,'برنز چیست؟')?.answer)
