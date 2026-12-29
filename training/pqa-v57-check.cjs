const assert=require('node:assert/strict')
const {passageFeatures,passage}=require(process.env.PQA_READER||'../ai/reader')
const W=require(require('node:path').join(require('node:path').dirname(require.resolve(process.env.PQA_READER||'../ai/reader')),'workshop.js'))
const first='هوا سرد بود.'
const second='مینا سه دفتر خرید.'
const q='مینا چند دفتر خرید؟'
for(const sep of ['',' ','\n']){
 const raw=first+sep+second
 const rows=passageFeatures(raw,q)
 assert.deepEqual(rows.map(r=>r.text),[first,second])
 assert.equal(rows[1].offset,first.length+sep.length)
 assert.equal(passage(raw,q)?.answer,'سه')
 const s=W.session()
 s.answer('متن: '+raw)
 assert.equal(s.answer(q)?.text,'سه\n[جملهٔ ۲] '+second)
}
for(const text of ['عدد ۳.۵ ثبت شد.','نام شرکت الف.ب است.','به example.org رفت.','نسخهٔ v1.2 آماده است.']){
 assert.equal(passageFeatures(text,q).length,1)
}
const bio='نرگس کیانی (زادهٔ ۳ دی ۱۳۵۰ در رشت) مترجم است.او دو کتاب نوشته است.'
assert.equal(passage(bio,'شغل نرگس کیانی چیست؟')?.answer,'مترجم')
